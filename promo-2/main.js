/* =====================================================================
   LIA · промо v2 · движение страницы: GSAP + ScrollTrigger, плавная прокрутка Lenis.
   Тексты лежат в template.html / приходят из лендинга (build.py). Здесь только анимации.
   ===================================================================== */
import { S, CALM, initScene, setVelocity } from './scene.js';

const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EXPO = 'expo.out';
const pad = (n) => String(n).padStart(2, '0');

/* ---------- состояния 3D-сцены по секциям ---------- */
const BASE = { x: 0, y: 0, s: 1, tone: 0, glow: 0, amp: 0.03, orbit: 1, sat: 1, star: 0, ring: 0.5, sat_s: 1, sat_a: 1, spin: 0 };
const SCENES = {
  hero:    { x: 0.1, y: 0.2, s: 1.05, glow: 1 },
  ex:      { x: 0.52, y: 0, s: 1.5, glow: 0.9, orbit: 1.2 },
  exrun:   { x: 0.9, y: -0.84, s: 0.26, glow: 0.2, sat_a: 0, ring: 0 },
  why:     { x: 0.5, y: 0, s: 1.5, tone: 1, orbit: 1.25, ring: 0.7 },
  why1:    { x: 0.04, y: 0.2, s: 0.8, tone: 1, orbit: 0.75, ring: 0 },
  why2:    { x: -0.78, y: -1.18, s: 1.25, tone: 1, orbit: 1, ring: 0.6 },
  pain:    { x: 0.55, y: 0, s: 1.25, tone: 1, amp: 0.2, orbit: 1.7, ring: 0.2 },
  pains:   { x: 0.9, y: -0.1, s: 0.95, tone: 1, amp: 0.26, orbit: 1.5, ring: 0 },
  calm:    { x: 0.92, y: -0.58, s: 0.9, tone: 1, amp: 0.03, orbit: 0.9, ring: 0.6 },
  ben:     { x: 0.52, y: 0, s: 1.3, tone: 1, ring: 0.7 },
  corner:  { x: 1.0, y: -1.0, s: 0.95, tone: 1, orbit: 0.9, ring: 0.5 },
  see:     { x: 0.5, y: -0.04, s: 1.3, tone: 1, ring: 0.7 },
  xpl:     { x: -0.62, y: 0.16, s: 1.1, tone: 1, ring: 0.7 },
  whob:    { x: 1.0, y: -0.95, s: 1.0, sat: 0, ring: 0.4 },
  peak:    { x: 0.2, y: 0, s: 2.2, glow: 1.15, orbit: 1.4, sat_a: 0.9, ring: 0.3 },
  xp:      { x: 0.5, y: 0, s: 1.45, tone: 1, ring: 0.7 },
  off:     { x: 0.9, y: 0.9, s: 0.001, tone: 1, sat_a: 0, ring: 0 },
  who:     { x: 0.56, y: 0, s: 1.35, sat: 0, glow: 0, ring: 0.4 },
  flowttl: { x: 0.55, y: 0, s: 1.35, tone: 1, ring: 0.7 },
  flow:    { x: 0, y: 0, s: 0.69, sat_a: 0, ring: 0, amp: 0.035 },
  steps:   { x: -1.08, y: -1.05, s: 1.7, glow: 0.45, sat_a: 0, ring: 0.25 },
  learn:   { x: 0.5, y: 0, s: 1.4, tone: 1, ring: 0.7 },
  learn1:  { x: 0.384, y: 0, s: 0.41, tone: 1, sat_a: 0, ring: 0 },
  learn2:  { x: -0.2, y: 0.05, s: 0.9, tone: 1, sat_a: 0, ring: 0.5 },
  cta:     { x: 0.66, y: 0.46, s: 0.9, glow: 0.85, star: 1, orbit: 1.1, ring: 0.4 },
  faq:     { x: -0.66, y: -0.42, s: 0.9, tone: 1, ring: 0.7 },
  foot:    { x: 0, y: 1.95, s: 3.3, glow: 1.1, sat_a: 0, ring: 0 },
};
if (CALM) {
  // на экранах с текстом сферы нет совсем; свет на тёмных секциях слабее и в стороне от текста
  ['why1', 'why2', 'pains', 'calm', 'corner', 'xpl', 'whob', 'learn2', 'faq'].forEach((k) => { SCENES[k].s = 0.001; });
  Object.assign(SCENES.hero, { x: 0.5, y: 0.45, glow: 0.85 });
  Object.assign(SCENES.ex, { x: 0.6, y: 0.1, glow: 0.8 });
  Object.assign(SCENES.peak, { x: 0.55, y: 0, glow: 0.9 });
  Object.assign(SCENES.steps, { x: -0.2, y: -0.9, glow: 0.5 });
  Object.assign(SCENES.cta, { x: 0.7, y: 0.6, glow: 0.85 });
  Object.assign(SCENES.foot, { x: 0, y: 0.9, s: 1, glow: 0.9 });
  Object.assign(SCENES.flow, { tone: 1 });
}
let sceneNow = '';
function toScene(name, dur = 1.5) {
  if (!SCENES[name] || name === sceneNow) return;
  sceneNow = name;
  gsap.to(S, { ...BASE, ...SCENES[name], duration: reduce ? 0 : dur, ease: 'power3.inOut', overwrite: true });
}

/* ---------- плавная прокрутка ---------- */
const lenis = reduce ? null : new window.Lenis({ duration: 1.15, smoothWheel: true });
window.__lenis = lenis; window.__S = S;
if (lenis) {
  lenis.on('scroll', (e) => { ScrollTrigger.update(); setVelocity(e.velocity * 60); });
  gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const el = $(a.getAttribute('href')); if (!el) return; e.preventDefault();
  lenis ? lenis.scrollTo(el, { duration: 1.6 }) : el.scrollIntoView();
}));

/* ---------- разбивка текста ---------- */
function splitWords(el, cls) {              // каждое слово — в свою обёртку; вложенные теги сохраняются
  const out = [];
  const walk = (node) => Array.from(node.childNodes).forEach((n) => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/( +|\n+)/).forEach((part) => {
        if (!part.trim()) { if (part) frag.append(' '); return; }
        const w = document.createElement('span'); w.className = cls;
        if (cls === 'w') { const i = document.createElement('i'); i.textContent = part; w.append(i); out.push(i); } else { w.textContent = part; out.push(w); }
        frag.append(w);
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
  });
  walk(el); return out;
}
function splitChars(el) {
  const txt = el.textContent; el.textContent = ''; el.setAttribute('aria-label', txt);
  return [...txt].map((ch) => { const s = document.createElement('span'); s.className = 'c'; s.textContent = ch === ' ' ? '\u00A0' : ch; s.setAttribute('aria-hidden', 'true'); el.append(s); return s; });
}

/* ---------- фон: планки ---------- */
const THEME = { night: '#05070F', white: '#FFFFFF', gray: '#EEEEEE', graphite: '#363636' };
const slats = $('#slats'); const N = 12; const fills = [];
for (let i = 0; i < N; i++) { const c = document.createElement('i'); const b = document.createElement('b'); c.append(b); slats.append(c); fills.push(b); }
const secs = $$('.s'); let slatIdx = -1;
function paintSlats() {
  const H = innerHeight; let idx = 0, top = 0;
  for (let i = secs.length - 1; i >= 0; i--) { const t = secs[i].getBoundingClientRect().top; if (t < H) { idx = i; top = t; break; } }
  if (idx !== slatIdx) {
    slatIdx = idx;
    const base = THEME[secs[Math.max(idx - 1, 0)].dataset.theme], fill = THEME[secs[idx].dataset.theme];
    slats.style.background = base; fills.forEach((b) => { b.style.background = fill; });
  }
  const k = Math.max(top, 0) / H;
  fills.forEach((b, i) => {
    const off = 0.5 + 0.5 * Math.sin(i * 2.4 + idx * 1.3);
    b.style.transform = `translate3d(0,${Math.max(0, top - off * 0.34 * H * k * 2.2 * (1 - k) - (idx ? 0 : H))}px,0)`;
  });
  // цвет шапки и указателей — по секции под верхним краем
  let ui = secs[0];
  for (const s of secs) { if (s.getBoundingClientRect().top <= 60) ui = s; else break; }
  document.body.classList.toggle('at-foot', secs[secs.length - 1].getBoundingClientRect().top < H * 0.75);
  document.body.dataset.ui = (ui.dataset.theme === 'white' || ui.dataset.theme === 'gray') ? 'dark' : 'light';
}
gsap.ticker.add(paintSlats);

/* ---------- переписки: сообщения появляются по одному ---------- */
function prepChat(chat) { const items = Array.from(chat.children); gsap.set(items, { autoAlpha: 0, y: 14, scale: 0.96, transformOrigin: '50% 100%' }); return items; }
function playChat(chat, delay = 0) {
  const items = Array.from(chat.children);
  gsap.to(items, { autoAlpha: 1, y: 0, scale: 1, duration: 0.7, ease: 'back.out(1.6)', stagger: 0.22, delay, overwrite: true });
}

function build() {
  /* заголовки: слова выезжают из-под маски */
  $$('[data-split]').forEach((el) => {
    const ws = splitWords(el, 'w'); gsap.set(ws, { yPercent: 112 });
    if (el.closest('.s-hero')) { el._ws = ws; return; }
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(ws, { yPercent: 0, duration: 1.1, ease: EXPO, stagger: 0.035 }) });
  });
  $$('[data-fade]').forEach((el) => {
    gsap.set(el, { autoAlpha: 0, y: 26 });
    if (el.closest('.s-hero')) return;
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(el, { autoAlpha: 1, y: 0, duration: 1, ease: EXPO }) });
  });
  $$('.ttl').forEach((el) => {
    gsap.fromTo(el, { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 80%', end: 'top 10%', scrub: true } });
    // заголовок уходит вверх и гаснет раньше, чем появится крупный текст следующего экрана: на экране не больше четырёх стилей текста
    gsap.to(el.querySelectorAll('.h, .idx'), { yPercent: -40, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'center 44%', end: 'center 21%', scrub: true } });
  });
  $$('[data-count]').forEach((el) => {
    const to = +el.dataset.count, o = { v: 0 }; el.textContent = '0';
    ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => gsap.to(o, { v: to, duration: 2.2, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } }) });
  });
  $$('[data-scrub]').forEach((el) => {
    const ws = splitWords(el, 'w2');
    gsap.fromTo(ws, { '--o': 0 }, { '--o': 1, ease: 'none', stagger: 0.5, scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: true } });
  });

  /* сцена и подписи секций */
  const main = $$('main > .s'); const ticks = $('#ticks');
  main.forEach((s, i) => {
    const tk = document.createElement('i'); ticks.append(tk);
    ScrollTrigger.create({ trigger: s, start: 'top 50%', end: 'bottom 50%', onToggle: (st) => {
      tk.classList.toggle('on', st.isActive);
      if (st.isActive) { $('#hudI').textContent = pad(i + 1); $('#hudT').textContent = s.dataset.name; }
    } });
  });

  /* 01 · первый экран уезжает медленнее страницы и гаснет */
  gsap.to('.s-hero h1', { yPercent: -60, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.s-hero', start: 'top top', end: '38% top', scrub: true } });
  gsap.to('.hero-row, .hero-chat, .hero-k', { y: -120, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.s-hero', start: '8% top', end: '55% top', scrub: true } });

  /* 02 · лента вбок */
  const track = $('.hs-track'), hs = $('.hs');
  $$('.hs .chat').forEach(prepChat);
  const dist = () => track.scrollWidth - innerWidth;
  const hsTween = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: hs, pin: true, refreshPriority: 4, start: 'top top', end: () => '+=' + dist(), scrub: 0.6, invalidateOnRefresh: true,
    onUpdate: (st) => { gsap.set('#hsBar', { scaleX: st.progress }); } } });
  $$('.hs-demo, .card3d').forEach((card, i) => {
    ScrollTrigger.create({ trigger: card, containerAnimation: hsTween, start: 'left 78%', once: true, onEnter: () => playChat(card.querySelector('.chat'), 0.1) });
    if (i) gsap.fromTo(card, { rotateY: 22, z: -120, transformPerspective: 1400, transformOrigin: '0% 50%' }, { rotateY: 0, z: 0, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: hsTween, start: 'left 100%', end: 'left 55%', scrub: true } });
  });

  /* 03 · вопросы-пилюли разлетаются на разной скорости */
  $$('.qs li').forEach((li, i) => {
    gsap.fromTo(li, { y: 60 + (i % 4) * 46, rotate: (i % 2 ? 1 : -1) * (3 + (i % 3) * 2) }, { y: 0, rotate: 0, ease: 'none', scrollTrigger: { trigger: '.qs', start: 'top 100%', end: 'top 55%', scrub: 0.8 } });
  });
  $$('.why-chat .chat, .prof .chat, .hero-chat .chat').forEach((c) => {
    prepChat(c);
    if (!c.closest('.s-hero')) ScrollTrigger.create({ trigger: c, start: 'top 75%', once: true, onEnter: () => playChat(c) });
  });

  /* 04 · боли: строка под центром экрана загорается */
  gsap.fromTo('.chain li', { '--p': 0 }, { '--p': 1, ease: 'none', stagger: 0.4, scrollTrigger: { trigger: '.chain', start: 'top 85%', end: 'top 40%', scrub: true } });
  $$('.pain').forEach((p) => ScrollTrigger.create({ trigger: p, start: 'top 62%', end: 'bottom 38%', toggleClass: 'on' }));

  /* 05 · кабинет */
  $$('[data-board]').forEach((b) => ScrollTrigger.create({ trigger: b, start: 'top 70%', once: true, onEnter: () => b.style.setProperty('--g', 1) }));
  $$('.ben-col li').forEach((li) => { gsap.from(li, { autoAlpha: 0, x: -30, duration: 1, ease: EXPO, scrollTrigger: { trigger: li, start: 'top 88%', once: true } }); });

  /* 06 · кульминация */
  const pw = splitWords($('#peakT'), 'w2');
  gsap.set(['#kruto', '#replyWho', '#reply'], { autoAlpha: 0 });
  gsap.timeline({ scrollTrigger: { trigger: '.peak-pin', pin: true, refreshPriority: 3, start: 'top top', end: '+=260%', scrub: 0.5 } })
    .fromTo(pw, { '--o': 0 }, { '--o': 1, ease: 'none', stagger: 0.5, duration: 1 })
    .to('#peakT', { scale: 0.5, xPercent: -22, yPercent: -62, autoAlpha: 0.22, duration: 2.2, ease: 'power2.inOut' }, '+=0.6')
    .fromTo('#kruto', { autoAlpha: 0, scale: 0.2, rotate: -10, transformOrigin: '100% 100%' }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 1.2, ease: 'back.out(2)' }, '-=0.8')
    .to('#replyWho', { autoAlpha: 1, duration: 0.4 }, '+=0.5')
    .fromTo('#reply', { autoAlpha: 0, y: 60, scale: 0.9, transformOrigin: '0% 100%' }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.4, ease: 'back.out(1.4)' }, '<')
    .to({}, { duration: 1 });

  /* 07 · карточки-подсказки: наклон за курсором */
  gsap.from('.tip', { y: 120, rotateX: -28, autoAlpha: 0, duration: 1.3, ease: EXPO, stagger: 0.12, scrollTrigger: { trigger: '.tips-grid', start: 'top 82%', once: true } });
  $$('.tip, [data-tilt]').forEach((el) => {
    const rx = gsap.quickTo(el, 'rotateX', { duration: 0.6, ease: 'power3' }), ry = gsap.quickTo(el, 'rotateY', { duration: 0.6, ease: 'power3' });
    gsap.set(el, { transformPerspective: 1200 });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; el.style.setProperty('--x', x * 100 + '%'); el.style.setProperty('--y', y * 100 + '%'); ry((x - 0.5) * 9); rx((0.5 - y) * 9); });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });

  /* 08 · две половины */
  gsap.from('.fit-col > :not(.idx)', { y: 60, autoAlpha: 0, duration: 1.2, ease: EXPO, stagger: 0.08, scrollTrigger: { trigger: '.fit', start: 'top 60%', once: true } });

  /* 09 · фото собирается из планок */
  const duo = $('#duo');
  for (let i = 0; i < N; i++) { const s = document.createElement('i'); s.style.setProperty('--i', i); duo.append(s); }
  gsap.fromTo(duo.children, { clipPath: (i) => (i % 2 ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)'), yPercent: (i) => (i % 2 ? 14 : -14) },
    { clipPath: 'inset(0% 0 0% 0)', yPercent: 0, ease: 'none', stagger: 0.06, scrollTrigger: { trigger: duo, start: 'top 88%', end: 'top 22%', scrub: 0.6 } });
  gsap.from('.letter > *, .m-letter > *', { y: 40, autoAlpha: 0, duration: 1.1, ease: EXPO, stagger: 0.1, scrollTrigger: { trigger: '.letter', start: 'top 78%', once: true } });

  /* 10 · схема собирается по шагам */
  $$('.flow-svg path').forEach((p) => { p.setAttribute('pathLength', 1); gsap.set(p, { strokeDasharray: 1, strokeDashoffset: 1 }); });
  gsap.set('.fl .chip, .fl > .mono, #coreCap, #flowRule', { autoAlpha: 0 });
  gsap.set('.flow-svg .ring', { scale: 0.6, autoAlpha: 0, transformOrigin: '756px 472px' });
  const draw = { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut', stagger: 0.12 };
  gsap.timeline({ scrollTrigger: { trigger: '.flow-pin', pin: true, refreshPriority: 2, start: 'top top', end: '+=240%', scrub: 0.5 } })
    .to('.flow-svg .ring', { scale: 1, autoAlpha: 1, duration: 1, stagger: 0.2, ease: 'power2.out' })
    .to('.fl-in > .mono', { autoAlpha: 1, duration: 0.3 }, '<')
    .fromTo('.fl-in .chip', { autoAlpha: 0, x: -60 }, { autoAlpha: 1, x: 0, duration: 0.8, stagger: 0.12, ease: 'back.out(1.5)' }, '<')
    .to('.fi path', draw, '-=0.5')
    .to('.fl-know > .mono', { autoAlpha: 1, duration: 0.3 })
    .fromTo('.fl-know .chip', { autoAlpha: 0, y: -50 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.12, ease: 'back.out(1.5)' }, '<')
    .to('.fk path', draw, '-=0.4')
    .to(S, { s: 0.78, amp: 0.09, duration: 0.5, ease: 'power2.out' })
    .to(S, { s: 0.69, amp: 0.035, duration: 0.7, ease: 'power2.inOut' })
    .to('#coreCap', { autoAlpha: 1, duration: 0.4 }, '<')
    .to('.fo path', draw)
    .to('.fl-out > .mono', { autoAlpha: 1, duration: 0.3 }, '<')
    .fromTo('.fl-out .chip', { autoAlpha: 0, x: 60 }, { autoAlpha: 1, x: 0, duration: 0.8, stagger: 0.12, ease: 'back.out(1.5)' }, '-=0.6')
    .fromTo('#flowRule', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.8 })
    .to({}, { duration: 0.8 });

  /* 11 · пять шагов */
  const navs = $$('.st-nav a'), items = $$('.st-item'); let stNow = -1;
  items.forEach((it) => prepChat(it.querySelector('.chat')));
  function setStep(i) {
    if (i === stNow) return; const dir = i > stNow ? 1 : -1; stNow = i;
    navs.forEach((a, k) => a.classList.toggle('on', k === i));
    items.forEach((it, k) => it.classList.toggle('on', k === i));
    $('#stI').textContent = pad(i + 1);
    const it = items[i];
    gsap.fromTo(it.querySelectorAll('.step-txt > *, .dash li'), { autoAlpha: 0, y: 30 * dir }, { autoAlpha: 1, y: 0, duration: 0.9, ease: EXPO, stagger: 0.05, overwrite: true });
    gsap.fromTo(it.querySelector('.st-chat'), { clipPath: dir > 0 ? 'inset(100% 0 0 0 round 28px)' : 'inset(0 0 100% 0 round 28px)', y: 60 * dir }, { clipPath: 'inset(0% 0 0% 0 round 28px)', y: 0, duration: 1.1, ease: EXPO, overwrite: true });
    prepChat(it.querySelector('.chat')); playChat(it.querySelector('.chat'), 0.35);
  }
  const stST = ScrollTrigger.create({ trigger: '.st-pin', pin: true, refreshPriority: 1, start: 'top top', end: '+=400%', onUpdate: (st) => setStep(Math.min(4, Math.floor(st.progress * 5))), onEnter: () => setStep(0) });
  navs.forEach((a, k) => a.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); const y = stST.start + (stST.end - stST.start) * ((k + 0.3) / 5); lenis ? lenis.scrollTo(y) : scrollTo(0, y); }, true));

  /* 12 · цикл обучения */
  const cyc = $$('.cycle li');
  ScrollTrigger.create({ trigger: '[data-orbit]', start: 'top 70%', end: 'bottom 30%', scrub: 0.4, onUpdate: (st) => {
    $('[data-orbit]').style.setProperty('--p', st.progress); const k = Math.min(3, Math.floor(st.progress * 4.2)); cyc.forEach((li, i) => li.classList.toggle('on', i <= k));
  } });

  /* 13 · заявка */
  const cc = splitChars($('.s-cta h2')); gsap.set(cc, { yPercent: 120, rotate: 8 });
  ScrollTrigger.create({ trigger: '.s-cta h2', start: 'top 85%', once: true, onEnter: () => gsap.to(cc, { yPercent: 0, rotate: 0, duration: 1.2, ease: EXPO, stagger: 0.035 }) });
  gsap.fromTo('.cta-steps li', { '--p': 0 }, { '--p': 1, duration: 1.4, ease: 'power3.inOut', stagger: 0.2, scrollTrigger: { trigger: '.cta-steps', start: 'top 82%', once: true } });
  gsap.from('.cta-steps li > *', { autoAlpha: 0, y: 30, duration: 1, ease: EXPO, stagger: 0.05, scrollTrigger: { trigger: '.cta-steps', start: 'top 82%', once: true } });

  /* 14 · вопросы */
  $$('.faq').forEach((f) => {
    const q = f.querySelector('.faq-q');
    q.addEventListener('click', () => { const open = !f.classList.contains('is-open'); $$('.faq.is-open').forEach((o) => { o.classList.remove('is-open'); o.querySelector('.faq-q').setAttribute('aria-expanded', 'false'); }); f.classList.toggle('is-open', open); q.setAttribute('aria-expanded', open); setTimeout(() => ScrollTrigger.refresh(), 650); });
    q.addEventListener('pointermove', (e) => { const r = q.getBoundingClientRect(); q.style.setProperty('--x', ((e.clientX - r.left) / r.width) * 100 + '%'); });
  });
  gsap.from('.faq', { autoAlpha: 0, y: 30, duration: 0.9, ease: EXPO, stagger: 0.04, scrollTrigger: { trigger: '.faq-list', start: 'top 85%', once: true } });

  /* подвал: логотип поднимается */
  gsap.from('.ft-logo', { yPercent: 40, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.ft', start: 'top 70%', end: 'bottom bottom', scrub: 0.6 } });

  /* сцена по секциям. Создаётся последней: закреплённые блоки уже обёрнуты, берём обёртку — она длиной во всю прокрутку блока */
  const scTriggers = $$('[data-scene]').map((el) => {
    const tr = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
    const st = ScrollTrigger.create({ trigger: tr, start: 'top 58%', end: 'bottom 58%', onToggle: pickScene }); st._scene = el.dataset.scene; return st;
  });
  function pickScene() { const act = scTriggers.filter((t) => t.isActive).pop(); if (act) toScene(act._scene); }

  /* магнитные кнопки и курсор */
  $$('.magnet').forEach((b) => {
    const x = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.35); y((e.clientY - r.top - r.height / 2) * 0.45); });
    b.addEventListener('pointerleave', () => { x(0); y(0); });
  });
  const cur = $('#cur'); const cx = gsap.quickTo(cur, 'x', { duration: 0.25, ease: 'power3' }), cy = gsap.quickTo(cur, 'y', { duration: 0.25, ease: 'power3' });
  addEventListener('pointermove', (e) => { cur.classList.add('on'); cx(e.clientX); cy(e.clientY); cur.classList.toggle('big', !!e.target.closest('a,button,.tip,.card3d,.fit-col')); });
  document.addEventListener('pointerleave', () => cur.classList.remove('on'));
}

/* ---------- загрузка и вступление ---------- */
const bars = $('.pre-bars'); for (let i = 0; i < N; i++) bars.append(document.createElement('i'));
const h1c = splitChars($('.s-hero h1')); gsap.set(h1c, { yPercent: 120, rotate: 6 });
gsap.set('.hero-chat', { '--fx': 0 }); gsap.set('.hero-k', { autoAlpha: 0 }); gsap.set('.hdr > *, .hud, .ticks', { autoAlpha: 0, y: -20 });
gsap.set(S, { ...BASE, ...SCENES.hero, s: 0, glow: 0 }); sceneNow = 'hero';
let loaded = false, counted = false; const cnt = { v: 0 };
const go = () => {
  if (!loaded || !counted) return;
  build(); ScrollTrigger.sort(); ScrollTrigger.refresh();
  const tl = gsap.timeline({ onComplete: () => { document.body.classList.remove('is-loading'); lenis && lenis.start(); $('#pre').remove(); } });
  tl.to('.pre-logo, .pre-n', { autoAlpha: 0, duration: 0.4 })
    .to('.pre-bars i', { yPercent: -101, duration: 1.1, ease: 'expo.inOut', stagger: { each: 0.045, from: 'center' } }, '<0.1')
    .to(S, { s: SCENES.hero.s, glow: 1, duration: 2.2, ease: 'expo.out' }, '<0.35')
    .to(h1c, { yPercent: 0, rotate: 0, duration: 1.3, ease: EXPO, stagger: 0.03 }, '<0.15')
    .to('.hdr > *, .hud, .ticks', { autoAlpha: 1, y: 0, duration: 1, ease: EXPO, stagger: 0.06 }, '<0.3')
    .to($('.hero-2')._ws, { yPercent: 0, duration: 1.1, ease: EXPO, stagger: 0.04 }, '<0.1')
    .to('.s-hero [data-fade], .hero-k', { autoAlpha: 1, y: 0, duration: 1, ease: EXPO, stagger: 0.1 }, '<0.2')
    .to('.hero-chat', { '--fx': 1, duration: 1.4, ease: 'expo.inOut' }, '<')
    .add(() => playChat($('.hero-chat .chat')), '<0.7');
};
gsap.to(cnt, { v: 100, duration: reduce ? 0.1 : 1.6, ease: 'power2.inOut', onUpdate: () => { $('#preN').textContent = String(Math.round(cnt.v)).padStart(3, '0'); }, onComplete: () => { counted = true; go(); } });
initScene($('#gl'), () => { document.fonts.ready.then(() => { loaded = true; go(); }); });
