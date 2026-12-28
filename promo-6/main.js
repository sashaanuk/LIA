/* =====================================================================
   LIA · промо v6 · движение страницы: GSAP + ScrollTrigger, плавная прокрутка Lenis.
   Тексты приходят из лендинга (build.py). Здесь только анимации.
   ===================================================================== */
import { initGL } from './gl.js';
import { initStory } from './story.js';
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
window.__GL = GL;

function build() {
  /* общее: строки, появление, линии */
  $$('[data-lines]').forEach((el) => {
    if (el.closest('.intro')) return;                         // первый экран готовит вступление
    const ws = splitWords(el, 'w'); gsap.set(ws, { yPercent: 115 }); el._ws = ws;
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(ws, { yPercent: 0, duration: 1.1, ease: EXPO, stagger: 0.03 }) });
  });
  $$('[data-fade]').forEach((el) => {
    if (el.closest('.intro')) return;
    gsap.set(el, { autoAlpha: 0, y: 24 });
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(el, { autoAlpha: 1, y: 0, duration: 1, ease: EXPO }) });
  });
  $$('.rule').forEach((el) => {                                // линия дорисовывается, по ней пробегает искра
    const sp = document.createElement('i'); el.append(sp);
    gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 92%', once: true } })
      .fromTo(el, { '--p': 0 }, { '--p': 1, duration: 1.6, ease: 'expo.inOut' })
      .fromTo(sp, { left: '0%', opacity: 0 }, { left: '100%', opacity: 1, duration: 1.1, ease: 'power2.in' }, 0.25)
      .to(sp, { opacity: 0, duration: 0.15 }, '>-0.1');
  });
  $$('[data-reveal]').forEach((el) => gsap.fromTo(el, { clipPath: 'inset(100% 0 0 0 round 28px)', y: 60 }, { clipPath: 'inset(0% 0 0 0 round 28px)', y: 0, duration: 1.4, ease: EXPO, scrollTrigger: { trigger: el, start: 'top 85%', once: true } }));
  $$('[data-count]').forEach((el) => {
    const to = +el.dataset.count, o = { v: 0 }; el.textContent = '0';
    ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => gsap.to(o, { v: to, duration: 2.2, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } }) });
  });
  $$('.m-letter p').forEach((p) => p.setAttribute('data-scrub', ''));
  $$('[data-scrub]').forEach((el) => {
    const ws = splitWords(el, 'w2');
    gsap.fromTo(ws, { '--o': 0 }, { '--o': 1, ease: 'none', stagger: 0.5, scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: true } });
  });

  /* первый экран: окно раскрывается на весь экран, внутри — главная переписка */
  const demo = $('#demo'), demoItems = Array.from(demo.children);
  const dh = splitWords($('#demoH'), 'w');
  gsap.set(dh, { yPercent: 115 }); gsap.set(demoItems, { autoAlpha: 0, y: 24 });
  const edge = () => rem(1.2);
  gsap.timeline({ scrollTrigger: { trigger: '.intro-pin', pin: true, refreshPriority: 4, start: 'top top', end: '+=330%', scrub: 0.6, invalidateOnRefresh: true } })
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

  /* 03 · счётчик: вопросы гостей слетаются в число, последним прилетает «Ваши правила» */
  const odo = $('#odo'), kq = $('#kq .qs');
  if (odo && kq) {
    const cols = [0, 1, 2, 3].map(() => { const sp = document.createElement('span'), strip = document.createElement('i'); for (let d = 0; d <= 10; d++) { const b = document.createElement('b'); b.textContent = d % 10; strip.append(b); } sp.append(strip); odo.append(sp); return strip; });
    const plus = document.createElement('span'); plus.className = 'plus'; plus.textContent = '+'; odo.append(plus); gsap.set(plus, { autoAlpha: 0, scale: 0.4 });
    const setV = (v) => cols.forEach((strip, c) => { const p = Math.pow(10, 3 - c), whole = Math.floor(v / p) % 10, lower = c === 3 ? 0 : (v % p) / p, roll = c === 3 ? (v % 10) : whole + Math.max(0, (lower - 0.9) * 10); strip.style.transform = `translate3d(0,${-(roll % 10 === roll ? roll : 10) }em,0)`; strip.parentNode.style.opacity = c === 0 ? 0.12 + 0.88 * Math.min(1, Math.max(0, (v - 900) / 100)) : c === 1 ? (v < 100 ? 0.12 + 0.88 * v / 100 : 1) : c === 2 ? (v < 10 ? 0.12 + 0.88 * v / 10 : 1) : 1; });
    setV(0);
    const src = Array.from(kq.children), mine = src[src.length - 1]; mine.classList.add('mine');
    src.slice(0, -1).forEach((li) => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.classList.add('far'); kq.insertBefore(c, mine); });
    const pills = Array.from(kq.children);
    // места вокруг числа, в rem от левого верхнего угла сцены
    const spots = [[86, 17], [124, 13], [139, 33], [137, 68], [112, 84], [80, 79], [64, 47], [103, 25], [72, 28], [112, 7], [131, 49], [128, 80], [92, 88], [66, 64], [96, 70], [133, 21]];
    const cx = () => rem(151.2 * 0.67), cy = () => innerHeight * 0.51;
    pills.forEach((p, n) => { const s = spots[n % spots.length]; p._x = () => Math.min(rem(s[0]) - p.offsetWidth / 2, innerWidth - p.offsetWidth - rem(4)); p._y = () => (s[1] / 94.5) * innerHeight - p.offsetHeight / 2; });
    const v = { n: 0 };
    const tl = gsap.timeline({ scrollTrigger: { trigger: '#kscene', pin: true, refreshPriority: 3, start: 'top top', end: '+=260%', scrub: 0.6, invalidateOnRefresh: true } });
    pills.forEach((p, n) => {
      const last = p === mine, at = last ? 0 : 0.02 * n;
      tl.fromTo(p, { x: () => p._x() + (p._x() + p.offsetWidth / 2 - cx()) * 0.25, y: () => p._y() + (p._y() - cy()) * 0.25, autoAlpha: 0, scale: 0.8 }, { x: p._x, y: p._y, autoAlpha: last ? 1 : (p.classList.contains('far') ? 0.75 : 1), scale: p.classList.contains('far') ? 0.86 : 1, duration: 0.5, ease: 'power2.out' }, at);
      if (!last) tl.to(p, { x: () => cx() - p.offsetWidth / 2, y: () => cy() - p.offsetHeight / 2, scale: 0.25, autoAlpha: 0, duration: 0.55, ease: 'power2.in' }, 0.9 + n * 0.14);
    });
    const span = 0.9 + (pills.length - 1) * 0.14 + 0.55;
    tl.to(v, { n: 1000, duration: span - 1.2, ease: 'none', onUpdate: () => setV(v.n) }, 1.2)
      .to(mine, { x: () => cx() - mine.offsetWidth / 2, y: () => cy() + rem(17), duration: 0.6, ease: 'power3.inOut' }, span - 0.2)
      .to(plus, { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'back.out(2.5)' }, span + 0.15)
      .to({}, { duration: 0.5 });
  }
  $$('.card-chat .chat, .prof .chat').forEach((c) => { prepChat(c); ScrollTrigger.create({ trigger: c, start: 'top 75%', once: true, onEnter: () => playChat(c, 0.3) }); });

  /* 04–05 · история с точками: стадию задаёт абзац, который сейчас в центре экрана */
  gsap.fromTo('.chain li', { '--p': 0 }, { '--p': 1, ease: 'none', stagger: 0.4, scrollTrigger: { trigger: '.chain', start: 'top 85%', end: 'top 45%', scrub: true } });
  const sv = $('#sv');
  if (sv) {
    const S = initStory(sv), stages = [$('.story-lead'), ...$$('.story .pain'), ...$$('.story .scrub'), $('.chto > .h'), ...$$('.story .ben-col li'), $('.story .see-t')];
    const legB = $('#svB'), legL = $('#svL'), num = { v: 0 };
    const show = (i) => {
      S.set(i); stages.forEach((el, k) => el.classList.toggle('on', k === i));
      sv.classList.toggle('is-lia', i >= 9); sv.classList.toggle('is-board', i >= 16);
      legL.textContent = i >= 10 ? 'Записи' : 'Потери';
      gsap.to(num, { v: i >= 10 ? S.booked(i) : S.lost(i), duration: 0.8, ease: 'power2.out', overwrite: true, onUpdate: () => { legB.textContent = Math.round(num.v); } });
    };
    stages.forEach((el, i) => ScrollTrigger.create({ trigger: el, start: 'top 58%', end: 'bottom 58%', onToggle: (st) => { if (st.isActive) show(i); } }));
    ScrollTrigger.create({ trigger: '.story', start: 'top bottom', end: 'bottom top', onToggle: (st) => S.play(st.isActive) });
    S.set(0);
  }

  /* кульминация */
  const pw = splitWords($('#peakT'), 'w2');
  gsap.set(['#kruto', '#replyWho', '#reply'], { autoAlpha: 0 });
  gsap.timeline({ scrollTrigger: { trigger: '#peak', pin: true, refreshPriority: 2, start: () => 'top ' + rem(1.2), end: '+=240%', scrub: 0.5 } })
    .fromTo(pw, { '--o': 0 }, { '--o': 1, ease: 'none', stagger: 0.5, duration: 1 })
    .to('#peakT', { scale: 0.42, xPercent: -26, yPercent: -150, autoAlpha: 0.3, duration: 2, ease: 'power2.inOut' }, '+=0.5')
    .add(() => GL && GL.strike(0.56, 0.9), '-=0.7')
    .fromTo('#kruto', { autoAlpha: 0, scale: 0.2, rotate: -10, transformOrigin: '100% 100%' }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 1.2, ease: 'back.out(2)' }, '-=0.7')
    .to('#replyWho', { autoAlpha: 1, duration: 0.4 }, '+=0.4')
    .fromTo('#reply', { autoAlpha: 0, y: 60, scale: 0.92, transformOrigin: '0% 100%' }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.3, ease: 'back.out(1.4)' }, '<')
    .to({}, { duration: 0.9 });

  /* экспертиза, кому, кто мы */
  const tipBg = ['bg-sand', 'bg-green-glow', 'bg-arc'];
  $$('.tip').forEach((tip, i, all) => {
    tip.classList.add('g', tipBg[i % 3]); tip.style.setProperty('--i', i);
    if (all[i + 1]) gsap.to(tip, { scale: 0.94, filter: 'brightness(.75)', ease: 'none', scrollTrigger: { trigger: all[i + 1], start: 'top 50%', end: 'top 18%', scrub: true } });
  });
  gsap.fromTo('.duo-pic img', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.duo-pic', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.letter > *', { autoAlpha: 0, y: 30, duration: 1, ease: EXPO, stagger: 0.08, scrollTrigger: { trigger: '.letter', start: 'top 78%', once: true } });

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
  const NS = 'http://www.w3.org/2000/svg';
  const bolt = { svg: document.createElementNS(NS, 'svg'), paths: [], on: false, x: 0.5 };
  bolt.svg.setAttribute('class', 'bolt'); bolt.svg.setAttribute('viewBox', '0 0 100 100'); bolt.svg.setAttribute('preserveAspectRatio', 'none');
  for (let i = 0; i < 2; i++) { const p = document.createElementNS(NS, 'path'); bolt.svg.append(p); bolt.paths.push(p); }
  const card = $('#faqCard'), cardT = $('#faqCardT'), cardN = $('#faqCardN'), cardBg = ['bg-bend', 'bg-green-wave', 'bg-crimson', 'bg-arc', 'bg-sand', 'bg-beam', 'bg-ember', 'bg-green-glow'];
  const cx2 = gsap.quickTo(card, 'x', { duration: 0.6, ease: 'power3' }), cy2 = gsap.quickTo(card, 'y', { duration: 0.6, ease: 'power3' }), cr = gsap.quickTo(card, 'rotation', { duration: 0.8, ease: 'power3' });
  let cardOn = null, lastX = 0;
  const cardShow = (f, n) => {
    if (cardOn === f) return; cardOn = f;
    cardT.innerHTML = f.querySelector('.faq-a > div').innerHTML; cardN.textContent = String(n + 1).padStart(2, '0') + ' / ' + String($$('.faq').length).padStart(2, '0');
    cardBg.forEach((c, k) => card.classList.toggle(c, k === n % cardBg.length));
    gsap.to(card, { autoAlpha: 1, scale: 1, duration: 0.45, ease: 'power3.out', overwrite: 'auto' });
  };
  const cardHide = () => { cardOn = null; gsap.to(card, { autoAlpha: 0, scale: 0.92, duration: 0.3, ease: 'power2.in', overwrite: 'auto' }); };
  const cardMove = (e) => { const w = card.offsetWidth, h = card.offsetHeight; let x = e.clientX + rem(3), y = e.clientY + rem(2.4); if (x + w > innerWidth - rem(2)) x = e.clientX - w - rem(3); y = Math.min(y, innerHeight - h - rem(2)); cx2(x); cy2(Math.max(rem(2), y)); cr(gsap.utils.clamp(-6, 6, (e.clientX - lastX) * 0.5)); lastX = e.clientX; };
  gsap.set(card, { scale: 0.92, transformOrigin: '0 0' });
  $$('.faq').forEach((f, fi) => {
    const q = f.querySelector('.faq-q');
    const no = document.createElement('span'); no.className = 'mono'; no.textContent = String(fi + 1).padStart(2, '0'); q.prepend(no);
    q.addEventListener('pointerenter', (e) => { if (!f.classList.contains('is-open')) { cardShow(f, fi); cardMove(e); } });
    q.addEventListener('pointermove', (e) => { if (f.classList.contains('is-open')) { if (cardOn) cardHide(); } else { cardShow(f, fi); cardMove(e); } });
    q.addEventListener('pointerleave', cardHide);
    q.addEventListener('click', cardHide);
    q.addEventListener('click', () => { const open = !f.classList.contains('is-open'); $$('.faq.is-open').forEach((o) => { o.classList.remove('is-open'); o.querySelector('.faq-q').setAttribute('aria-expanded', 'false'); }); f.classList.toggle('is-open', open); q.setAttribute('aria-expanded', open); setTimeout(() => ScrollTrigger.refresh(), 650); });
    q.addEventListener('pointermove', (e) => { const r = q.getBoundingClientRect(); q.style.setProperty('--x', ((e.clientX - r.left) / r.width) * 100 + '%'); bolt.x = (e.clientX - r.left) / r.width; });
    q.addEventListener('pointerenter', () => { q.append(bolt.svg); bolt.on = true; });
    q.addEventListener('pointerleave', () => { bolt.on = false; if (bolt.svg.parentNode) bolt.svg.parentNode.removeChild(bolt.svg); });
  });
  // молния в строке вопроса: ломаная линия через всю строку, ближе к курсору размах больше; перерисовывается ~14 раз в секунду
  let boltT = 0;
  gsap.ticker.add((t) => {
    if (!bolt.on || t - boltT < 0.07) return; boltT = t;
    const n = 26; let d = '';
    for (let i = 0; i <= n; i++) { const u = i / n, near = Math.exp(-Math.pow((u - bolt.x) * 3.2, 2)); const y = 50 + (Math.random() - 0.5) * (10 + 26 * near) + Math.sin(u * 9 + t * 3) * 6; d += (i ? 'L' : 'M') + (u * 100).toFixed(2) + ' ' + y.toFixed(2); }
    bolt.paths.forEach((p) => p.setAttribute('d', d)); bolt.svg.style.opacity = 0.55 + Math.random() * 0.45;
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

/* ---------- вступление ----------
   Окно первого экрана сначала занимает весь экран и тёмное: логотип и счётчик. На 100 бьёт молния, свет разгорается,
   окно сжимается в свою рамку, и только тогда появляются заголовок, текст и шапка. Прокрутка потом раскрывает окно обратно. */
const cnt = { v: 0 }; let counted = false, loaded = false;
const heroLines = $$('.intro [data-lines]').map((el) => { const ws = splitWords(el, 'w'); gsap.set(ws, { yPercent: 115 }); return ws; });
gsap.set('#win', { left: 0, right: 0, top: 0, bottom: 0, borderRadius: 0 });
gsap.set('.intro [data-fade]', { autoAlpha: 0, y: 24 }); gsap.set('#hdr > *', { autoAlpha: 0, y: -16 });
gsap.set('.win-hero .frame', { '--fx': 0 }); prepChat($('.win-hero .chat'));
if (GL) { GL.state.dim = 1; GL.state.auto = false; }
const go = () => {
  if (!counted || !loaded) return;
  const done = () => {
    gsap.set('#win', { clearProps: 'left,right,top,bottom,borderRadius' }); $('#winIntro').style.display = 'none';
    build(); ScrollTrigger.sort(); ScrollTrigger.refresh();
    if (GL) GL.state.auto = true; lenis && lenis.start();
  };
  gsap.timeline({ onComplete: done })
    .add(() => GL && GL.strike(0.52, 1))
    .to(GL ? GL.state : {}, { dim: 0.3, duration: 1.5, ease: 'power2.out' }, 0.12)
    .to('#winIntro', { autoAlpha: 0, scale: 1.06, duration: 0.7, ease: 'power2.in' }, 0.35)
    .add(() => document.body.classList.remove('is-loading'), 0.9)
    .to('#win', { left: () => rem(6), right: () => rem(6), top: () => rem(46), bottom: () => rem(5), borderRadius: () => rem(2.8), duration: 1.7, ease: 'expo.inOut' }, 0.9)
    .to(heroLines[0], { yPercent: 0, duration: 1.3, ease: EXPO }, 1.75)
    .to(heroLines[1], { yPercent: 0, duration: 1.1, ease: EXPO, stagger: 0.04 }, '<0.15')
    .to('.intro [data-fade]', { autoAlpha: 1, y: 0, duration: 1, ease: EXPO }, '<0.2')
    .to('#hdr > *', { autoAlpha: 1, y: 0, duration: 1, ease: EXPO, stagger: 0.06 }, '<')
    .to('.win-hero .frame', { '--fx': 1, duration: 1.2, ease: 'expo.inOut' }, '<0.1')
    .add(() => playChat($('.win-hero .chat')), '<0.5');
};
gsap.to(cnt, { v: 100, duration: reduce ? 0.1 : 1.3, ease: 'power2.inOut', onUpdate: () => { $('#preN').textContent = String(Math.round(cnt.v)).padStart(3, '0'); }, onComplete: () => { counted = true; go(); } });
Promise.all([document.fonts.ready, GL ? GL.ready : Promise.resolve()]).then(() => { loaded = true; go(); });
