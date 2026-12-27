/* Общая основа всех вариантов: 11 градиентов брендбука лежат в img/atlas.webp,
   шейдер берёт любой из них функцией G(номер, координаты).
   0 дуга · 1 кобальт · 2 глубокий синий · 3 зелёный S · 4 зелёный · 5 светлый · 6 оранжевая дуга · 7 красный · 8 сияние · 9 багровый · 10 песочный */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = document.querySelector('.hero');
  const go = () => hero.classList.add('go');
  const HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 res;uniform float time,energy,intro,dpr;uniform vec2 mouse;uniform sampler2D atlas,tex2;
float hs(vec2 p){p=fract(p*vec2(233.34,851.73));p+=dot(p,p+23.45);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p),w=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),w.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),w.x),w.y);}
vec3 G(float i,vec2 q){q=clamp(q,.008,.992);i=floor(i+.5);float c=mod(i,4.),r=floor(i/4.+.001);return texture2D(atlas,vec2((c+q.x)/4.,(r+1.-q.y)/3.)).rgb;}
vec2 cov(vec2 uv,float a){float t=1.7778;return (uv-.5)*(a>t?vec2(1.,t/a):vec2(a/t,1.))+.5;}
vec2 flow(vec2 q,float t,float am){q-=.5;q+=am*vec2(.05*sin(q.y*3.1+t)+.028*sin(q.y*6.3-t*1.4+1.7),.055*sin(q.x*2.7-t*.9+.6)+.026*cos(q.x*5.6+t*1.2));return q*.86+.5;}
vec2 swirl(vec2 uv,float a){vec2 d=(uv-mouse)*vec2(a,1.);float g=exp(-dot(d,d)*7.)*(.25+energy)*.9;float c=cos(g),s=sin(g);return mouse+mat2(c,-s,s,c)*d/vec2(a,1.);}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 tame(vec3 c,float k){return c*mix(1.,k,smoothstep(.3,.95,lum(c)));}
vec3 TN(float i){i=floor(i+.5);return i<2.5?vec3(.36,.60,1.):i<4.5?vec3(.30,.86,.56):i<5.5?vec3(.42,.64,1.):i<6.5?vec3(1.,.55,.20):i<7.5?vec3(1.,.30,.26):vec3(1.,.56,.20);}
vec3 GT(float i,vec2 q,float k){vec3 c=G(i,q);return c*mix(vec3(1.),TN(i),k*smoothstep(.25,.95,lum(c)));}
vec3 grain(vec3 c,float a){return clamp(c+(hs(mod(gl_FragCoord.xy,701.)+floor(time*12.)*1.618)-.5)*a,0.,1.);}
`;
  const P = { x: .5, y: .5, tx: .5, ty: .5, energy: 0, hover: false, reduce };
  let lx = null, ly;
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    P.tx = (e.clientX - r.left) / r.width; P.ty = 1 - (e.clientY - r.top) / r.height; P.hover = true;
    if (lx != null) P.energy = Math.min(1, P.energy + Math.hypot(e.clientX - lx, e.clientY - ly) / 500);
    lx = e.clientX; ly = e.clientY;
  });
  hero.addEventListener('pointerleave', () => { P.hover = false; lx = null; });

  function run({ frag, ratio = 1, uniforms = {}, frame, idle, texture, dur = 2.6, ease = .08 }) {
    const cv = hero.querySelector('canvas');
    const gl = cv.getContext('webgl', { antialias: false, alpha: false });
    const fail = (m) => { console.error('LIA hero:', m); cv.style.display = 'none'; go(); if (frame) { const f = (n) => { frame(P, n / 1000, 1, {}); requestAnimationFrame(f); }; f(0); } };
    if (!gl) return fail('нет WebGL');
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, HEAD + frag]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) return fail(gl.getShaderInfoLog(o));
      gl.attachShader(pr, o);
    }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return fail(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const loc = {}, U = (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(pr, n)));
    const put = (unit, img) => {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    };
    gl.uniform1i(U('atlas'), 0); gl.uniform1i(U('tex2'), 1);
    const im = new Image();
    im.onerror = () => fail('не загрузились градиенты');
    im.onload = async () => {
      put(0, im);
      await document.fonts.ready;
      let w = 0, h = 0, t0 = null, vis = true, raf = 0;
      const draw = (now) => {
        raf = 0; if (t0 == null) { t0 = now; go(); }
        const t = reduce ? 9 : (now - t0) / 1000, k = reduce ? 1 : Math.min(1, t / dur), intro = 1 - Math.pow(1 - k, 3);
        const D = Math.min(devicePixelRatio || 1, ratio), W = Math.round(cv.clientWidth * D), H = Math.round(cv.clientHeight * D);
        if (W !== w || H !== h) { w = cv.width = W; h = cv.height = H; gl.viewport(0, 0, W, H); if (texture) put(1, texture(W, H, D)); }
        if (!P.hover) { const q = idle ? idle(t) : [.5 + .28 * Math.sin(t * .31), .5 + .2 * Math.sin(t * .23 + 1.3)]; P.tx = q[0]; P.ty = q[1]; }
        const e = reduce ? 1 : ease; P.x += (P.tx - P.x) * e; P.y += (P.ty - P.y) * e; P.energy *= .965;
        const v = Object.assign({}, uniforms, frame ? frame(P, t, intro, { w: cv.clientWidth, h: cv.clientHeight }) : {});
        gl.uniform2f(U('res'), W, H); gl.uniform1f(U('time'), t); gl.uniform1f(U('dpr'), D); gl.uniform2f(U('mouse'), P.x, P.y);
        gl.uniform1f(U('energy'), P.energy); gl.uniform1f(U('intro'), intro);
        for (const n in v) Array.isArray(v[n]) ? gl.uniform1fv(U(n + '[0]'), v[n]) : gl.uniform1f(U(n), v[n]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (vis && (!reduce || P.hover)) raf = requestAnimationFrame(draw);
      };
      new IntersectionObserver(([x]) => { vis = x.isIntersecting; if (vis && !raf) raf = requestAnimationFrame(draw); }).observe(cv);
      if (reduce) { addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(draw); }); hero.addEventListener('pointermove', () => { if (!raf) raf = requestAnimationFrame(draw); }); }
    };
    im.src = 'img/atlas.webp';
  }
  /* реальные реплики с лендинга, слово в слово: время, гость, LIA */
  const TALK = [
    ['01:12', 'Простите, что так поздно 🙈 Хочу сделать подмышки до отпуска, улетаю через три дня. Успею?', 'Пишите в любое время 🤍 Один сеанс точно успеем, волосы станут заметно тоньше.'],
    ['10:17', 'А какое образование у ваших мастеров?', 'Все наши мастера имеют медицинское образование и необходимую квалификацию, а также прошли специальное обучение и интенсив-тренинги по работе с лазерным оборудованием 🤍'],
    ['12:41', 'Почему у вас дороже, чем в студии рядом?', 'Наши цены сформированы исходя из стоимости аппаратов: у нас стоят только новые лицензированные модели, за безопасность и результативность которых мы в ответе.'],
    ['14:20', 'Я сделала 4 сеанса на диоде в другой студии. Можно продолжить у вас на александрите?', 'Да, конечно! Перед сеансом мастер посмотрит кожу, тип волос и подберёт параметры под александрит.'],
    ['18:40', 'Пила антибиотики, и появились высыпания. Можно делать эпиляцию?', 'В некоторых случаях эпиляция разрешена. Минутку, я сейчас уточню этот момент у мастера и вернусь'],
    ['21:05', 'А сколько это будет стоить?', 'Ноги полностью — 6 500 ₽ за сеанс.'],
    ['23:47', 'Кто ответит моим гостям в нерабочее время?', 'Здравствуйте! Меня зовут LIA, я отвечу даже на нестандартные вопросы гостя и доведу его до записи!'],
    ['11:02', 'И ещё: сколько стоит бикини? Это больно? Есть окна сегодня?', 'Сегодня есть свободные окошки в 14:00 и 17:30 — когда вам было бы удобнее?'],
    ['22:14', 'Хорошо, давайте попробуем', 'В студии на Маяковской у Марины есть четверг, 19:30 и пятница, 11:00. Как вам удобнее?'],
    ['21:30', 'Хотела спросить: у меня тёмная кожа после отпуска, мне вообще подойдёт лазер? И сколько тогда сеансов?', 'Перед процедурой мастер обязательно оценит состояние кожи и подберёт безопасный режим.'],
    ['15:22', 'Первый раз. Хочу ноги полностью, вот фото', 'Спасибо! Одну секунду, сейчас подскажу…'],
  ];
  window.LIA = { run, P, hero, reduce, TALK };
})();
