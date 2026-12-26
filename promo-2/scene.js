/* =====================================================================
   LIA · промо v2 · 3D-сцена (Three.js). Модели — из Blender: models/lia.glb
   (blender/make_models.py): Sphere, Star, Bubble, Slot, Ring.
   Один материал на всё, два режима:
     tone = 0 — «планетарный свет» брендбука: тёмная сфера, синий, ледяной блик, мягкий край;
     tone = 1 — тот же объём, напечатанный синим растром (точками) для светлых секций.
   Состоянием S управляет main.js: при входе в секцию значения плавно меняются.
   ===================================================================== */
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';

export const S = { x: 0.42, y: 0.06, s: 0, tone: 0, glow: 0, amp: 0.03, orbit: 1, sat: 1, star: 0, ring: 0.5, spin: 0, sat_s: 1, sat_a: 1 };
// Спокойный режим (по умолчанию): без глянцевого шара, плашек, орбит и звезды. На тёмных секциях остаётся только свет,
// на светлых — сфера, напечатанная растром. Прежний вариант со всеми объектами: добавить к адресу ?3d=1
export const CALM = !/[?&]3d=1/.test(location.search);
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
let vel = 0;
export const setVelocity = (v) => { vel = v; };

const NOISE = `
vec3 m289(vec3 x){return x-floor(x*(1./289.))*289.;}vec4 m289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 perm(vec4 x){return m289(((x*34.)+1.)*x);}
float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
 vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
 vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;i=m289(i);
 vec4 p=perm(perm(perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
 float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
 vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
 vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
 vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
 vec4 norm=1.79284291400159-.85373472095314*vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
 vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}`;

const VERT = `${NOISE}
uniform float uT,uAmp,uObj;varying vec3 vN,vP,vV;
void main(){vec3 p=position;vP=position;
 if(uObj<.5){float n=snoise(normal*.9+vec3(0.,uT*.18,uT*.08));p+=normal*n*uAmp;}
 vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`;

const FRAG = `${NOISE}
precision highp float;
uniform float uT,uTone,uObj,uAlpha,uCell,uSat;uniform vec3 uInk,uBase;uniform vec2 uSoft;
varying vec3 vN,vP,vV;
void main(){
 vec3 N=normalize(vN);float ndv=clamp(dot(N,vV),0.,1.);float fres=pow(1.-ndv,2.4);
 vec3 night=vec3(.012,.02,.055),blue=vec3(.043,.094,.64),ice=vec3(.86,.91,1.);
 vec3 col;float a=1.;
 if(uObj<.5){
  vec3 q=vP*1.05;q+=.55*sin(q.yzx*1.7+uT*.25);
  float f=snoise(q*.75+vec3(0.,uT*.12,0.))*.5+.5;
  float w=clamp(f*.62+.5*dot(N,normalize(vec3(.55,.5,.68)))-.02,0.,1.);
  col=mix(night,blue,smoothstep(.2,.52,w));col=mix(col,vec3(.24,.42,1.),smoothstep(.5,.7,w));col=mix(col,ice,smoothstep(.68,.92,w));
  col+=blue*fres*.5;
  // мягкая зона: с одной стороны край тает (брендбук, стр. 27)
  float side=smoothstep(-.1,.9,dot(normalize(N.xy+1e-4),uSoft));
  a=1.-smoothstep(.12,.95,fres)*side;
 }else{
  float w=.5+.5*dot(N,normalize(vec3(.4,.6,.7)));
  col=mix(uBase*.22,uBase,w*w)+ice*fres*.55;a=.92;
 }
 float l=dot(col,vec3(.3,.59,.11));col=mix(vec3(l),col,uSat);
 // растр: тёмное — крупные точки, светлое — мелкие
 vec2 g=gl_FragCoord.xy/uCell;g=mat2(.866,-.5,.5,.866)*g;
 float d=length(fract(g)-.5);float r=.56*sqrt(clamp(1.-l*1.25,0.,1.));
 float dot_=1.-smoothstep(r-.07,r+.07,d);
 vec4 c0=vec4(col,a),c1=vec4(uInk,dot_*a);
 gl_FragColor=mix(c0,c1,uTone);gl_FragColor.a*=uAlpha;
}`;

const GLOW = `${NOISE}
precision highp float;uniform float uT,uGlow,uAsp,uIce;uniform vec2 uC;varying vec2 vUv;
void main(){vec2 p=(vUv-uC)*vec2(uAsp,1.);
 p+=.16*vec2(sin(p.y*2.3+uT*.21),cos(p.x*1.9-uT*.17));
 float n=snoise(vec3(p*.9,uT*.06))*.5+.5;
 float band=exp(-pow((p.y-.3*sin(p.x*1.5+.6)-.04)*3.4,2.))*smoothstep(1.25,.15,abs(p.x-.08));
 float halo=exp(-dot(p,p)*4.2);
 float k=clamp(band*.62*(.35+.75*n)+halo*.5,0.,1.);k=pow(k,1.35);
 vec3 col=mix(vec3(.043,.094,.64),vec3(.3,.5,1.),smoothstep(.25,.7,k));col=mix(col,vec3(.86,.91,1.),smoothstep(.72,1.,k)*uIce);
 float gr=fract(sin(dot(gl_FragCoord.xy+floor(uT*12.)*7.,vec2(12.9898,78.233)))*43758.5453)-.5;
 gl_FragColor=vec4(col+gr*.05,k*uGlow);}`;

export function initScene(canvas, onReady) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.z = 9;
  let W = 0, H = 0, vh = 1, vw = 1;                      // vh, vw — половина видимой высоты и ширины на плоскости z = 0
  const size = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; renderer.setSize(W, H, false);
    cam.aspect = W / H; cam.updateProjectionMatrix();
    vh = Math.tan(THREE.MathUtils.degToRad(15)) * 9; vw = vh * cam.aspect;
    glow.material.uniforms.uAsp.value = cam.aspect; glow.scale.set(vw * 2 * 1.9, vh * 2 * 1.9, 1);
    mats.forEach((m) => { m.uniforms.uCell.value = (W / 1512) * 7 * renderer.getPixelRatio(); });
  };
  const mats = [];
  const mat = (o) => {
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: !!o.obj,
      uniforms: { uT: { value: 0 }, uAmp: { value: 0.05 }, uObj: { value: o.obj ? 1 : 0 }, uTone: { value: 0 }, uAlpha: { value: 1 }, uCell: { value: 7 }, uSat: { value: 1 },
        uInk: { value: new THREE.Color('#0B18A3') }, uBase: { value: new THREE.Color(o.base || '#ffffff') }, uSoft: { value: new THREE.Vector2(1, 0) } } });
    mats.push(m); return m;
  };
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: GLOW,
    uniforms: { uT: { value: 0 }, uGlow: { value: 0 }, uAsp: { value: 1.6 }, uIce: { value: CALM ? 0.12 : 1 }, uC: { value: new THREE.Vector2(0.5, 0.5) } } }));
  glow.position.z = -4; glow.renderOrder = -1; scene.add(glow);

  const root = new THREE.Group(); scene.add(root);
  let sphere, star; const sats = [], rings = [];
  new GLTFLoader().load('models/lia.glb', (g) => {
    const geo = (n) => g.scene.getObjectByName(n).geometry;
    ['Star', 'Bubble', 'Slot'].forEach((n) => geo(n).rotateX(Math.PI / 2));   // в Blender они лежат плашмя, здесь стоят лицом к камере
    sphere = new THREE.Mesh(geo('Sphere'), mat({})); root.add(sphere);
    [[1.42, 0.35, 0.9], [1.9, -0.5, 0.35]].forEach(([r, tx, tz], i) => {
      const m = new THREE.Mesh(geo('Ring'), mat({ obj: 1, base: '#ffffff' })); m.scale.setScalar(r); m.rotation.set(Math.PI / 2 + tx, 0, tz); m.userData.i = i; rings.push(m); if (!CALM) root.add(m);
    });
    const kinds = ['Bubble', 'Slot', 'Bubble', 'Slot', 'Bubble', 'Slot', 'Bubble'];
    kinds.forEach((k, i) => {
      const m = new THREE.Mesh(geo(k), mat({ obj: 1, base: i % 3 === 0 ? '#DCE8FF' : '#3F62FF' }));
      m.userData = { a: (i / kinds.length) * Math.PI * 2, r: 1.55 + (i % 3) * 0.28, y: ((i * 37) % 10) / 10 - 0.5, sp: 0.1 + (i % 4) * 0.035, sc: k === 'Bubble' ? 0.2 : 0.17 };
      sats.push(m); if (!CALM) root.add(m);
    });
    star = new THREE.Mesh(geo('Star'), mat({ obj: 1, base: '#ffffff' })); if (!CALM) scene.add(star);
    size(); onReady && onReady();
  });
  addEventListener('resize', size);
  addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; });

  const clock = new THREE.Clock(); let spin = 0, visible = true;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; });
  function frame() {
    requestAnimationFrame(frame);
    if (!sphere || !visible) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    const v = Math.min(Math.abs(vel) / 2600, 1);
    spin += dt * (0.12 + v * 1.6) * Math.sign(vel || 1);
    root.position.set(S.x * vw + mouse.x * 0.18, S.y * vh - mouse.y * 0.14, 0);
    root.scale.setScalar(Math.max(S.s, 0.0001));
    root.rotation.set(mouse.y * 0.25, spin * 0.35 + mouse.x * 0.35 + S.spin, 0);
    mats.forEach((m) => { m.uniforms.uT.value = t; m.uniforms.uTone.value = S.tone; m.uniforms.uSat.value = S.sat; });
    sphere.material.uniforms.uAmp.value = S.amp + v * 0.06;
    if (CALM) sphere.material.uniforms.uAlpha.value = S.tone;       // цветной шар не показываем: он виден только растром
    sphere.material.uniforms.uSoft.value.set(Math.cos(t * 0.35), Math.sin(t * 0.35));
    sphere.rotation.y = -root.rotation.y * 0.6;                     // свет на сфере почти не вращается вместе с орбитами
    sats.forEach((m) => {
      const u = m.userData, a = u.a + t * u.sp, r = u.r * S.orbit;
      m.position.set(Math.cos(a) * r, u.y * 1.3 * S.orbit + Math.sin(t * 0.7 + u.a) * 0.06, Math.sin(a) * r);
      m.rotation.set(Math.sin(t * 0.4 + u.a) * 0.3, -root.rotation.y + Math.sin(t * 0.25 + u.a * 2.0) * 0.7, Math.cos(t * 0.3 + u.a) * 0.15);
      m.scale.setScalar(u.sc * S.sat_s); m.material.uniforms.uAlpha.value = S.sat_a;
    });
    rings.forEach((m) => { m.rotation.z += dt * (0.05 + m.userData.i * 0.04); m.material.uniforms.uAlpha.value = S.ring; });
    star.position.set(S.x * vw - S.s * 1.45, S.y * vh + S.s * 1.0, 0.5);        // слева от сферы, как звезда над буквами логотипа
    star.scale.setScalar(Math.max(S.star * S.s * 0.8, 0.0001));
    star.rotation.set(Math.sin(t * 0.5) * 0.12 + mouse.y * 0.3, Math.sin(t * 0.3) * 0.35 + mouse.x * 0.5, Math.sin(t * 0.4) * 0.05);
    glow.material.uniforms.uT.value = t; glow.material.uniforms.uGlow.value = S.glow;
    glow.material.uniforms.uC.value.set(0.5 + (S.x * vw) / (vw * 2 * 1.9), 0.5 + (S.y * vh) / (vh * 2 * 1.9));
    renderer.render(scene, cam);
  }

  frame();
  return { renderer };
}
