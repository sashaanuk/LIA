/* =====================================================================
   LIA · новая версия лендинга. Движение страницы.
   Все тексты лежат в index.html. Этот файл только «проигрывает» их:
   печатает ответы, двигает облако, дорисовывает линии.
   Если в системе включено «уменьшить движение», всё показывается сразу.
   ===================================================================== */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isMobile = () => innerWidth < 900;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // Запускает действие, когда блок появился на экране (анимации не идут «за кадром»)
  function onView(els, cb, { threshold = 0.25, margin = '0px', out = null } = {}) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { cb(e.target); if (!out) io.unobserve(e.target); }
        else if (out) out(e.target);
      });
    }, { threshold, rootMargin: margin });
    els.forEach((el) => io.observe(el));
  }

  // Делит текст на слова: нужно, чтобы слова выезжали или темнели по одному
  function splitWords(el, start = 0) {
    const words = el.textContent.trim().split(/[ \n\t]+/);
    el.innerHTML = words.map((w, i) => `<span class="w" style="--i:${start + i}">${w}</span>`).join(' ');
    return words.length;
  }

  /* ===== Линии блоков дорисовываются, когда блок появляется ===== */
  onView($$('.sec'), (el) => el.classList.add('in'), { threshold: 0, margin: '0px 0px -12% 0px' });
  onView($$('[data-in]'), (el) => el.classList.add('in'), { threshold: 0.3 });

  const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';

  const cssColor = (name) => {
    const v = getComputedStyle(root).getPropertyValue(name).trim().replace('#', '');
    return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255);
  };

  /* =====================================================================
     Зернистое поле со свечением под курсором: первый экран и блок заявки.
     Основа — фирменные градиенты из брендбука (TEX): шейдер медленно их колышет и
     кладёт сверху зерно, свечение и молнию. Перенесено с текущего сайта:
     чем быстрее двигается мышка, тем ярче вспышка; без мышки свечение дрейфует само.
     ===================================================================== */
  const FIELD = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform vec2 u_res;uniform float u_time;uniform vec2 u_mouse;uniform float u_energy;uniform float u_dark;uniform float u_navy;uniform vec3 u_c1;uniform vec3 u_c2;uniform float u_grain;uniform float u_add;uniform sampler2D u_tex;uniform float u_texon;uniform float u_dim;uniform float u_in;uniform float u_zoom;uniform vec2 u_off;uniform float u_lvl;',
    'float hs(vec2 p){p=fract(p*vec2(233.34,851.73));p+=dot(p,p+23.45);return fract(p.x*p.y);}',
    'float ns(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 w=f*f*(3.0-2.0*f);return mix(mix(hs(i),hs(i+vec2(1.0,0.0)),w.x),mix(hs(i+vec2(0.0,1.0)),hs(i+vec2(1.0,1.0)),w.x),w.y);}',
    'float fb(vec2 p){float v=0.0;float a=0.5;for(int i=0;i<4;i++){v+=a*ns(p);p=p*2.03+vec2(1.7,9.2);a*=0.5;}return v;}',
    // шкала первого экрана: серебро, сталь, синий, глубокий синий, почти чёрный
    'vec3 rmp(float k){vec3 c=mix(vec3(0.933,0.945,0.953),vec3(0.706,0.761,0.804),smoothstep(0.0,0.38,k));c=mix(c,vec3(0.498,0.576,0.659),smoothstep(0.38,0.55,k));c=mix(c,vec3(0.29,0.353,0.573),smoothstep(0.55,0.68,k));c=mix(c,vec3(0.165,0.184,0.40),smoothstep(0.68,0.82,k));c=mix(c,vec3(0.04,0.043,0.07),smoothstep(0.82,1.0,k));return c;}',
    'void main(){',
    ' float asp=u_res.x/u_res.y;',
    ' vec2 uv=gl_FragCoord.xy/u_res;',
    ' vec2 p=vec2(uv.x*asp,uv.y);',
    ' float t=u_time*0.05;',
    ' float f=fb(p*1.3+vec2(t,-t*0.6));',
    ' float g=fb(p*2.4+vec2(-t*1.3,t)+f*1.5);',
    ' vec2 m=vec2(u_mouse.x*asp,u_mouse.y);',
    ' vec2 d=p-m+(vec2(f,g)-0.5)*0.22;',
    ' float r=length(d*vec2(1.0,1.2));',
    ' float halo=exp(-r*r*6.0);',
    ' float core=exp(-r*r*40.0);',
    ' float streak=exp(-abs(d.y)*140.0)*exp(-abs(d.x)*3.0);',
    ' float lumD=mix(0.17,0.27,smoothstep(0.3,0.8,f))+0.03*g;',
    ' float ph=step(asp,0.9);',
    ' float k=mix(uv.x*0.72+(1.0-uv.y)*0.22,(1.0-uv.y)*1.25,ph)+(f-0.5)*0.36+(g-0.5)*0.08;',
    ' vec3 cl=rmp(clamp(k,0.0,mix(1.0,0.84,ph)));',   // на телефоне низ — глубокий синий, без ухода в чёрное,
    ' cl=mix(cl,vec3(0.945,0.949,0.957),smoothstep(mix(0.16,0.045,ph),0.0,uv.y));',
    // тёмное поле бывает серым (заявка) и тёмно-синим (полоса «Круто?»)
    ' vec3 cn=mix(vec3(0.035,0.04,0.075),vec3(0.13,0.17,0.46),smoothstep(0.3,0.85,f));',
    ' cn=mix(cn,vec3(0.26,0.43,0.93),smoothstep(0.62,0.95,g)*0.35);',
    ' vec3 col=mix(cl,mix(vec3(lumD),cn,u_navy),u_dark);',
    // фирменный градиент: картинка заполняет поле целиком (как cover), края слегка плывут, под курсором ткань закручивается
    ' if(u_texon>0.5){',
    '  float ta=1.7778;vec2 q=uv-0.5;',
    '  float gg=exp(-dot(p-m,p-m)*6.0)*clamp(u_energy,0.0,1.0)*0.5;float ca=cos(gg),sa=sin(gg);vec2 dm=p-m;',
    '  q+=(mat2(ca,-sa,sa,ca)*dm-dm)/vec2(asp,1.0);',
    '  q*=asp>ta?vec2(1.0,ta/asp):vec2(asp/ta,1.0);',
    // свет течёт: две крупные медленные волны и мелкая рябь; при появлении складки сильнее и расправляются
    '  float tt=u_time*0.25;float am=0.75+2.0*(1.0-u_in);',
    '  q+=am*vec2(0.050*sin(q.y*3.1+tt)+0.028*sin(q.y*6.3-tt*1.4+1.7),0.055*sin(q.x*2.7-tt*0.9+0.6)+0.026*cos(q.x*5.6+tt*1.2));',
    '  q+=(vec2(f,g)-0.5)*vec2(0.09,0.11);',
    '  q=q*u_zoom+vec2(mix(0.5,0.56,ph),0.5)+u_off;',
    '  col=texture2D(u_tex,clamp(q,0.004,0.996)).rgb;',
    // появление: свет разгорается от источника справа сверху и растекается по экрану
    '  float far=length((uv-vec2(0.72,0.86))*vec2(asp,1.0))/length(vec2(asp,1.0))+(f-0.5)*0.35;',
    '  col=mix(vec3(0.024,0.039,0.094),col,smoothstep(far-0.05,far+0.40,u_in*1.55)*smoothstep(0.0,0.25,u_in));',
    // затемнение под текстом: на первом экране — слева, как в макете; на телефоне и в заявке — ровное
    '  float sh=mix(0.12,0.62,smoothstep(0.0,0.30,uv.x))*(1.0-smoothstep(0.50,0.72,uv.x));',
    '  sh=mix(sh,0.60,ph);sh=mix(sh,u_lvl,u_dim);',
    '  col=mix(col,vec3(0.024,0.039,0.094),sh);',
    ' }',
    ' col+=mix(-0.05,0.06,max(u_dark,u_texon))*halo*mix(1.0,0.5,u_texon);',
    ' float e=clamp(u_energy,0.0,1.0);',
    ' float s=smoothstep(0.0,0.6,r);',
    ' vec3 tint=mix(mix(u_c2,u_c1,s),mix(u_c2,u_c2*0.45,s),max(u_dark,u_texon));',
    // только свет (для вопросов): синее свечение и белая молния на чёрном, дальше смешивается через screen
    ' if(u_add>0.5){vec3 tn=mix(u_c2,u_c2*0.45,s);gl_FragColor=vec4(clamp(tn*halo*e*0.9+vec3(core*e*0.2+streak*e*0.75),0.0,1.0),1.0);return;}',
    ' col=mix(col,tint,halo*e*0.8);',
    ' col+=vec3(core*e*0.16+streak*e*0.5);',
    ' float gr=hs(mod(gl_FragCoord.xy,701.0)+floor(u_time*12.0)*1.618)-0.5;',
    ' col+=gr*u_grain*mix(1.0,1.25,u_dark);',
    ' gl_FragColor=vec4(clamp(col,0.0,1.0),1.0);',
    '}',
  ].join('\n');
  // Фирменные градиенты, 320×180: они гладкие, видеокарта растягивает их без потерь, зерно добавляет шейдер.
  // Лежат прямо здесь, чтобы первый экран не ждал картинку. bend — первый экран, arc — заявка.
  const TEX = {
    bend: 'data:image/jpeg;base64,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',
    arc: 'data:image/jpeg;base64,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',
  };
  const laser = (root.dataset.tone || 'laser') === 'laser';
  const GLOW = {                     // цвет свечения; для кобальта — те же значения, что на текущем сайте
    c1: laser ? [0.76, 0.84, 0.96] : cssColor('--sky'),
    c2: laser ? [0.23, 0.38, 0.86] : cssColor('--accent'),
  };
  const coarse = matchMedia('(pointer: coarse)').matches;
  const fields = [];
  let wakeFields = () => {};          // перезапуск цикла отрисовки, когда поле снова на экране (см. ниже)
  $$('canvas[data-field]').forEach((canvas) => {
    const navy = canvas.dataset.field === 'navy';
    const add = canvas.dataset.field === 'glow';
    const dark = navy || add || canvas.dataset.field === 'dark';
    let gl = null;
    try { gl = canvas.getContext('webgl', { antialias: false, alpha: false }); } catch (e) { gl = null; }
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = gl && mk(gl.VERTEX_SHADER, VERT);
    const fs = gl && mk(gl.FRAGMENT_SHADER, FIELD);
    const fail = () => { if (dark && !canvas.dataset.tex) canvas.style.display = 'none'; else canvas.classList.add('gl-fallback'); };
    if (!vs || !fs) { fail(); return; }
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { fail(); return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = {};
    ['u_res', 'u_time', 'u_mouse', 'u_energy', 'u_dark', 'u_navy', 'u_c1', 'u_c2', 'u_grain', 'u_add', 'u_tex', 'u_texon', 'u_dim', 'u_in', 'u_zoom', 'u_off', 'u_lvl'].forEach((n) => { u[n] = gl.getUniformLocation(prog, n); });
    gl.uniform1f(u.u_navy, navy ? 1 : 0);
    gl.uniform1f(u.u_add, add ? 1 : 0);
    gl.uniform1f(u.u_texon, 0);
    // настройки кадра из разметки: data-zoom (меньше — крупнее), data-ox/oy (сдвиг), data-dim и data-level (ровное затемнение и его сила)
    const num = (k, d) => (canvas.dataset[k] != null ? parseFloat(canvas.dataset[k]) : d);
    gl.uniform1f(u.u_dim, num('dim', dark ? 1 : 0));
    gl.uniform1f(u.u_lvl, num('level', 0.62));
    gl.uniform1f(u.u_zoom, num('zoom', 0.84));
    gl.uniform2f(u.u_off, num('ox', 0), num('oy', 0));
    const ix = parseFloat(canvas.dataset.x) || 0.5, iy = parseFloat(canvas.dataset.y) || 0.5;
    const F = { gl, u, canvas, dark, ix, iy, mx: ix, my: iy, tx: ix, ty: iy, energy: dark ? 0 : 0.6, visible: true, hover: false, lx: null, ly: null, off: add };
    canvas._field = F;
    if (TEX[canvas.dataset.tex]) {       // пока градиент не готов — ровный тёмный фон, потом свет разгорается
      F.wait = true;
      const im = new Image();
      im.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
        [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
          .forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
        gl.uniform1i(u.u_tex, 0);
        gl.uniform1f(u.u_texon, 1);
        F.wait = false;
        canvas.classList.add('is-ready');
        if (reduce) drawField(F, 8); else wakeFields();
      };
      im.src = TEX[canvas.dataset.tex];
    }
    fields.push(F);
    const host = canvas.parentElement;
    host.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      F.tx = (e.clientX - r.left) / r.width;
      F.ty = 1 - (e.clientY - r.top) / r.height;
      if (F.lx != null) F.energy = Math.min(1, F.energy + Math.hypot(e.clientX - F.lx, e.clientY - F.ly) / 240);
      F.lx = e.clientX; F.ly = e.clientY; F.hover = true;
    });
    host.addEventListener('pointerleave', () => { F.hover = false; F.lx = null; });
    // браузер может отобрать WebGL (iPhone после сворачивания, нехватка памяти): тогда тот же запасной фон, что без WebGL
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); F.lost = true; fail(); });
    new IntersectionObserver(([en]) => { F.visible = en.isIntersecting; if (F.visible) wakeFields(); }).observe(canvas);
  });
  const drawField = (F, t) => {
    const { gl, u, canvas } = F;
    const w = Math.max(2, Math.round(canvas.clientWidth || 2));
    const h = Math.max(2, Math.round(canvas.clientHeight || 2));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    if (!F.hover) {
      F.tx = F.ix + 0.14 * Math.sin(t * 0.23);
      F.ty = F.iy + 0.16 * Math.sin(t * 0.17 + 1.3);
    }
    F.mx += (F.tx - F.mx) * 0.08;
    F.my += (F.ty - F.my) * 0.08;
    F.energy *= 0.975;
    if (coarse && !F.hover) F.energy = Math.max(F.energy, F.dark ? 0.32 : 0.48);   // на телефоне свечение дрейфует само
    gl.uniform2f(u.u_res, w, h);
    gl.uniform1f(u.u_time, t);
    gl.uniform2f(u.u_mouse, F.mx, F.my);
    gl.uniform1f(u.u_energy, F.energy);
    gl.uniform1f(u.u_dark, F.dark ? 1 : 0);
    gl.uniform3fv(u.u_c1, GLOW.c1);
    gl.uniform3fv(u.u_c2, GLOW.c2);
    gl.uniform1f(u.u_grain, 0.08);
    if (F.t0 == null) F.t0 = t;                                        // первый кадр на экране — начало появления
    const k = reduce ? 1 : clamp((t - F.t0) / 3.2);
    gl.uniform1f(u.u_in, 1 - Math.pow(1 - k, 2.2));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  if (fields.length) {
    if (reduce) fields.forEach((F) => { if (!F.wait) drawField(F, 8); });
    else {
      const fieldT0 = performance.now();
      const live = (F) => F.visible && !F.off && !F.lost && !F.wait;
      // цикл идёт, пока хоть одно поле на экране; когда все за кадром — засыпает, батарея не тратится
      let fieldRaf = 0;
      const fieldTick = (now) => {
        const t = (now - fieldT0) / 1000;
        let any = false;
        fields.forEach((F) => { if (live(F)) { drawField(F, t); any = true; } });
        fieldRaf = any ? requestAnimationFrame(fieldTick) : 0;
      };
      wakeFields = () => { if (!fieldRaf && fields.some(live)) fieldRaf = requestAnimationFrame(fieldTick); };
      fieldRaf = requestAnimationFrame(fieldTick);
    }
  }

  /* =====================================================================
     Переписки играются как настоящие: сообщение гостя, «LIA печатает…»,
     ответ по буквам с мигающим курсором. Старые сообщения уезжают вверх.
     ===================================================================== */
  class Chat {
    constructor(el) {
      this.el = el;
      this.items = Array.from(el.children);
      this.run = 0;
      this.played = false;
      this.texts = new Map();
      this.items.forEach((it) => { const t = this.target(it); if (t) this.texts.set(t, t.textContent); });
    }
    target(it) {
      if (it.matches('.msg.l, [data-typed]')) return it;
      return it.querySelector('.msg.l');
    }
    restore() {
      this.texts.forEach((txt, t) => { t.textContent = txt; t.classList.remove('is-typing'); });
      const ind = this.el.querySelector('.typing');
      if (ind) ind.remove();
    }
    showAll() {
      this.run++; this.restore();
      this.items.forEach((it) => { it.classList.remove('is-hid', 'pop'); it.classList.add('tag-on'); });
    }
    hideAll() {
      this.run++; this.restore();
      this.items.forEach((it) => { it.classList.add('is-hid'); it.classList.remove('tag-on', 'pop'); });
    }
    reserve() {   // запоминает высоту, чтобы страница не прыгала, пока сообщения появляются
      const oy = getComputedStyle(this.el).overflowY;
      if (oy === 'auto' || oy === 'scroll') return;
      this.el.style.minHeight = '';
      if (this.el.offsetHeight) this.el.style.minHeight = this.el.offsetHeight + 'px';
    }
    bottom() {
      const el = this.el;
      if (el.scrollHeight > el.clientHeight + 2) el.scrollTop = el.scrollHeight;
    }
    show(it) { it.classList.remove('is-hid'); it.classList.add('pop'); }
    async type(t, ok) {
      const chars = Array.from(this.texts.get(t));
      const step = Math.max(1, Math.round(chars.length / 55));
      t.textContent = '';
      t.classList.add('is-typing');
      for (let i = step; ; i += step) {
        if (!ok()) return;
        t.textContent = chars.slice(0, i).join('');
        this.bottom();
        if (i >= chars.length) break;
        await wait(22);
      }
      t.classList.remove('is-typing');
    }
    async play() {
      this.played = true;
      if (reduce) { this.showAll(); return; }
      this.hideAll();
      const run = this.run;
      const ok = () => run === this.run;
      await wait(250);
      let who = [];
      for (const it of this.items) {
        if (!ok()) return;
        if (it.matches('.who')) { who.push(it); continue; }
        const t = this.target(it);
        if (t) {
          const ind = document.createElement('p');
          ind.className = 'typing';
          ind.innerHTML = 'LIA печатает…<i><b></b></i>';
          this.el.insertBefore(ind, who[0] || it);
          this.bottom();
          await wait(640);
          ind.remove();
          if (!ok()) return;
          who.forEach((w) => this.show(w));
          this.show(it);
          await this.type(t, ok);
          if (!ok()) return;
          it.classList.add('tag-on');
          await wait(280);
        } else {
          who.forEach((w) => this.show(w));
          this.show(it);
          it.classList.add('tag-on');
          this.bottom();
          await wait(it.matches('.note, .hint') ? 520 : 680);
        }
        who = [];
      }
    }
  }

  const chats = new Map();
  $$('[data-chat]').forEach((el) => chats.set(el, new Chat(el)));
  const chatOf = (el) => chats.get(el);

  // Лента примеров на телефоне: переписка карточки видна сразу, без «пустой карточки» и набора по буквам.
  // Пока набирался текст, карточка после листания несколько секунд оставалась пустой, а каждая буква
  // заставляла телефон перерисовывать полупрозрачные сообщения: это и ощущалось как тормоза.
  const instant = (c) => isMobile() && c.el.closest('.ex, #pochemu .why');
  const armChats = () => {
    chats.forEach((c) => {
      if (c.played) return;
      if (instant(c)) { c.played = true; c.showAll(); requestAnimationFrame(() => c.bottom()); return; }
      c.showAll(); c.reserve(); if (!reduce) c.hideAll();
    });
  };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => {
    const deep = location.hash.match(/^#shag-(\d)$/);      // ссылка вида …/#shag-3 открывает сразу третий шаг
    if (deep && stepEls[deep[1] - 1]) { setStep(deep[1] - 1, false); $('.steps-nav').scrollIntoView(); }
    armChats();
    // обычные переписки стартуют сами, когда доезжают до экрана
    onView($$('[data-chat]').filter((el) => el.dataset.chat === ''), (el) => { const c = chatOf(el); if (!c.played) c.play(); }, { threshold: 0.35 });
    // на телефоне карточка ленты примеров показывается целиком, как только до неё долистали (если ещё не показана)
    onView($$('.ex'), (el) => {
      if (!isMobile()) return;
      const c = chatOf($('[data-chat]', el));
      if (!c.played) { c.played = true; c.showAll(); requestAnimationFrame(() => c.bottom()); }
    }, { threshold: 0.6 });
  });

  let lastW = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === lastW) return;
    lastW = innerWidth;
    chats.forEach((c) => { c.el.style.minHeight = ''; if (c.played) c.showAll(); });
    exActive = -1;
  });

  $$('[data-replay]').forEach((b) => b.addEventListener('click', () => {
    const c = chatOf(document.getElementById(b.dataset.replay));
    if (c) c.play();
  }));

  /* ===== Первый экран: заголовок выезжает по словам с пружинкой, потом играет диалог ===== */
  const hero = $('.hero');
  if (hero) {
    let n = 0;
    $$('h1 .ln', hero).forEach((ln) => { n += splitWords(ln, n); });
    const hc = chatOf($('[data-chat="hero"]'));
    if (hc && !reduce) hc.hideAll();
    // первый экран оживает, когда экран загрузки ушёл (picks.js шлёт событие lia:ready); без экрана загрузки — сразу
    const startHero = () => {
      const f = $('canvas.gl', hero); if (f && f._field) f._field.t0 = null;      // свет разгорается заново, уже на виду
      setTimeout(() => hero.classList.add('go'), 60);
      if (hc) setTimeout(() => hc.play(), reduce ? 0 : 1500);
    };
    if (root.classList.contains('is-pre')) addEventListener('lia:ready', startHero, { once: true }); else startHero();
  }

  /* ===== Шапка: вниз — остаются кнопка и бургер, вверх — выезжает белой плашкой ===== */
  const hdr = $('#hdr');
  const burger = $('.burger');
  let lastY = scrollY;
  const closeMenu = () => { hdr.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); };
  // на телефоне направление прокрутки «дрожит» (инерция, резинка у краёв), поэтому шапка меняется
  // только после уверенного хода в одну сторону (48px) и не чаще раза в 450мс; на компьютере — как раньше
  let dir = 0, acc = 0, flipAt = 0;
  function headerTick() {
    const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const y = Math.min(Math.max(scrollY, 0), max);
    const phone = isMobile();
    const dy = y - lastY;
    lastY = y;
    if (y < 120) { hdr.classList.remove('is-down', 'is-up'); acc = 0; dir = 0; return; }
    if (!dy) return;
    const d = dy > 0 ? 1 : -1;
    if (d !== dir) { dir = d; acc = 0; }
    acc += dy;
    if (Math.abs(acc) < (phone ? 48 : 4)) return;
    if (phone && performance.now() - flipAt < 450) return;
    const down = d > 0;
    if (hdr.classList.contains('is-down') === down && hdr.classList.contains('is-up') !== down) return;
    flipAt = performance.now();
    hdr.classList.toggle('is-down', down);
    hdr.classList.toggle('is-up', !down);
    if (down) closeMenu();
  }
  burger.addEventListener('click', () => {
    const open = hdr.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(open));
  });
  $$('.menu a').forEach((a) => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  document.addEventListener('click', (e) => { if (!hdr.contains(e.target)) closeMenu(); });

  /* ===== Лента примеров: телефон прилипает, переписки листаются вместе с прокруткой ===== */
  const exs = $('[data-exs]');
  const exItems = exs ? $$('.ex', exs) : [];
  let exActive = -1;
  function setEx(i) {
    if (i === exActive) return;
    exActive = i;
    exItems.forEach((e, k) => {
      e.classList.toggle('is-on', k === i);
      const c = chatOf($('[data-chat]', e));
      if (k === i) c.play(); else c.hideAll();
    });
  }
  function exTick() {
    if (!exs || isMobile()) return;
    const r = exs.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const total = r.height - innerHeight;
    const f = clamp(-r.top / total, 0, 0.9999) * exItems.length;
    const i = Math.floor(f);
    exItems.forEach((e, k) => $('.ex-cap', e).style.setProperty('--p', k === i ? (f - i).toFixed(3) : 0));
    if (r.top < innerHeight * 0.55) setEx(i);
  }
  exItems.forEach((e, k) => $('.ex-cap', e).addEventListener('click', () => {
    if (isMobile()) return;
    const r = exs.getBoundingClientRect();
    const total = r.height - innerHeight;
    scrollTo({ top: r.top + scrollY + total * (k + 0.04) / exItems.length, behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ===== Шаги как вкладки: клик по шагу меняет текст слева и переписку в телефоне ===== */
  const stepTabs = $$('.steps-nav a');
  const stepEls = $$('.step');
  let stepOn = -1;
  function setStep(i, play) {
    if (i === stepOn || !stepEls[i]) return;
    stepOn = i;
    stepTabs.forEach((t, k) => {
      t.classList.toggle('is-on', k === i);
      if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
    });
    stepEls.forEach((s, k) => {
      s.classList.toggle('is-on', k === i);
      const c = chatOf($('[data-chat]', s));
      c.showAll();                                   // останавливает переписку, если она ещё играла
      if (k === i && play) { c.reserve(); c.play(); }
    });
    const nav = stepTabs[i].parentElement;          // на узком экране лента пилюль сама доезжает до выбранного шага
    if (nav.scrollWidth > nav.clientWidth) {
      const t = stepTabs[i];
      nav.scrollTo({ left: t.offsetLeft - nav.offsetLeft - (nav.clientWidth - t.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
    }
  }
  setStep(0, false);
  stepTabs.forEach((t, k) => t.addEventListener('click', (e) => {
    e.preventDefault();
    setStep(k, true);
  }));
  addEventListener('hashchange', () => {
    const m = location.hash.match(/^#shag-(\d)$/);
    if (m && stepEls[m[1] - 1]) { setStep(m[1] - 1, true); $('.steps-nav').scrollIntoView(); }
  });

  /* ===== Крупные фразы темнеют по словам по мере прокрутки ===== */
  const scrubs = $$('[data-scrub]').map((el) => ({ el, n: splitWords(el), words: null }));
  scrubs.forEach((s) => { s.words = $$('.w', s.el); });
  function scrubTick() {
    if (reduce) return;
    const vh = innerHeight;
    scrubs.forEach((s) => {
      const r = s.el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      // слова темнеют, проходя «линию чтения»: на десктопе в нижней части экрана, на телефоне — ближе к середине, где глаз читает
      const line = isMobile() ? 0.6 : 0.84;
      const p = clamp((vh * line - r.top) / (r.height + 60));
      s.words.forEach((w, i) => w.style.setProperty('--o', clamp(p * (s.n + 2) - i).toFixed(2)));
    });
  }

  /* ===== Цепочка: линии дорисовываются при прокрутке ===== */
  const chain = $('[data-chain]');
  const links = chain ? $$('li', chain) : [];
  function chainTick() {
    if (!chain || reduce) return;
    const r = chain.getBoundingClientRect();
    if (r.bottom < -50 || r.top > innerHeight + 50) return;
    const p = clamp((innerHeight * 0.88 - r.top) / (innerHeight * 0.4)) * (links.length - 0.4);
    links.forEach((li, k) => {
      li.style.setProperty('--p', clamp(p - k).toFixed(3));
      li.style.setProperty('--d', p >= k ? 1 : 0);
    });
  }

  let ticking = false;
  const tick = () => { ticking = false; headerTick(); exTick(); scrubTick(); chainTick(); };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }, { passive: true });
  addEventListener('resize', tick);
  tick();

  /* ===== Счётчики набегают от нуля ===== */
  if (!reduce) {
    onView($$('[data-count]'), (el) => {
      const to = Number(el.dataset.count);
      const t0 = performance.now();
      const dur = 1500;
      const step = (now) => {
        const p = clamp((now - t0) / dur);
        el.textContent = Math.round(to * (1 - Math.pow(2, -10 * p)) / (1 - Math.pow(2, -10)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.6 });
  }

  /* ===== Боли: на компьютере свечение идёт за курсором, на телефоне лента листается сама, пока её не тронули ===== */
  /* пузыри LIA в «Профиле студии»: свечение идёт за курсором, как в блоке болей */
  const profile = $('.profile');
  if (profile && fine) {
    const bubbles = $$('.msg.l', profile);
    let pe = null;
    profile.addEventListener('pointermove', (e) => {
      if (pe) { pe = e; return; }
      pe = e;
      requestAnimationFrame(() => {
        bubbles.forEach((b) => {
          const r = b.getBoundingClientRect();
          b.style.setProperty('--x', (pe.clientX - r.left) + 'px');
          b.style.setProperty('--y', (pe.clientY - r.top) + 'px');
        });
        pe = null;
      });
    });
  }

  const pains = $('[data-pains]');
  if (pains) {
    const cards = $$('.pain', pains);
    if (fine) {
      let pe = null;
      pains.addEventListener('pointermove', (e) => {
        if (pe) { pe = e; return; }
        pe = e;
        requestAnimationFrame(() => {
          cards.forEach((c) => {
            const r = c.getBoundingClientRect();
            c.style.setProperty('--x', (pe.clientX - r.left) + 'px');
            c.style.setProperty('--y', (pe.clientY - r.top) + 'px');
          });
          pe = null;
        });
      });
    }
    const dotsBox = $('.pains-dots');
    cards.forEach(() => dotsBox.appendChild(document.createElement('i')));
    const dots = $$('i', dotsBox);
    const current = () => {
      const mid = pains.scrollLeft + pains.clientWidth / 2;
      let best = 0, bd = Infinity;
      cards.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
      return best;
    };
    const paint = () => { const i = current(); dots.forEach((d, k) => d.classList.toggle('on', k === i)); };
    pains.addEventListener('scroll', paint, { passive: true });
    paint();
    let touched = false, seen = false;
    ['pointerdown', 'touchstart', 'wheel'].forEach((ev) => pains.addEventListener(ev, () => { touched = true; }, { passive: true }));
    onView([pains], () => { seen = true; }, { threshold: 0.6, out: () => { seen = false; } });
    if (!reduce) {
      setInterval(() => {
        if (touched || !seen || !isMobile() || document.hidden) return;
        const next = (current() + 1) % cards.length;
        pains.scrollTo({ left: cards[next].offsetLeft - (pains.clientWidth - cards[next].offsetWidth) / 2, behavior: 'smooth' });
      }, 3400);
    }
  }

  /* ===== «Что изменится»: вкладки на телефоне ===== */
  const tabs = $$('.ben-tab');
  const cols = $$('.ben-col');
  tabs.forEach((t) => t.addEventListener('click', () => {
    tabs.forEach((x) => x.setAttribute('aria-selected', String(x === t)));
    cols.forEach((c, i) => c.classList.toggle('is-on', i === Number(t.dataset.ben)));
  }));

  /* ===== «Круто?» выпрыгивает в нижней трети экрана, затем LIA печатает ответ ===== */
  const kruto = $('#kruto');
  if (kruto) {
    onView([kruto], () => {
      kruto.classList.add('in');
      const c = chatOf($('#reply'));
      setTimeout(() => c && c.play(), reduce ? 0 : 750);
    }, { threshold: 0.5, margin: '0px 0px -30% 0px' });   // порог 1 не срабатывал при масштабе окна не 100%
  }

  /* ===== «Пыль» в блоке «Кто мы»: гуще к правому верхнему углу, под курсором расступается и подсвечивается ===== */
  const dustCanvas = $('[data-dust]');
  if (dustCanvas) {
    const sec = dustCanvas.parentElement;
    const ctx = dustCanvas.getContext('2d');
    let W = 0, H = 0, pts = [], mx = -9999, my = -9999, raf = 0, calm = 0, seen = false;
    const build = () => {
      const k = Math.min(devicePixelRatio || 1, 2);
      W = dustCanvas.clientWidth; H = dustCanvas.clientHeight;
      dustCanvas.width = W * k; dustCanvas.height = H * k;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      const n = Math.min(14000, Math.round(W * H / 100));   // плотность крупинок
      pts = [];
      for (let i = 0; i < n; i++) {
        const far = Math.random() < 0.3;        // часть крупинок рассыпана по всему блоку, остальные тянутся к правому верхнему углу
        pts.push({
          x: far ? Math.random() * W : W * (1 - Math.pow(Math.random(), 1.9)),
          y: far ? Math.random() * H : H * Math.pow(Math.random(), 2.1),
          r: 0.4 + Math.random() * 0.9,
          tone: Math.floor(Math.random() * 3),  // три степени прозрачности чёрного
          ox: 0, oy: 0,
        });
      }
      draw();
    };
    const TONES = ['rgba(20,20,20,.30)', 'rgba(20,20,20,.55)', 'rgba(20,20,20,.85)'];
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      let moving = false;
      const R = 140;
      const paths = [new Path2D(), new Path2D(), new Path2D()];   // точки одного тона рисуются одним махом — так быстрее
      for (const p of pts) {
        const dx = p.x - mx, dy = p.y - my;
        const d = Math.hypot(dx, dy);
        let tx = 0, ty = 0;
        if (d < R) { const f = (1 - d / R); tx = dx / (d || 1) * f * 42; ty = dy / (d || 1) * f * 42; }
        p.ox += (tx - p.ox) * 0.14; p.oy += (ty - p.oy) * 0.14;
        if (Math.abs(p.ox - tx) > 0.05 || Math.abs(p.oy - ty) > 0.05) moving = true;
        const px = p.x + p.ox, py = p.y + p.oy;
        paths[p.tone].moveTo(px + p.r, py);
        paths[p.tone].arc(px, py, p.r, 0, 6.2832);
      }
      paths.forEach((path, i) => { ctx.fillStyle = TONES[i]; ctx.fill(path); });
      return moving;
    };
    const loop = () => {
      const moving = draw();
      calm = moving ? 0 : calm + 1;
      raf = seen && calm < 30 ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => { calm = 0; if (!raf && seen) raf = requestAnimationFrame(loop); };
    build();
    new ResizeObserver(build).observe(dustCanvas);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(sec);
    if (fine && !reduce) {
      sec.addEventListener('pointermove', (e) => {
        const r = dustCanvas.getBoundingClientRect();
        mx = e.clientX - r.left; my = e.clientY - r.top; wake();
      });
      sec.addEventListener('pointerleave', () => { mx = my = -9999; wake(); });
    }
  }

  /* ===== «Почему не подведёт»: карточки пружинят, на телефоне — аккордеон ===== */
  const whys = $$('.why');
  onView(whys, (el) => el.classList.add('in'), { threshold: 0.3 });
  whys.forEach((w) => $('.why-h', w).addEventListener('click', () => {
    if (!isMobile() || w.closest('#pochemu')) return;   // в «Почему не подведёт» обе карточки на телефоне всегда раскрыты
    const open = !w.classList.contains('is-open');
    $$('.why', w.parentElement).forEach((x) => x.classList.remove('is-open'));
    if (open) {
      w.classList.add('is-open');
      const c = chatOf($('[data-chat]', w));
      if (c && !c.played) c.play();
      // закрытая сверху карточка сдвигает страницу — возвращаем открытую под шапку
      requestAnimationFrame(() => {
        const hdr = $('.hdr');
        const top = w.getBoundingClientRect().top + scrollY - ((hdr ? hdr.getBoundingClientRect().bottom : 70) + 12);
        scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
      });
    }
  }));

  /* ===== Вопросы: открыт всегда один. Заливка строки и светлая полоса — в style.css, молния первого экрана — холст .faq-glow ===== */
  const faqList = $('[data-faq]');
  if (faqList) {
    const items = $$('.faq', faqList);
    // молния: холст переезжает в строку под курсором, на входе вспышка, дальше светит от движения мыши
    const glow = $('.faq-glow', faqList);
    const G = glow && glow._field;
    if (G && fine && !reduce) {
      let offT = 0;
      $$('.faq-q', faqList).forEach((q) => q.addEventListener('pointerenter', (e) => {
        clearTimeout(offT);
        q.prepend(glow);
        const r = glow.getBoundingClientRect();
        G.tx = G.mx = (e.clientX - r.left) / r.width;
        G.ty = G.my = 1 - (e.clientY - r.top) / r.height;
        G.energy = 1; G.off = false; wakeFields();
      }));
      faqList.addEventListener('pointerleave', () => { offT = setTimeout(() => { G.off = true; }, 400); });
    }
    items.forEach((it) => {
      const q = $('.faq-q', it);
      q.addEventListener('click', () => {
        const open = !it.classList.contains('is-open');
        items.forEach((x) => { x.classList.remove('is-open'); $('.faq-q', x).setAttribute('aria-expanded', 'false'); });
        if (open) { it.classList.add('is-open'); q.setAttribute('aria-expanded', 'true'); }
      });
    });
  }

  /* ===== Письмо основательницы: на телефоне свёрнуто до ключевой фразы ===== */
  const more = $('.m-more');
  if (more) more.addEventListener('click', () => { more.closest('.letter').classList.add('is-open'); more.setAttribute('aria-expanded', 'true'); });

  /* ===== Свой курсор: маленький скруглённый квадратик; над ссылками и кнопками вырастает в кружок,
     над фото — в плашку с именем. Цвет «вычитается» из фона, поэтому курсор виден на любом блоке. ===== */
  if (fine) {
    const cur = $('.cur');
    const label = $('span', cur);
    root.classList.add('has-cur');
    let x = -100, y = -100, tx = -100, ty = -100;
    let followRaf = 0;
    addEventListener('pointermove', (e) => {
      // палец или стилус на гибридном ноутбуке: свой курсор прячем, мышь вернёт его следующим движением
      if (e.pointerType && e.pointerType !== 'mouse') { cur.classList.add('is-off'); root.classList.remove('has-cur'); return; }
      tx = e.clientX; ty = e.clientY;
      if (!followRaf) followRaf = requestAnimationFrame(follow);
      // у самой границы окна (≈4px, «за миллиметр до края») свой курсор исчезает, возвращается обычная стрелка
      const edge = e.clientX < 4 || e.clientY < 4 || e.clientX > innerWidth - 4 || e.clientY > innerHeight - 4;
      root.classList.toggle('has-cur', !edge);
      if (edge) { cur.classList.add('is-off'); return; }
      const t = e.target instanceof Element ? e.target : null;
      if (!t) return;
      const tagged = t.closest('[data-cursor]');
      const link = t.closest('a, button, [role="tab"]');
      cur.classList.toggle('is-label', !!tagged);
      cur.classList.toggle('is-link', !tagged && !!link);
      cur.classList.remove('is-off');
      let text = tagged ? tagged.dataset.cursor : '';
      if (tagged && tagged.dataset.cursorLeft) {      // у фото две подписи: левая и правая половина
        const r = tagged.getBoundingClientRect();
        text = e.clientX < r.left + r.width / 2 ? tagged.dataset.cursorLeft : tagged.dataset.cursorRight;
      }
      label.textContent = text;
    }, { passive: true });
    // мышь вышла из окна (на вкладки, в другое окно, за экран) — наш курсор гаснет, возвращается обычная стрелка
    const away = () => { cur.classList.add('is-off'); root.classList.remove('has-cur'); };
    document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) away(); });
    document.documentElement.addEventListener('mouseleave', away);
    addEventListener('blur', away);
    document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });
    // курсор догоняет мышь; когда догнал — цикл засыпает до следующего движения
    function follow() {
      x += (tx - x) * (reduce ? 1 : 0.32); y += (ty - y) * (reduce ? 1 : 0.32);
      const settled = Math.abs(tx - x) < 0.1 && Math.abs(ty - y) < 0.1;
      if (settled) { x = tx; y = ty; }
      cur.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
      followRaf = settled ? 0 : requestAnimationFrame(follow);
    }
    follow();
  }

  /* ===== Кнопки ведут в Telegram-бот: у каждой своя метка (start=site_<место> и utm_content=<место>).
     Если посетитель пришёл по рекламе с UTM-метками, источник и кампания дописываются в start:
     бот увидит, с какой кнопки и из какой рекламы пришёл гость. Telegram пропускает в бота только start (до 64 знаков). ===== */
  (() => {
    let q;
    try { q = new URLSearchParams(location.search); } catch (e) { return; }
    const clean = (v) => (v || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
    const src = clean(q.get('utm_source'));
    const camp = clean(q.get('utm_campaign'));
    if (!src && !camp) return;
    $$('a[data-bot]').forEach((a) => {
      try {
        const u = new URL(a.href);
        u.searchParams.set('start', ('site_' + a.dataset.bot + '__' + [src, camp].filter(Boolean).join('__')).slice(0, 64));
        a.href = u.toString();
      } catch (e) { /* оставляем ссылку как есть */ }
    });
  })();
})();

// Серое зерно старого лендинга (блок «Кто мы»): перенесено как есть из корневого index.html
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;
  // ===== «Кто мы»: неравномерное зерно, как во второй версии лендинга (холст «LIA — лендинг») =====
  // Серые крупинки с синими вкраплениями. Плотность — мягкий градиент к правому верхнему углу × «облака» шума.
  // Под курсором зерно расступается с лёгким завихрением и подсвечивается.
  (() => {
    const canvas = document.querySelector('canvas[data-dust]');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const host = canvas.parentElement;
    const PAL = { dust: '#A7A7A2', dot: '#86A2FF' }; // серое зерно и синие крупинки (примерно каждая четвёртая)
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const sw = { W: 0, H: 0, dpr: 1, G: null, grid: null, moving: new Set(), near: new Set(), ptr: { x: -1e4, y: -1e4, on: false, down: false }, raf: 0, visible: false, born: 0, shown: false };
    const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

    const toLocal = (e) => { const r = canvas.getBoundingClientRect(); sw.ptr.x = e.clientX - r.left; sw.ptr.y = e.clientY - r.top; };
    host.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' && !sw.ptr.down) return; toLocal(e); sw.ptr.on = true; start(); }, { passive: true });
    host.addEventListener('pointerdown', (e) => { sw.ptr.down = true; toLocal(e); sw.ptr.on = true; start(); }, { passive: true });
    host.addEventListener('pointerleave', () => { sw.ptr.on = false; start(); }, { passive: true });
    const up = (e) => { if (e.pointerType !== 'mouse') { sw.ptr.down = false; sw.ptr.on = false; start(); } };
    window.addEventListener('pointerup', up, { passive: true });
    window.addEventListener('pointercancel', up, { passive: true });

    function layout() {
      const W = host.clientWidth, H = host.clientHeight;
      if (!W || !H) return;
      sw.W = W; sw.H = H;
      sw.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * sw.dpr);
      canvas.height = Math.round(H * sw.dpr);
      ctx.setTransform(sw.dpr, 0, 0, sw.dpr, 0, 0);
      const rnd = rng(Math.imul(W, 73856093) ^ Math.imul(H, 19349663) ^ 0x51ed27);
      const GS = 64;
      const lat = new Float32Array(GS * GS);
      for (let i = 0; i < lat.length; i++) lat[i] = rnd();
      const vn = (x, y) => {
        const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
        const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
        const ix = ((xi % GS) + GS) % GS, iy = ((yi % GS) + GS) % GS, ix1 = (ix + 1) % GS, iy1 = (iy + 1) % GS;
        const a = lat[iy * GS + ix], b = lat[iy * GS + ix1], c = lat[iy1 * GS + ix], d = lat[iy1 * GS + ix1];
        return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
      };
      const fbm = (x, y) => 0.6 * vn(x / 210, y / 210) + 0.28 * vn(x / 84 + 17.3, y / 84 + 5.1) + 0.12 * vn(x / 30 + 3.7, y / 30 + 11.9);
      const wide = W >= 900;
      const sm = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
      const dens = (x, y) => {
        const nx = x / W, ny = y / H;
        const g = wide ? sm(0.3, 1.02, nx * 0.82 + (1 - ny) * 0.18) : sm(0.02, 1.0, (1 - ny) * 0.85 + nx * 0.15);
        const n = fbm(x, y);
        const mod = 0.08 + 2.1 * Math.pow(Math.max(0, n - 0.3) / 0.42, 1.5);
        return Math.min(1, Math.pow(g, 1.25) * mod);
      };
      const target = Math.round(Math.min(coarse ? 7000 : 20000, W * H * 0.019));
      const G = [];
      let tries = 0;
      while (G.length < target && tries++ < target * 40) {
        const x = rnd() * W, y = rnd() * H;
        const p = dens(x, y);
        if (rnd() < p) {
          const big = rnd() < 0.05;
          G.push({ x, y, ox: 0, oy: 0, b: 0, s: big ? 1.4 + rnd() * 0.5 : 0.6 + rnd() * 0.8, a: 0.18 + rnd() * 0.55 * (0.4 + 0.6 * p), c: rnd() < 0.24 ? 1 : 0, d: rnd() });
        }
      }
      sw.G = G;
      const CS = 40, cols = Math.ceil(W / CS) + 1, rows = Math.ceil(H / CS) + 1;
      const cells = [];
      for (let i = 0; i < cols * rows; i++) cells.push([]);
      for (let i = 0; i < G.length; i++) cells[((G[i].y / CS) | 0) * cols + ((G[i].x / CS) | 0)].push(i);
      sw.grid = { CS, cols, rows, cells };
      sw.moving.clear();
      draw(performance.now());
    }

    function step(now) {
      const G = sw.G;
      if (!G) return false;
      const busy = !!sw.born && now - sw.born < 1900;
      const R = coarse ? 120 : 165, R2 = R * R;
      const near = sw.near;
      near.clear();
      if (sw.ptr.on) {
        const gr = sw.grid, px = sw.ptr.x, py = sw.ptr.y;
        const c0 = Math.max(0, ((px - R) / gr.CS) | 0), c1 = Math.min(gr.cols - 1, ((px + R) / gr.CS) | 0);
        const r0 = Math.max(0, ((py - R) / gr.CS) | 0), r1 = Math.min(gr.rows - 1, ((py + R) / gr.CS) | 0);
        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            const cell = gr.cells[r * gr.cols + c];
            for (let k = 0; k < cell.length; k++) {
              const g = G[cell[k]], dx = g.x - px, dy = g.y - py;
              if (dx * dx + dy * dy < R2) { near.add(cell[k]); sw.moving.add(cell[k]); }
            }
          }
        }
      }
      let maxd = 0;
      for (const i of sw.moving) {
        const g = G[i];
        let tx = 0, ty = 0, tb = 0;
        if (near.has(i)) {
          const dx = g.x - sw.ptr.x, dy = g.y - sw.ptr.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
          const f = 1 - d / R, f2 = f * f, push = f2 * 15, swirl = f2 * 7;
          tx = (dx / d) * push - (dy / d) * swirl;
          ty = (dy / d) * push + (dx / d) * swirl;
          tb = f2;
        }
        const ex = tx - g.ox, ey = ty - g.oy, eb = tb - g.b;
        g.ox += ex * 0.13; g.oy += ey * 0.13; g.b += eb * 0.12;
        const m = Math.abs(ex) + Math.abs(ey) + Math.abs(eb) * 20;
        if (m > maxd) maxd = m;
        if (!near.has(i) && Math.abs(g.ox) < 0.04 && Math.abs(g.oy) < 0.04 && g.b < 0.01) { g.ox = 0; g.oy = 0; g.b = 0; sw.moving.delete(i); }
      }
      return busy || maxd > 0.05;
    }

    function draw(now) {
      const G = sw.G;
      if (!G) return;
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, sw.W, sw.H);
      if (!sw.shown) return; // до первого появления блока на экране зерно не рисуем, чтобы оно проявилось при прокрутке
      const age = sw.born ? now - sw.born : 1e9;
      const fading = age < 1900;
      const tones = [PAL.dust, PAL.dot];
      for (let k = 0; k < 2; k++) {
        ctx.fillStyle = tones[k];
        for (let i = 0; i < G.length; i++) {
          const g = G[i];
          if (g.c !== k) continue;
          let m = 1;
          if (fading) { m = (age - g.d * 1300) / 550; if (m <= 0) continue; if (m > 1) m = 1; }
          const a = Math.min(1, g.a + g.b * 0.75) * m;
          if (a < 0.02) continue;
          ctx.globalAlpha = a;
          const z = g.s * (1 + g.b * 0.6);
          ctx.fillRect(g.x + g.ox - z / 2, g.y + g.oy - z / 2, z, z);
        }
      }
      ctx.globalAlpha = 1;
    }

    const frame = (now) => {
      sw.raf = 0;
      if (coarse && !sw.ptr.down) { sw.ptr.x = sw.W * (0.5 + 0.38 * Math.sin(now / 4200)); sw.ptr.y = sw.H * (0.45 + 0.3 * Math.sin(now / 3100 + 1.7)); sw.ptr.on = true; }
      const busy = step(now) || coarse;
      draw(now);
      if (busy && sw.visible && !document.hidden) sw.raf = requestAnimationFrame(frame);
    };
    function start() {
      if (!sw.G) return;
      if (reduce) { draw(performance.now()); return; }
      if (!sw.raf && sw.visible && !document.hidden) sw.raf = requestAnimationFrame(frame);
    }
    const reveal = () => {
      if (sw.shown) return;
      sw.shown = true;
      sw.born = reduce ? 0 : performance.now();
      start();
    };
    if (hasIO) {
      new IntersectionObserver((es) => { sw.visible = es[0].isIntersecting; if (sw.visible) { reveal(); start(); } }, { threshold: 0.05 }).observe(host);
    } else {
      sw.visible = true;
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    if (typeof ResizeObserver !== 'undefined') {
      let pend = 0;
      new ResizeObserver(() => {
        if (pend) cancelAnimationFrame(pend);
        pend = requestAnimationFrame(() => { pend = 0; if (host.clientWidth !== sw.W || host.clientHeight !== sw.H) { layout(); start(); } });
      }).observe(host);
    }
    layout();
    if (!hasIO) reveal();
  })();
})();
