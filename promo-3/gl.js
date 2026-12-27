/* =====================================================================
   LIA · промо v3 · живой градиент. Один холст WebGL на весь сайт: он переезжает в то большое окно,
   которое сейчас на экране (первый экран, кульминация, заявка). Основа — файлы градиентов дизайнера
   из брендбука (img/grad-*.webp): шейдер медленно колышет их, закручивает под курсором и кладёт зерно.
   ===================================================================== */
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;
uniform vec2 uRes,uM;uniform float uT,uK,uDim;uniform sampler2D uTex;
float hs(vec2 p){p=fract(p*vec2(233.34,851.73));p+=dot(p,p+23.45);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*ns(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
 vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;vec2 p=vec2(uv.x*asp,uv.y);
 float t=uT*.05;float f=fb(p*1.2+vec2(t,-t*.6));float g=fb(p*2.2+vec2(-t*1.3,t)+f*1.5);
 vec2 m=vec2(uM.x*asp,uM.y);vec2 d=p-m;float sw=exp(-dot(d,d)*5.)*uK;float c=cos(sw*.9),s=sin(sw*.9);
 vec2 q=uv-.5;q+=(mat2(c,-s,s,c)*d-d)/vec2(asp,1.);
 float ta=1.7778;q*=asp>ta?vec2(1.,ta/asp):vec2(asp/ta,1.);
 float tt=uT*.22;
 q+=vec2(.045*sin(q.y*3.1+tt)+.024*sin(q.y*6.3-tt*1.4+1.7),.05*sin(q.x*2.7-tt*.9+.6)+.022*cos(q.x*5.6+tt*1.2));
 q+=(vec2(f,g)-.5)*vec2(.09,.11);q=q*.86+.5;
 vec3 col=texture2D(uTex,clamp(q,.004,.996)).rgb;
 col=mix(col,vec3(.024,.039,.094),uDim);
 col+=vec3(.25,.4,1.)*sw*.22;
 col+=(hs(mod(gl_FragCoord.xy,701.)+floor(uT*12.)*1.618)-.5)*.07;
 gl_FragColor=vec4(col,1.);}`;

export function initGL(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['uRes', 'uM', 'uT', 'uK', 'uDim', 'uTex'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
  const tex = {}; let cur = null;
  const load = (name) => new Promise((res) => {
    const im = new Image();
    im.onload = () => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
      tex[name] = t; res();
    };
    im.onerror = res; im.src = `img/grad-${name}.webp`;
  });
  const state = { dim: 0.3, k: 0, mx: 0.6, my: 0.5, tx: 0.6, ty: 0.5, tk: 0 };
  addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect(); if (!r.width) return;
    const x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
    const inside = x > 0 && x < 1 && y > 0 && y < 1; state.tk = inside ? 1 : 0; if (inside) { state.tx = x; state.ty = y; }
  });
  let visible = true; new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; const t0 = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || !cur || document.hidden) return;
    const k = Math.min(devicePixelRatio || 1, 1.25);
    const w = Math.max(2, Math.round(canvas.clientWidth * k)), h = Math.max(2, Math.round(canvas.clientHeight * k));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    state.mx += (state.tx - state.mx) * 0.06; state.my += (state.ty - state.my) * 0.06; state.k += (state.tk - state.k) * 0.05;
    gl.bindTexture(gl.TEXTURE_2D, tex[cur]);
    gl.uniform2f(U.uRes, w, h); gl.uniform2f(U.uM, state.mx, state.my); gl.uniform1f(U.uK, state.k);
    gl.uniform1f(U.uT, reduce ? 8 : (now - t0) / 1000); gl.uniform1f(U.uDim, state.dim); gl.uniform1i(U.uTex, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const ready = Promise.all(['bend', 'beam', 'arc'].map(load)).then(() => { cur = 'bend'; requestAnimationFrame(frame); });
  return { ready, state, attach(host, name) { if (canvas.parentElement !== host) host.prepend(canvas); if (tex[name]) cur = name; } };
}
