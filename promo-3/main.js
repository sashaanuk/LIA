/* =====================================================================
   LIA · промо v3 · движение страницы: GSAP + ScrollTrigger, плавная прокрутка Lenis.
   Тексты приходят из лендинга (build.py). Здесь только анимации.
   ===================================================================== */
import { initGL } from './gl.js';
const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EXPO = 'expo.out';
const rem = (n) => (innerWidth / 151.2) * n;

const lenis = reduce ? null : new window.Lenis({ duration: 1.15, smoothWheel: true });
window.__lenis = lenis;
let vel = 0;
if (lenis) {
  lenis.on('scroll', (e) => { ScrollTrigger.update(); vel = e.velocity; });
  gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); lenis.stop();
}
const goTo = (target, opt = {}) => (lenis ? lenis.scrollTo(target, { duration: 1.6, ...opt }) : (typeof target === 'number' ? scrollTo(0, target) : target.scrollIntoView()));

function splitWords(el, cls) {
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
const prepChat = (chat) => gsap.set(Array.from(chat.children), { autoAlpha: 0, y: 14, scale: 0.97, transformOrigin: '50% 100%' });
const playChat = (chat, delay = 0) => gsap.to(Array.from(chat.children), { autoAlpha: 1, y: 0, scale: 1, duration: 0.7, ease: 'back.out(1.5)', stagger: 0.2, delay, overwrite: true });

const GL = initGL($('#gl'));

function build() {
  /* общее: строки, появление, линии */
  $$('[data-lines]').forEach((el) => {
    const ws = splitWords(el, 'w'); gsap.set(ws, { yPercent: 115 }); el._ws = ws;
    if (el.closest('.intro')) return;
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(ws, { yPercent: 0, duration: 1.1, ease: EXPO, stagger: 0.03 }) });
  });
  $$('[data-fade]').forEach((el) => {
    gsap.set(el, { autoAlpha: 0, y: 24 });
    if (el.closest('.intro')) return;
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(el, { autoAlpha: 1, y: 0, duration: 1, ease: EXPO }) });
  });
  $$('.rule').forEach((el) => gsap.fromTo(el, { '--p': 0 }, { '--p': 1, duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }));
  $$('[data-reveal]').forEach((el) => gsap.fromTo(el, { clipPath: 'inset(100% 0 0 0 round 28px)', y: 60 }, { clipPath: 'inset(0% 0 0 0 round 28px)', y: 0, duration: 1.4, ease: EXPO, scrollTrigger: { trigger: el, start: 'top 85%', once: true } }));
  $$('[data-count]').forEach((el) => {
    const to = +el.dataset.count, o = { v: 0 }; el.textContent = '0';
    ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => gsap.to(o, { v: to, duration: 2.2, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } }) });
  });
  $$('[data-scrub]').forEach((el) => {
    const ws = splitWords(el, 'w2');
    gsap.fromTo(ws, { '--o': 0 }, { '--o': 1, ease: 'none', stagger: 0.5, scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: true } });
  });

  /* первый экран: окно раскрывается на весь экран, внутри — главная переписка */
  const demo = $('#demo'), demoItems = Array.from(demo.children);
  const dh = splitWords($('#demoH'), 'w');
  gsap.set(dh, { yPercent: 115 }); gsap.set(demoItems, { autoAlpha: 0, y: 24 });
  const edge = () => rem(1.2);
  gsap.timeline({ scrollTrigger: { trigger: '.intro-pin', pin: true, refreshPriority: 3, start: 'top top', end: '+=330%', scrub: 0.6, invalidateOnRefresh: true } })
    .to('.hero-txt, .hero-side', { y: () => -rem(26), autoAlpha: 0, duration: 1, ease: 'power2.in' }, 0)
    .to('#win', { left: edge, right: edge, top: edge, bottom: edge, borderRadius: () => rem(2), duration: 1.5, ease: 'power2.inOut' }, 0)
    .to(GL ? GL.state : {}, { dim: 0.52, duration: 1.2 }, 0.3)
    .to('#winHero', { autoAlpha: 0, y: -40, duration: 0.6 }, 0.5)
    .set('.win-demo', { visibility: 'visible' }, 1.1)
    .to(dh, { yPercent: 0, duration: 0.8, ease: 'power3.out', stagger: 0.04 }, 1.15)
    .to(demoItems, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out', stagger: 0.42 }, 1.6)
    .to({}, { duration: 0.9 });

  /* шесть переписок */
  const navs = $$('#casesNav li'), cases = $$('.case');
  cases.forEach((c, i) => {
    const chat = c.querySelector('.chat'); prepChat(chat);
    gsap.fromTo(c, { clipPath: 'inset(12% 6% 12% 6% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none', scrollTrigger: { trigger: c, start: 'top 100%', end: 'top 45%', scrub: 0.5 } });
    ScrollTrigger.create({ trigger: c, start: 'top 55%', end: 'bottom 55%', onToggle: (st) => { if (st.isActive) navs.forEach((n, k) => n.classList.toggle('on', k === i)); } });
    ScrollTrigger.create({ trigger: c, start: 'top 62%', once: true, onEnter: () => playChat(chat) });
  });
  navs.forEach((n, i) => n.addEventListener('click', () => goTo(cases[i], { offset: -rem(14) })));

  /* бегущая строка вопросов: едет сама, прокрутка её ускоряет */
  const qs = $('.qs');
  if (qs) {
    Array.from(qs.children).forEach((li) => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); qs.append(c); });
    let x = 0; const half = () => qs.scrollWidth / 2;
    gsap.ticker.add((t, dt) => { x -= (0.045 + Math.min(Math.abs(vel), 60) * 0.02) * dt * (vel < 0 ? -1 : 1); const h = half(); if (x < -h) x += h; if (x > 0) x -= h; qs.style.transform = `translate3d(${x}px,0,0)`; });
  }
  $$('.card-chat .chat, .prof .chat').forEach((c) => { prepChat(c); ScrollTrigger.create({ trigger: c, start: 'top 75%', once: true, onEnter: () => playChat(c, 0.3) }); });

  /* боли */
  gsap.fromTo('.chain li', { '--p': 0 }, { '--p': 1, ease: 'none', stagger: 0.4, scrollTrigger: { trigger: '.chain', start: 'top 85%', end: 'top 45%', scrub: true } });
  $$('.pain').forEach((p) => ScrollTrigger.create({ trigger: p, start: 'top 62%', end: 'bottom 38%', toggleClass: 'on' }));

  /* что изменится */
  gsap.from('.ben-col li', { autoAlpha: 0, y: 24, duration: 1, ease: EXPO, stagger: 0.08, scrollTrigger: { trigger: '.ben', start: 'top 80%', once: true } });
  $$('[data-board]').forEach((b) => ScrollTrigger.create({ trigger: b, start: 'top 70%', once: true, onEnter: () => b.style.setProperty('--g', 1) }));

  /* кульминация */
  const pw = splitWords($('#peakT'), 'w2');
  gsap.set(['#kruto', '#replyWho', '#reply'], { autoAlpha: 0 });
  gsap.timeline({ scrollTrigger: { trigger: '#peak', pin: true, refreshPriority: 2, start: () => 'top ' + rem(1.2), end: '+=240%', scrub: 0.5 } })
    .fromTo(pw, { '--o': 0 }, { '--o': 1, ease: 'none', stagger: 0.5, duration: 1 })
    .to('#peakT', { scale: 0.42, xPercent: -26, yPercent: -150, autoAlpha: 0.3, duration: 2, ease: 'power2.inOut' }, '+=0.5')
    .fromTo('#kruto', { autoAlpha: 0, scale: 0.2, rotate: -10, transformOrigin: '100% 100%' }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 1.2, ease: 'back.out(2)' }, '-=0.7')
    .to('#replyWho', { autoAlpha: 1, duration: 0.4 }, '+=0.4')
    .fromTo('#reply', { autoAlpha: 0, y: 60, scale: 0.92, transformOrigin: '0% 100%' }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.3, ease: 'back.out(1.4)' }, '<')
    .to({}, { duration: 0.9 });

  /* экспертиза, кому, кто мы */
  gsap.from('.tip', { autoAlpha: 0, y: 50, duration: 1.1, ease: EXPO, stagger: 0.12, scrollTrigger: { trigger: '.tips-grid', start: 'top 82%', once: true } });
  gsap.from('.fit-col > *', { autoAlpha: 0, y: 40, duration: 1.1, ease: EXPO, stagger: 0.07, scrollTrigger: { trigger: '.fit', start: 'top 78%', once: true } });
  gsap.fromTo('.duo-pic img', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.duo-pic', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.letter > *, .m-letter > *', { autoAlpha: 0, y: 30, duration: 1, ease: EXPO, stagger: 0.08, scrollTrigger: { trigger: '.letter', start: 'top 78%', once: true } });

  /* схема */
  $$('.flow-svg path').forEach((p) => { p.setAttribute('pathLength', 1); gsap.set(p, { strokeDasharray: 1, strokeDashoffset: 1 }); });
  gsap.set('.fl .chip, .fl > .mono', { autoAlpha: 0 }); gsap.set('#orb', { scale: 0.5, autoAlpha: 0 });
  gsap.set('.flow-svg .ring', { scale: 0.6, autoAlpha: 0, transformOrigin: '696px 290px' });
  const draw = { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut', stagger: 0.12 };
  gsap.timeline({ scrollTrigger: { trigger: '#flow', start: 'top 78%', end: 'center 48%', scrub: 0.6 } })
    .to('#orb', { scale: 1, autoAlpha: 1, duration: 1, ease: 'power2.out' })
    .to('.flow-svg .ring', { scale: 1, autoAlpha: 1, duration: 1, stagger: 0.2, ease: 'power2.out' }, '<0.2')
    .to('.fl-in > .mono', { autoAlpha: 1, duration: 0.3 }, '<')
    .fromTo('.fl-in .chip', { autoAlpha: 0, x: -50 }, { autoAlpha: 1, x: 0, duration: 0.8, stagger: 0.12 }, '<')
    .to('.fi path', draw, '-=0.5')
    .to('.fl-know > .mono', { autoAlpha: 1, duration: 0.3 })
    .fromTo('.fl-know .chip', { autoAlpha: 0, y: -40 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.12 }, '<')
    .to('.fk path', draw, '-=0.4')
    .to('.fo path', draw)
    .to('.fl-out > .mono', { autoAlpha: 1, duration: 0.3 }, '<')
    .fromTo('.fl-out .chip', { autoAlpha: 0, x: 50 }, { autoAlpha: 1, x: 0, duration: 0.8, stagger: 0.12 }, '-=0.6');

  /* пять шагов */
  const sn = $$('#stNav a'), si = $$('.st-item');
  si.forEach((it, i) => {
    const chat = it.querySelector('.chat'); prepChat(chat);
    ScrollTrigger.create({ trigger: it, start: 'top 55%', end: 'bottom 55%', onToggle: (st) => { if (st.isActive) sn.forEach((a, k) => a.classList.toggle('on', k === i)); } });
    ScrollTrigger.create({ trigger: chat, start: 'top 72%', once: true, onEnter: () => playChat(chat) });
    gsap.from(it.querySelectorAll('.step-txt > *, .dash li'), { autoAlpha: 0, y: 24, duration: 0.9, ease: EXPO, stagger: 0.05, scrollTrigger: { trigger: it, start: 'top 80%', once: true } });
    gsap.fromTo(it.querySelector('.st-chat'), { clipPath: 'inset(10% 5% 10% 5% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none', scrollTrigger: { trigger: it.querySelector('.st-chat'), start: 'top 100%', end: 'top 50%', scrub: 0.5 } });
  });
  sn.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); goTo(si[i], { offset: -rem(14) }); }, true));

  /* цикл обучения */
  const cyc = $$('.cycle li');
  ScrollTrigger.create({ trigger: '[data-orbit]', start: 'top 72%', end: 'bottom 35%', scrub: 0.4, onUpdate: (st) => { $('[data-orbit]').style.setProperty('--p', st.progress); const k = Math.min(3, Math.floor(st.progress * 4.2)); cyc.forEach((li, i) => li.classList.toggle('on', i <= k)); } });

  /* заявка */
  gsap.fromTo('.cta-steps li', { '--p': 0 }, { '--p': 1, duration: 1.4, ease: 'power3.inOut', stagger: 0.2, scrollTrigger: { trigger: '.cta-steps', start: 'top 85%', once: true } });
  gsap.from('.cta-steps li > *', { autoAlpha: 0, y: 24, duration: 1, ease: EXPO, stagger: 0.05, scrollTrigger: { trigger: '.cta-steps', start: 'top 85%', once: true } });

  /* вопросы */
  $$('.faq').forEach((f) => {
    const q = f.querySelector('.faq-q');
    q.addEventListener('click', () => { const open = !f.classList.contains('is-open'); $$('.faq.is-open').forEach((o) => { o.classList.remove('is-open'); o.querySelector('.faq-q').setAttribute('aria-expanded', 'false'); }); f.classList.toggle('is-open', open); q.setAttribute('aria-expanded', open); setTimeout(() => ScrollTrigger.refresh(), 650); });
    q.addEventListener('pointermove', (e) => { const r = q.getBoundingClientRect(); q.style.setProperty('--x', ((e.clientX - r.left) / r.width) * 100 + '%'); });
  });
  gsap.from('.faq', { autoAlpha: 0, y: 24, duration: 0.9, ease: EXPO, stagger: 0.04, scrollTrigger: { trigger: '.faq-list', start: 'top 85%', once: true } });
  gsap.from('.ft-logo', { yPercent: 30, ease: 'none', scrollTrigger: { trigger: '.ft', start: 'top bottom', end: 'bottom bottom', scrub: 0.6 } });

  /* живой градиент переезжает в окно, которое на экране */
  if (GL) [['.intro', '#win', 'bend', 0.3], ['#peak', '#peakWin', 'beam', 0.5], ['#zayavka', '#ctaWin', 'arc', 0.58]].forEach(([sec, host, name, dim]) => {
    ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: (st) => { if (st.isActive) { GL.attach($(host), name); if (sec !== '.intro') GL.state.dim = dim; } } });
  });

  /* шапка: светлая над тёмными окнами */
  const darks = [$('#win'), ...$$('.dwin')], hdr = $('#hdr');
  let lastY = 0;
  gsap.ticker.add(() => {
    const y = rem(4.4), sy = scrollY;
    const dark = darks.some((d) => { const r = d.getBoundingClientRect(); return r.top <= y && r.bottom >= y; });
    hdr.classList.toggle('on-dark', dark);
    hdr.classList.toggle('solid', !dark && sy > 40);                    // над светлыми секциями шапка на плашке, чтобы текст под ней не читался сквозь меню
    if (Math.abs(sy - lastY) > 6) { hdr.classList.toggle('hide', sy > lastY && sy > innerHeight * 0.5 && !dark); lastY = sy; }
  });

  $$('.magnet').forEach((b) => {
    const x = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.3); y((e.clientY - r.top - r.height / 2) * 0.4); });
    b.addEventListener('pointerleave', () => { x(0); y(0); });
  });
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const el = $(a.getAttribute('href')); if (!el) return; e.preventDefault(); goTo(el); }));
}

/* ---------- загрузка и вступление ---------- */
const cnt = { v: 0 }; let counted = false, loaded = false;
const go = () => {
  if (!counted || !loaded) return;
  build(); ScrollTrigger.sort(); ScrollTrigger.refresh();
  const hero = $$('.intro [data-lines]');
  gsap.set('#win', { clipPath: 'inset(100% 0 0 0 round 28px)' }); gsap.set('.win-hero .frame', { '--fx': 0 }); prepChat($('.win-hero .chat'));
  gsap.set('#hdr > *', { autoAlpha: 0, y: -16 });
  gsap.timeline({ onComplete: () => { document.body.classList.remove('is-loading'); lenis && lenis.start(); $('#pre').remove(); gsap.set('#win', { clearProps: 'clipPath' }); } })
    .to('#pre', { yPercent: -100, duration: 1.1, ease: 'expo.inOut' })
    .to(hero[0]._ws, { yPercent: 0, duration: 1.3, ease: EXPO }, '-=0.45')
    .to(hero[1]._ws, { yPercent: 0, duration: 1.1, ease: EXPO, stagger: 0.04 }, '<0.15')
    .to('#win', { clipPath: 'inset(0% 0 0 0 round 28px)', duration: 1.5, ease: 'expo.inOut' }, '<')
    .to('.intro [data-fade]', { autoAlpha: 1, y: 0, duration: 1, ease: EXPO }, '<0.3')
    .to('#hdr > *', { autoAlpha: 1, y: 0, duration: 1, ease: EXPO, stagger: 0.06 }, '<')
    .to('.win-hero .frame', { '--fx': 1, duration: 1.3, ease: 'expo.inOut' }, '<0.3')
    .add(() => playChat($('.win-hero .chat')), '<0.6');
};
gsap.to(cnt, { v: 100, duration: reduce ? 0.1 : 1.4, ease: 'power2.inOut', onUpdate: () => { $('#preN').textContent = Math.round(cnt.v); gsap.set('#preBar', { scaleX: cnt.v / 100 }); }, onComplete: () => { counted = true; go(); } });
Promise.all([document.fonts.ready, GL ? GL.ready : Promise.resolve()]).then(() => { loaded = true; go(); });
