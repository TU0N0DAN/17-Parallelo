/* Renderer building blocks: shared light/fog uniforms, the three materials used
   by everything solid, and GB, the little builder all low-poly models come from. */
{
  const { Vector3: V3, Vector4: V4, Color } = THREE;
  THREE.ColorManagement.enabled = false;               // work straight in screen colours, like a 90s engine

  /* ========== VISIONI (IRNV, FLIR, HEAT): TUTTI I VALORI STANNO QUI ==========
     ogni riga: [HEAT 0-100, GLOW 0-100 (luce prodotta), REFLECT 0-1 (luce rimandata)]
     HEAT e FLIR mostrano HEAT; IRNV mostra GLOW + REFLECT x luce che arriva (massimo 100). Essere un bersaglio non conta mai. */
  const S = G.SENSE = {
    /* fuoco e luci */
    explosion: [100, 100, .3], lightning: [100, 100, .3], flare: [100, 100, .3], sun: [100, 100, 0], burner: [100, 90, .3], motor: [100, 90, .3],      // burner: postbruciatore; motor: motore dei missili e dei razzi
    flash: [90, 80, .3], fire: [90, 70, .3], wreck: [90, 70, .3], exhaust: [80, 60, .3], tracer: [70, 90, .3],              // flash: vampa delle armi; wreck: relitto appena colpito; exhaust: scarico normale; lightning: fulmini (accendono anche nuvole e terreno intorno)
    lamp: [70, 100, .3], beam: [0, 80, 0], nav: [40, 80, .3], window: [60, 60, .3],                                        // lamp e beam: riflettore e fascio; nav: luci di pista, ponte e piazzole; window: finestre accese
    /* mezzi e persone */
    barrel: [85, 0, .8], aaa: [60, 0, .8], radar: [65, 0, .8], vehicle: [75, 0, .8], person: [60, 0, .3], missile: [50, 0, .6], plane: [40, 0, .6],               // barrel: canna che ha appena sparato; aaa: contraerea e artiglieria; radar: i GBR; vehicle: mezzi accesi
    ship: [35, 0, .6], boat: [28, 0, .6], parked: [45, 0, .8], bomb: [15, 0, .6], chute: [20, 0, .3],                       // parked: fermi e spenti, relitti ormai freddi; bomb: bombe in caduta o appese
    /* terreno e cielo */
    building: [45, 0, .6], water: [25, 0, .1], road: [24, 0, .3], ground: [20, 0, .3], hotspot: [90, 0, .3], tree: [18, 0, .3],
    smoke: [25, 0, .7], cloud: [10, 0, .7], contrail: [10, 0, .7], moon: [5, 80, 0], star: [0, 40, 0], nightSky: [0, 5, 0], daySky: [0, 80, 0],
    /* luce che arriva: di notte (luna) e di giorno; poi quella vicina [quanta ne aggiunge, fin dove in metri] e cala con la distanza */
    MOONLIGHT: 50, DAYLIGHT: 100, BY_EXPLOSION: [100, 500], BY_FLARE: [100, 700], BY_SEARCHLIGHT: [100, 800],              // BY_EXPLOSION: metri per un'esplosione di grandezza 1 (Mk 82 e simili), le altre in proporzione
    HOTSPOT_SECONDS: 60,   // hotspot: terra colpita da un'esplosione; torna uguale al terreno dopo questi secondi
    BY_LIGHTNING: [100, 9000],
    COOLING: 60,           // secondi perché relitti e canne tornino freddi
    SMOKE_HIDES: .2,       // quanto il fumo copre in HEAT e FLIR (0 niente, 1 tutto); in IRNV copre sempre
    RELIEF: .35            // chiaroscuro delle forme, più o meno attorno al valore (0: tinta piatta)
  };
  const f3 = v => v.toFixed(3), v3 = G.senseV = k => `vec3(${f3(S[k][0] / 100)},${f3(S[k][1] / 100)},${f3(S[k][2])})`;

  const u = v => ({ value: v });
  const env = G.env = {
    uCurve: u(0), uDip: u(0),                                                 // the roundness of the world: how much things sink with the square of the distance, and how far below the level the horizon goes (G.roundness)
    uOrb: u(new V3(0, 1, 0)),                                                 // where the sun is; the moon is straight opposite
    uSun: u(new V3(.4, .7, .3).normalize()), uSunCol: u(new Color()), uSky: u(new Color()), uGnd: u(new Color()),
    uFogCol: u(new Color()), uFogSun: u(new Color()), uZen: u(new Color()), uFog: u(6e-5),
    uBlast: u(new V4(0, 0, 0, 0)), uBlastCol: u(new Color(1, .8, .5)), uTime: u(0), uNight: u(0), uHot: u(0),     // uHot: 0 the normal picture, 1 every material writes its HEAT in grey, 2 its brightness for the IRNV; 14-main turns the grey into colours
    uLight: u(1), uSkyV: u(new THREE.Vector2()), uClock: u(1e3), uLamp: u(Array.from({ length: 8 }, () => new V4(0, 0, 0, 0))), uLampI: u(new Float32Array(8)),      // for the visions: light coming in, the sky, seconds of play, the nearest strong lights (fx.lamp)
    uStorm0: u(new V4(0, 0, 0, 0)), uStorm1: u(new V4(0, 0, 0, 0)), uStormCol: u(new Color()), uStormH: u(3000)      // the two storms: x, z, radius, thickness (06b-meteo)
  };

  /* The higher the eye, the rounder the world: every material lowers what it draws by uCurve x distance squared, in the last step only, so light, fog and the war itself stay on a flat map.
     It is done here, once, for whatever material is made: the HUD does the same sum in proj (12-hud). Views that aim at the ground (laser, TV, GUN) are drawn flat */
  { const Old = THREE.ShaderMaterial, bend = 'uniform float uCurve;vec4 bendV(vec3 p,float w){vec2 d=p.xz-cameraPosition.xz;p.y-=uCurve*dot(d,d);return vec4(p,w);}\n';
    THREE.ShaderMaterial = class extends Old {
      constructor(o) {
        if (o && o.vertexShader) {
          const v = o.vertexShader.replace(/modelViewMatrix\s*\*\s*vec4\(position,\s*1\.\)/g, 'viewMatrix*bendV((modelMatrix*vec4(position,1.)).xyz,1.)').replace(/viewMatrix\s*\*\s*vec4\(/g, 'viewMatrix*bendV(').replace(/viewMatrix\s*\*\s*w;/g, 'viewMatrix*bendV(w.xyz,1.);');
          if (v !== o.vertexShader) { o = Object.assign({}, o, { vertexShader: bend + v }); if (o.uniforms !== env) o.uniforms = Object.assign(o.uniforms || {}, { uCurve: env.uCurve }); }
        }
        super(o);
      }
    }; }
  G.roundness = (y, flat) => { const k = flat ? 0 : G.U.smooth(1200, 15000, y); env.uCurve.value = k / 8.4e5; env.uDip.value = Math.sin(Math.atan(Math.sqrt(4 * Math.max(0, y) * env.uCurve.value))) * k; };

  /* a storm is an upright cylinder of murk: what counts is how much of the line of sight runs inside it */
  const STORM = G.GLSL_STORM = `
  uniform vec4 uStorm0,uStorm1; uniform vec3 uStormCol; uniform float uStormH;
  float stormCyl(vec4 s,vec3 o,vec3 d,float L){
    if(s.w<=0.)return 0.;
    float t0=0.,t1=L;
    if(abs(d.y)>1e-4){float t=(uStormH-o.y)/d.y;if(d.y>0.)t1=min(t1,t);else t0=max(t0,t);}else if(o.y>uStormH)return 0.;
    vec2 p=o.xz-s.xy;float a=max(dot(d.xz,d.xz),1e-6),b=dot(p,d.xz),q=b*b-a*(dot(p,p)-s.z*s.z);
    if(q<=0.)return 0.;
    q=sqrt(q);t0=max(t0,(-b-q)/a);t1=min(t1,(-b+q)/a);
    if(t1<=t0)return 0.;
    return (t1-t0)*s.w*(1.-smoothstep(uStormH*.5,uStormH,o.y+d.y*(t0+t1)*.5));
  }
  float stormA(vec3 o,vec3 d,float L){return 1.-exp(-stormCyl(uStorm0,o,d,L)-stormCyl(uStorm1,o,d,L));}
  float stormTo(vec3 w){if(uStorm0.w<=0.)return 0.;vec3 r=w-cameraPosition;float L=max(length(r),.001);return stormA(cameraPosition,r/L,L);}
  `;

  /* Lighting and fog are worked out per vertex: faces are flat anyway and it keeps phones cool. */
  const LIT = G.GLSL_LIT = `
  uniform vec3 uSun,uSunCol,uSky,uGnd,uBlastCol,uFogCol,uFogSun; uniform vec4 uBlast; uniform float uFog,uHot;
  vec3 lit(vec3 n,vec3 w){
    vec3 l=uSunCol*max(dot(n,uSun),0.)+mix(uGnd,uSky,n.y*.5+.5);
    if(uBlast.w>0.){vec3 b=uBlast.xyz-w;float d2=dot(b,b)+1.;l+=uBlastCol*uBlast.w*max(dot(n,b)*inversesqrt(d2)*.65+.35,0.)/(1.+d2*5e-8);}
    return l;}
  ${STORM}
  float fogF(vec3 w){
    vec3 v=w-cameraPosition;float d=length(v),a=max(cameraPosition.y,0.)/5200.,b=max(w.y,0.)/5200.;
    float k=abs(a-b)<.002?exp(-a):(exp(-a)-exp(-b))/(b-a);
    d*=uFog*k;return 1.-exp(-d*d)*(1.-stormTo(w));}
  vec3 fogC(vec3 w){vec3 v=normalize(w-cameraPosition);float s=max(dot(v,uSun),0.);return mix(mix(uFogCol,uFogSun,s*s*s*.75),uStormCol,stormTo(w));}
  `;
  /* the visions: from the table's three numbers to one brightness, 0 to 1. For shaders that already have LIT */
  const SENSE = G.GLSL_SENSE = `
  uniform float uLight,uClock; uniform vec2 uSkyV; uniform vec4 uLamp[8]; uniform float uLampI[8];
  float litS(vec3 w){float l=uLight;for(int i=0;i<8;i++){float r=uLamp[i].w;if(r<=0.)break;float k=max(0.,1.-distance(w,uLamp[i].xyz)/r);l+=uLampI[i]*k*k;}return l;}
  float sense(vec3 s,vec3 w){return uHot<1.5?s.x:min(1.,s.y+s.z*litS(w));}`, HAZE = G.GLSL_HAZE = `
  float relS(vec3 n,float c){return 1.+${f3(S.RELIEF)}*(max(dot(n,uSun),0.)*.7+c*.6-.72);}
  float hazeS(vec3 w){vec3 c=${v3('cloud')};float s=stormTo(w);return uHot<1.5?mix(uSkyV.x,c.x,s):mix(uSkyV.y,c.y+c.z*(s>0.?litS(w):uLight),s);}
  float seen(vec3 s,vec3 w){return mix(sense(s,w),hazeS(w),fogF(w));}`;
  /* what an object is: a row of the table on the mesh (o.sense), or on the material; instances carry their own. burn: just hit or just fired, it cools down by itself */
  const KIND = `attribute vec3 aSense,aBurn;uniform vec3 uSense,uBurn;
  vec3 kind(){vec3 s=uSense,b=uBurn;if(s.x<0.){s=aSense;b=aBurn;}if(b.x>0.)s.xy=b.y<0.?vec2(mix(s.x,b.x,pow(max(0.,1.-(uClock-b.z)/${f3(S.HOTSPOT_SECONDS)}),1.6)),s.y):mix(s.xy,b.xy,exp(-3.*(uClock-b.z)/${f3(S.COOLING)}));return s;}`;
  const kindOf = (m, row) => { m.onBeforeRender = (r, s, c, g, o) => { if (!env.uHot.value) return; const k = o.sense || S[row], b = o.burn, e = m.uniforms; if (g.attributes.aSense) e.uSense.value.x = -1; else e.uSense.value.set(k[0] / 100, k[1] / 100, k[2]); if (b) e.uBurn.value.set(b[0] / 100, b[1] / 100, b[2]); else e.uBurn.value.x = 0; m.uniformsNeedUpdate = true; }; return m; };
  G.burn = (o, row) => { const b = [row[0], row[1], env.uClock.value]; o.traverse(e => { if (e.isMesh) e.burn = b; }); };
  /* fire and lights: in the visions the strongest wins instead of adding up, so that nothing goes past its own value */
  G.glowing = m => { m.blendEquation = THREE.MaxEquation; m.blendSrc = m.blendDst = THREE.OneFactor; m.onBeforeRender = () => { m.blending = env.uHot.value ? THREE.CustomBlending : THREE.AdditiveBlending; }; return m; };
  const base = extra => Object.assign({}, env, extra);
  G.LIT = LIT; G.baseU = base;

  /* flat: vertex colours (and instance colours). gloss: colour alpha is a fake metal reflection. */
  const vert = `
  ${LIT} ${SENSE} ${HAZE} ${KIND}
  attribute vec4 color;
  varying vec3 vC; varying vec4 vW;
  #ifdef CLOUD
  uniform vec3 uCloud; uniform float uVeil;
  #endif
  #ifdef GLOSS
  uniform vec3 uZen; uniform float uTint;
  #endif
  #ifdef SKIN
  attribute vec4 aPaint,aSkin; varying vec3 vA,vB; varying vec4 vT,vS;
  #endif
  void main(){
    vec4 p=vec4(position,1.);vec3 n=normal;
    #ifdef USE_INSTANCING
    p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
    #endif
    vec4 w=modelMatrix*p;n=normalize(mat3(modelMatrix)*n);
    vec3 c=color.rgb;
    #ifdef USE_INSTANCING_COLOR
    c*=instanceColor;
    #endif
    vec3 o=c*lit(n,w.xyz);
    #ifdef CLOUD
    o=mix(uCloud*(.72+.28*n.y)+c*lit(n,w.xyz)*.24,uStormCol,uVeil);
    #endif
    #ifdef GLOSS
    float gl=color.a;
    #ifdef CAMO
    gl=mix(gl,.07,aSkin.w);
    #endif
    vec3 r=reflect(normalize(w.xyz-cameraPosition),n);
    vec3 e=r.y>0.?mix(uFogCol,uZen,sqrt(r.y)):mix(uFogCol,uGnd,min(1.,-r.y*3.));
    vec3 sp=uSunCol*pow(max(dot(r,uSun),0.),22.)*gl*1.1;
    o=mix(o,e*(c+.18),gl*.62)+sp;
    o=mix(o,vec3(1.,.25,.15),uTint);
    #endif
    #ifdef BURNT
    o=o*.3+vec3(.05,.03,.02);
    #endif
    #ifdef SKIN
    /* the paint is a picture, looked up pixel by pixel: from here go only the two halves of the sum above, what multiplies the colour (vA) and what is added to it (vB) */
    vT=aPaint;vS=aSkin;vC=c;
    if(uHot>0.){vA=kind();vB=vec3(relS(n,0.),hazeS(w.xyz),0.);vW=vec4(w.xyz,fogF(w.xyz));}
    else{float g=gl*.62,f=1.-fogF(w.xyz);vA=lit(n,w.xyz)*(1.-g)+e*g;vB=e*.18*g+sp;
      #ifdef BURNT
      vA*=.3;vB=vB*.3+vec3(.05,.03,.02);
      #endif
      vA*=f;vB=vB*f+fogC(w.xyz)*(1.-f);vW=vec4(0.);}
    gl_Position=projectionMatrix*viewMatrix*w;return;
    #endif
    if(uHot>0.){
      vec3 s=kind();float k=relS(n,dot(color.rgb,vec3(.3,.59,.11)));vW=vec4(w.xyz,fogF(w.xyz));
      vC=uHot<1.5?vec3(mix(min(1.,s.x*k),hazeS(w.xyz),vW.w)):vec3(s.y,s.z*k,hazeS(w.xyz));
    }else{vW=vec4(0.);vC=mix(o,fogC(w.xyz),fogF(w.xyz));}
    gl_Position=projectionMatrix*viewMatrix*w;
  }`;
  const frag = `uniform float uHot; ${SENSE} varying vec3 vC;varying vec4 vW;void main(){if(uHot>1.5){gl_FragColor=vec4(vec3(mix(min(1.,vC.x+vC.y*litS(vW.xyz)),vC.z,vW.w)),1.);return;}gl_FragColor=vec4(vC,1.);}`;
  /* the skin of an aircraft: its colour comes from the triangle or, with CAMO, from the camouflage; over it goes the national marking, painted on the same surface. Both pictures are drawn in 04-models (G.paintTex) */
  const skinFrag = `uniform float uHot; uniform sampler2D uMark; ${SENSE}
  #ifdef CAMO
  uniform sampler2D uCam; uniform vec3 uPal[4];
  #endif
  varying vec3 vC,vA,vB;varying vec4 vW,vT,vS;
  void main(){
    vec3 c=vC;
    #ifdef CAMO
    vec3 k=texture2D(uCam,vT.xy).rgb;c=mix(c,mix(mix(mix(uPal[0],uPal[1],k.r),uPal[2],k.g),uPal[3],k.b),vS.w);
    #endif
    vec2 q=vT.zw;vec4 m=texture2D(uMark,(vS.xy+clamp(q,-1.,1.)*.5+.5)*vec2(.25,.5))*vS.z*step(max(abs(q.x),abs(q.y)),1.);
    c=c*(1.-m.a)+m.rgb;
    if(uHot>0.){float r=vB.x+${f3(S.RELIEF * .6)}*dot(c,vec3(.3,.59,.11));gl_FragColor=vec4(vec3(mix(min(1.,uHot<1.5?vA.x*r:vA.y+vA.z*r*litS(vW.xyz)),vB.y,vW.w)),1.);return;}
    gl_FragColor=vec4(c*vA+vB,1.);
  }`;
  const uKind = () => ({ uSense: u(new V3()), uBurn: u(new V3()) });
  G.mat = (o = {}) => { const m = kindOf(new THREE.ShaderMaterial({
    uniforms: base(Object.assign(uKind(), o.gloss ? { uTint: u(0) } : o.cloud ? { uCloud: o.cloud, uVeil: o.veil || u(0) } : {}, o.skin)), vertexShader: vert, fragmentShader: o.skin ? skinFrag : frag,
    defines: Object.assign({}, o.gloss && { GLOSS: 1 }, o.cloud && { CLOUD: 1 }, o.burnt && { BURNT: 1 }, o.skin && { SKIN: 1 }, o.skin && o.skin.uCam && { CAMO: 1 }),
    side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    polygonOffset: !!o.offset, polygonOffsetFactor: o.offset || 0, polygonOffsetUnits: (o.offset || 0) * 4
  }), o.sense || (o.gloss ? 'plane' : o.cloud ? 'cloud' : 'ground')); if (o.skin) Object.assign(m.defaultAttributeValues, { aPaint: [0, 0, 9, 9], aSkin: [0, 0, 0, 0] }); return m; };      // pieces without a skin of their own: no marking, no camouflage

  /* buildings: same light, plus a window grid worked out from the instance size */
  G.matWindows = () => kindOf(new THREE.ShaderMaterial({
    uniforms: base(uKind()),
    vertexShader: `${LIT} ${SENSE} ${HAZE} ${KIND}
    attribute vec4 color; attribute float aLive; uniform float uNight;
    varying vec3 vC; varying vec3 vL; varying vec3 vF; varying float vK; varying float vS; varying vec3 vN; varying vec4 vW; varying vec4 vQ;
    void main(){
      vec4 p=instanceMatrix*vec4(position,1.);vec3 n=normalize(mat3(instanceMatrix)*normal);
      vec4 w=modelMatrix*p;
      vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vL=(position+vec3(.5,0.,.5))*s;vN=abs(normal);
      vC=color.rgb*instanceColor*lit(n,w.xyz);
      vK=fogF(w.xyz);vF=fogC(w.xyz);
      vS=aLive*(1.-smoothstep(900.+1800.*uNight,2600.+3600.*uNight,length(w.xyz-cameraPosition)))*step(n.y,.5);
      vW=vQ=vec4(0.);if(uHot>0.){vec3 s=kind();s.z*=relS(n,.5);vW=vec4(w.xyz,hazeS(w.xyz));vQ=vec4(min(1.,s.x*relS(n,.5)),s.yz,0.);}
      gl_Position=projectionMatrix*viewMatrix*w;
    }`,
    fragmentShader: `uniform float uNight,uHot; ${SENSE} varying vec3 vC,vL,vF,vN; varying float vK,vS; varying vec4 vW,vQ;
    void main(){
      vec3 c=vC,s=vQ.xyz;
      if(vS>.02){
        vec2 q=vec2(vN.x>.5?vL.z:vL.x,vL.y)/vec2(6.5,5.5);vec2 f=fract(q);vec2 i=floor(q);
        float w=step(.28,f.x)*step(f.x,.74)*step(.3,f.y)*step(f.y,.78);
        float h=fract(sin(dot(i+floor(vC.xy*91.),vec2(12.9,78.2)))*43758.5);
        vec3 g=mix(c*.52,vec3(1.,.82,.45),uNight*step(.52,h));
        c=mix(c,g,w*vS);s=mix(s,max(s,${v3('window')}),w*vS*uNight*step(.52,h));
      }
      if(uHot>0.){gl_FragColor=vec4(vec3(mix(sense(s,vW.xyz),vW.w,vK)),1.);return;}
      gl_FragColor=vec4(mix(c,vF,vK),1.);
    }`
  }), 'building');

  /* ---- GB: collects coloured triangles, turns them into one flat-shaded geometry ---- */
  const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
  G.hex = hex;
  class GB {
    constructor(paint) { this.p = []; this.c = []; this.k = []; this.paint = paint || null; this.ox = 0; this.oy = 0; this.oz = 0; this.t = null; this.marks = []; }
    /* an aircraft: every corner also keeps where it falls in the camouflage (metres, two numbers), and geo() works out where it falls in the national markings (this.marks) */
    skinned() { this.t = []; return this; }
    /* col: 0xrrggbb, or a part name handed to paint(part,x,y,z,nx,ny,nz) which returns [hex, gloss] or hex */
    tri(a, b, c, col, ref) {
      let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return;
      nx /= l; ny /= l; nz /= l;
      const mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3, mz = (a[2] + b[2] + c[2]) / 3;
      if (ref && nx * (mx - ref[0]) + ny * (my - ref[1]) + nz * (mz - ref[2]) < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; }
      let k = col, g = 0; this.k.push(typeof col === 'string' ? col : '');
      if (typeof col === 'string') { k = this.paint(col, mx, my, mz, nx, ny, nz); }
      if (Array.isArray(k)) { g = k[1]; k = k[0]; }
      const r = hex(k);
      for (const q of [a, b, c]) { this.p.push(q[0] + this.ox, q[1] + this.oy, q[2] + this.oz); this.c.push(r[0], r[1], r[2], g); }
      /* laid flat on the side the triangle faces most, unless the corner brings its own place along the skin (q[3], see loft) */
      if (this.t) { const X = Math.abs(nx), Y = Math.abs(ny), Z = Math.abs(nz); for (const q of [a, b, c]) if (a.length > 3) this.t.push(q[3], q[2]); else if (Y >= X && Y >= Z) this.t.push(q[0], q[2]); else if (X >= Z) this.t.push(q[1], q[2]); else this.t.push(q[0], q[1]); }
    }
    quad(a, b, c, d, col, ref) { this.tri(a, b, c, col, ref); this.tri(a, c, d, col, ref); }
    /* axis-aligned box given centre and size; taper shrinks the top */
    box(x, y, z, w, h, d, col, tx = 1, tz = 1) {
      const X = w / 2, Y = h / 2, Z = d / 2, r = [x, y, z];
      const v = (sx, sy, sz) => [x + sx * X * (sy > 0 ? tx : 1), y + sy * Y, z + sz * Z * (sy > 0 ? tz : 1)];
      const a = v(-1, -1, -1), b = v(1, -1, -1), c = v(1, -1, 1), e = v(-1, -1, 1), A = v(-1, 1, -1), B = v(1, 1, -1), C = v(1, 1, 1), E = v(-1, 1, 1);
      this.quad(a, b, c, e, col, r); this.quad(A, B, C, E, col, r); this.quad(a, b, B, A, col, r);
      this.quad(b, c, C, B, col, r); this.quad(c, e, E, C, col, r); this.quad(e, a, A, E, col, r);
    }
    /* box between two points, square section t (tw wide) */
    beam(a, b, t, col, tw = t) {
      const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const s = Math.abs(d.y) > .95 ? new V3(1, 0, 0) : new V3(0, 1, 0).cross(d).normalize(), q = d.clone().cross(s);
      const P = (o, i, j) => [o[0] + s.x * i * tw / 2 + q.x * j * t / 2, o[1] + s.y * i * tw / 2 + q.y * j * t / 2, o[2] + s.z * i * tw / 2 + q.z * j * t / 2];
      const r = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let i = 0; i < 4; i++) { const m = k[i], n = k[(i + 1) % 4]; this.quad(P(a, ...m), P(a, ...n), P(b, ...n), P(b, ...m), col, r); }
      this.quad(...k.map(m => P(a, ...m)), col, r); this.quad(...k.map(m => P(b, ...m)), col, r);
    }
    /* body lofted along +z (aft). sections: [z, y, width, height, exponent, x] */
    loft(sec, n, col, o = {}) {
      const ring = s => {
        const e = 2 / (s[4] || 2), out = [];
        for (let i = 0; i < n; i++) {
          const a = (i + (o.phase === undefined ? .5 : o.phase)) / n * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
          out.push([(s[5] || 0) + s[2] / 2 * Math.sign(c) * Math.abs(c) ** e, s[1] + s[3] / 2 * Math.sign(q) * Math.abs(q) ** e, s[0]]);
        }
        return out;
      };
      const cen = s => [s[5] || 0, s[1], s[0]];
      /* on an aircraft: how far round the skin each corner is, from the middle of the back (0) to the join under the belly */
      const ph = o.phase === undefined ? .5 : o.phase, i0 = Math.ceil(.75 * n - ph - 1e-6), girth = (r, s) => { const S = [0]; for (let k = 0; k < n; k++) { const a = r[(i0 + k) % n], b = r[(i0 + k + 1) % n]; S.push(S[k] + Math.hypot(a[0] - b[0], a[1] - b[1])); } const e = (1.25 * n - ph) - i0, f = Math.floor(e), t = S[f] + (S[Math.min(n, f + 1)] - S[f]) * (e - f); return S.map(v => (s[5] || 0) + t - v); };
      let prev = ring(sec[0]), pg = this.t && girth(prev, sec[0]);
      if (!o.openFront) for (let i = 0; i < n; i++) this.tri(cen(sec[0]), prev[i], prev[(i + 1) % n], o.front || col, [cen(sec[0])[0], cen(sec[0])[1], sec[0][0] + .5]);
      for (let k = 1; k < sec.length; k++) {
        const cur = ring(sec[k]), a = cen(sec[k - 1]), b = cen(sec[k]), ref = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
        const hole = o.bay && sec[k - 1][0] >= o.bay[0] - .01 && sec[k][0] <= o.bay[1] + .01;       // these belly panels become the bomb-bay opening
        const cg = this.t && girth(cur, sec[k]);
        for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = [prev[i], prev[j], cur[j], cur[i]], h = (i - i0 + n + n) % n, at = this.t ? [pg[h], pg[h + 1], cg[h + 1], cg[h]] : null; this.quad(...(at ? q.map((v, e) => [v[0], v[1], v[2], at[e]]) : q), hole && i >= n * .75 - 2 && i <= n * .75 ? 'bay' : col, ref); }
        prev = cur; pg = cg;
      }
      const L = sec[sec.length - 1];
      if (!o.openBack) for (let i = 0; i < n; i++) this.tri(cen(L), prev[i], prev[(i + 1) % n], o.back || col, [cen(L)[0], cen(L)[1], L[0] - .5]);
    }
    /* wing or fin through stations [x, y, zLE, chord, thickness]; t is the thickness direction */
    surf(st, col, o = {}) {
      const t = o.t || [0, 1, 0], cuts = o.cuts || [0, .32, .7, 1], th = [0, 1, .62, 0];
      const pt = (s, k, sd) => {
        const f = th[k] * s[4] / 2 * sd;
        return [s[0] + t[0] * f, s[1] + t[1] * f, s[2] + s[3] * cuts[k] + t[2] * f];
      };
      for (let i = 0; i < st.length - 1; i++) {
        const a = st[i], b = st[i + 1], sub = o.sub || 1;
        for (let q = 0; q < sub; q++) {
          const A = a.map((v, j) => v + (b[j] - v) * q / sub), B = a.map((v, j) => v + (b[j] - v) * (q + 1) / sub);
          const ref = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2 + (A[3] + B[3]) / 4];
          for (let k = 0; k < 3; k++) for (const sd of [1, -1]) {
            const c = [pt(A, k, sd), pt(B, k, sd), pt(B, k + 1, sd), pt(A, k + 1, sd)];
            const m = [ref[0] - t[0] * sd * 5, ref[1] - t[1] * sd * 5, ref[2] - t[2] * sd * 5];
            this.quad(...c, col, m);
          }
        }
      }
      if (!o.openTip) {
        const s = st[st.length - 1], p = st[st.length - 2], ref = [p[0], p[1], s[2] + s[3] / 2];
        this.quad(pt(s, 0, 1), pt(s, 1, 1), pt(s, 2, 1), pt(s, 3, 1), col, ref);
        this.quad(pt(s, 0, 1), pt(s, 1, -1), pt(s, 2, -1), pt(s, 3, 1), col, ref);
      }
    }
    /* run f once as given and once mirrored in x */
    mirror(f) {
      const p0 = this.p.length, c0 = this.c.length, k0 = this.k.length; f(this); const k1 = this.k.length; for (let i = k0; i < k1; i++) this.k.push(this.k[i]);
      const p1 = this.p.length;
      for (let i = p0; i < p1; i += 9) for (const k of [0, 2, 1]) this.p.push(2 * this.ox - this.p[i + k * 3], this.p[i + k * 3 + 1], this.p[i + k * 3 + 2]);
      const c1 = this.c.length;
      for (let i = c0; i < c1; i += 12) for (const k of [0, 2, 1]) for (let j = 0; j < 4; j++) this.c.push(this.c[i + k * 4 + j]);
      if (this.t) for (let i = p0 / 3; i < p1 / 3; i += 3) for (const k of [0, 2, 1]) this.t.push(-this.t[(i + k) * 2], this.t[(i + k) * 2 + 1]);
    }
    /* skip: part names to leave out */
    geo(skip) {
      let P = this.p, C = this.c, K = this.k, T = this.t; if (skip) { P = []; C = []; K = []; T = this.t && []; this.k.forEach((k, i) => { if (skip.includes(k)) return; K.push(k); for (let e = 0; e < 9; e++) P.push(this.p[i * 9 + e]); for (let e = 0; e < 12; e++) C.push(this.c[i * 12 + e]); if (T) for (let e = 0; e < 6; e++) T.push(this.t[i * 6 + e]); }); }
      const g = new THREE.BufferGeometry(), n = P.length, nr = new Float32Array(n);
      for (let i = 0; i < n; i += 9) {
        const ux = P[i + 3] - P[i], uy = P[i + 4] - P[i + 1], uz = P[i + 5] - P[i + 2], vx = P[i + 6] - P[i], vy = P[i + 7] - P[i + 1], vz = P[i + 8] - P[i + 2];
        let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1;
        for (let k = 0; k < 9; k += 3) { nr[i + k] = x / l; nr[i + k + 1] = y / l; nr[i + k + 2] = z / l; }
      }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(C.map(v => Math.round(v * 255))), 4, true));
      if (T) { this.skin(g, P, nr, K, T); g.part = K; }
      g.computeBoundingSphere();
      return g;
    }
    /* the two numbers of the camouflage, then the national markings: each is thrown straight onto the painted surface under it, however that is bent, and becomes part of it. A triangle carries one marking at most */
    skin(g, P, N, K, T) {
      const n = K.length, A = new Float32Array(n * 12).fill(9), S = new Uint8Array(n * 12), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], paint = K.map(k => SKIN.has(k));
      for (let i = 0; i < n * 3; i++) { A[i * 4] = T[i * 2] / (this.tile || 10); A[i * 4 + 1] = T[i * 2 + 1] / (this.tile || 10); S[i * 4 + 3] = paint[i / 3 | 0] ? 1 : 0; }
      for (const m of this.marks) {
        const U = m.up, V = m.n, R = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]], at = [m.x + this.ox, m.y + this.oy, m.z + this.oz], L = []; let h0 = 0, best = 1e9;
        for (let i = 0; i < n; i++) {
          if (!paint[i] || dot([N[i * 9], N[i * 9 + 1], N[i * 9 + 2]], V) < .25) continue;
          const v = [0, 3, 6].map(e => { const d = [P[i * 9 + e] - at[0], P[i * 9 + e + 1] - at[1], P[i * 9 + e + 2] - at[2]]; return [dot(d, R) / m.w, -dot(d, U) / m.h, dot(d, V)]; });
          /* the part of the triangle under the marking, and how high it lies */
          let q = v; for (const [k, sg] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const o = []; q.forEach((a, j) => { const b = q[(j + 1) % q.length], da = 1 - a[k] * sg, db = 1 - b[k] * sg; if (da >= 0) o.push(a); if (da * db < 0) { const t = da / (da - db); o.push(a.map((c, e) => c + (b[e] - c) * t)); } }); q = o; }
          if (q.length < 3) continue; L.push([i, v, q.reduce((t, a) => t + a[2], 0) / q.length]);
          /* right under its middle, the surface closest to where the marking was asked for */
          const [a, b, c] = v, D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), t = (a[1] * (c[0] - a[0]) - a[0] * (c[1] - a[1])) / D, u = (a[0] * (b[1] - a[1]) - a[1] * (b[0] - a[0])) / D, h = a[2] + (b[2] - a[2]) * t + (c[2] - a[2]) * u;
          if (t >= -1e-6 && u >= -1e-6 && t + u <= 1 + 1e-6 && Math.abs(h) < best) { best = Math.abs(h); h0 = h; }
        }
        for (const [i, v, h] of L) if (Math.abs(h - h0) < m.r * 1.2) for (let e = 0; e < 3; e++) { const o = (i * 3 + e) * 4; A[o + 2] = v[e][0]; A[o + 3] = v[e][1]; S[o] = m.cell % 4; S[o + 1] = m.cell >> 2; S[o + 2] = 1; }
      }
      g.setAttribute('aPaint', new THREE.BufferAttribute(A, 4)); g.setAttribute('aSkin', new THREE.BufferAttribute(S, 4));
    }
  }
  /* the parts of an aircraft that get painted: not the glass, the nozzles, the radar nose, the bare metal */
  const SKIN = G.SKIN = new Set(['body', 'wing', 'tail', 'fin', 'tank', 'frame', 'pod', 'bay']);
  G.GB = GB;

  /* InstancedMesh with add/set/colour, so destroyed things can change in place */
  G.Inst = class {
    constructor(geo, mat, cap, scene, row = S.building) {
      const m = this.mesh = new THREE.InstancedMesh(geo, mat, cap);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
      m.count = 0; m.frustumCulled = false; m.matrixAutoUpdate = false;
      this.cap = cap; scene.add(m); this.row = row; if (!geo.attributes.aSense) for (const k of ['aSense', 'aBurn']) geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3)); for (let i = 0; i < cap; i++) this.sense(i, row);
    }
    /* what it is for the visions, a row of G.SENSE; burn: heated up this instant */
    sense(i, r) { const a = this.mesh.geometry.attributes.aSense; a.setXYZ(i, r[0] / 100, r[1] / 100, r[2]); a.needsUpdate = true; }
    /* ground true: a hot patch, which goes back to exactly what it was */
    burn(i, r, ground) { const a = this.mesh.geometry.attributes.aBurn; a.setXYZ(i, r[0] / 100, ground ? -1 : r[1] / 100, env.uClock.value); a.needsUpdate = true; }
    add(mtx, col = 0xffffff) {
      const i = this.mesh.count; if (i >= this.cap) return -1;
      this.mesh.count++; this.mesh.setMatrixAt(i, mtx); this.color(i, col); this.mesh.instanceMatrix.needsUpdate = true; return i;
    }
    set(i, mtx) { this.mesh.setMatrixAt(i, mtx); this.mesh.instanceMatrix.needsUpdate = true; }
    color(i, col) { const c = hex(col); this.mesh.instanceColor.setXYZ(i, c[0], c[1], c[2]); this.mesh.instanceColor.needsUpdate = true; }
  };
}
