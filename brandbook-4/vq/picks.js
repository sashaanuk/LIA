/* =====================================================================
   LIA · версия 4. Движение выбранных блоков: свет в подсказках, сборка схемы по прокрутке,
   карточка с ответом в вопросах, экран загрузки.
   Если в системе включено «уменьшить движение», всё показывается сразу.
   ===================================================================== */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const out3 = (k) => 1 - Math.pow(1 - k, 3);

  /* ===== Экран загрузки: счётчик до 100, тёмный экран растворяется, оживает первый экран ===== */
  const root = document.documentElement, pre = $('#pre');
  if (pre && root.classList.contains('is-pre')) {
    try { sessionStorage.setItem('lia-pre', '1'); } catch (e) { /* без хранилища экран просто покажется ещё раз */ }
    const num = $('#preN');
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      pre.style.display = 'block'; pre.style.position = 'fixed'; pre.style.inset = '0'; pre.style.zIndex = '400'; pre.style.pointerEvents = 'none';
      pre.classList.add('out'); root.classList.remove('is-pre');
      dispatchEvent(new Event('lia:ready'));                   // первый экран оживает, пока тёмный экран растворяется
      setTimeout(() => pre.remove(), 900);
    };
    const t0 = performance.now(), dur = 1700;
    const step = (now) => {
      const k = clamp((now - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      num.textContent = Math.round(e * 100);
      if (k < 1) requestAnimationFrame(step); else (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(finish);
    };
    requestAnimationFrame(step);
    setTimeout(finish, 5000);                                  // страховка: экран загрузки не должен застрять
  }

  /* ===== Подсказки: голубой свет идёт за курсором по всем трём карточкам, как в блоке «Что мешает расти» ===== */
  const tips = $('#ekspertiza .tips-grid');
  if (tips && fine) {
    const cards = $$('.tip', tips);
    let pe = null;
    tips.addEventListener('pointermove', (e) => {
      if (pe) { pe = e; return; }
      pe = e;
      requestAnimationFrame(() => {
        cards.forEach((c) => { const r = c.getBoundingClientRect(); c.style.setProperty('--x', (pe.clientX - r.left) + 'px'); c.style.setProperty('--y', (pe.clientY - r.top) + 'px'); });
        pe = null;
      });
    });
  }

  /* ===== Схема «Как LIA ведёт гостя»: на компьютере экран закрепляется и схема собирается по прокрутке ===== */
  const kak = $('#kak'), track = $('.flow-track'), f2 = $('.flow2');
  if (kak && track && f2 && !reduce) {
    const q = (s) => $$(s, f2);
    const P = {
      inn: [...q('.f2-in > .mono'), ...q('.f2-in .chip')], know: [...q('.f2-know > .mono'), ...q('.f2-know .chip')], out: [...q('.f2-out > .mono'), ...q('.f2-out .chip')],
      fi: q('.f2-fi path'), fk: q('.f2-fk path'), fo: q('.f2-fo path'),
      ring: $('.f2-ring:not(.f2-r2)', f2), r2: $('.f2-r2', f2), orb: $('.f2-orb', f2), cap: $('.f2-orb .mono', f2), rule: $('.rule', track),
    };
    [...P.fi, ...P.fk, ...P.fo, P.ring].forEach((p) => { p.setAttribute('pathLength', '1'); p.style.strokeDasharray = '1'; });
    const wide = () => innerWidth > 1100;
    let cur = -1, target = 0, raf = 0;
    const draw = (p) => {
      const t = p * 1.75;                                     // последняя четверть прокрутки схема просто стоит собранной
      const s = (a, d) => out3(clamp((t - a) / d));
      const move = (els, a, dx, dy) => els.forEach((el, i) => { const k = s(a + i * 0.06, 0.3); el.style.opacity = k; el.style.transform = `translate(${dx * (1 - k)}px,${dy * (1 - k)}px)`; });
      const line = (els, a, d) => els.forEach((el, i) => { el.style.strokeDashoffset = 1 - s(a + i * 0.05, d); });
      move(P.inn, 0, -60, 0); line(P.fi, 0.15, 0.4);
      const o = s(0.05, 0.45); P.orb.style.opacity = o; P.orb.style.transform = `scale(${0.6 + 0.4 * o})`;
      line([P.ring], 0.3, 0.5); P.r2.style.opacity = 0.35 * s(0.5, 0.3);
      move(P.know, 0.5, 0, -40); line(P.fk, 0.65, 0.2); P.cap.style.opacity = s(0.7, 0.2);
      line(P.fo, 0.8, 0.4); move(P.out, 0.95, 60, 0);
      if (P.rule) { const k = s(1.2, 0.3); P.rule.style.opacity = k; P.rule.style.transform = `translateY(${30 * (1 - k)}px)`; }
    };
    const clear = () => { [...P.inn, ...P.know, ...P.out, P.orb, P.cap, P.r2, P.rule].forEach((el) => { if (el) { el.style.opacity = ''; el.style.transform = ''; } }); cur = -1; };
    const measure = () => {
      const r = track.getBoundingClientRect(), vh = innerHeight;
      if (kak.classList.contains('is-pin')) return clamp((vh * 0.45 - r.top) / (r.height - vh + vh * 0.45));
      return clamp((vh * 0.85 - r.top) / (vh * 0.7));       // низкое окно: без закрепления, схема собирается, пока въезжает
    };
    const tick = () => {
      raf = 0;
      if (!wide()) return;
      cur = cur < 0 ? target : cur + (target - cur) * 0.14;   // лёгкое сглаживание, чтобы колесо мыши не дёргало линии
      if (Math.abs(target - cur) < 0.0015) cur = target;
      draw(cur);
      if (cur !== target) raf = requestAnimationFrame(tick);
    };
    const update = () => { if (!wide()) return; target = measure(); if (!raf) raf = requestAnimationFrame(tick); };
    const layout = () => {
      const pin = wide() && innerHeight >= 680;
      kak.classList.toggle('is-pin', pin);
      if (wide()) { cur = -1; update(); } else clear();
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', layout);
    layout();
  }

  /* ===== Вопросы: номера строк, плавающая карточка с ответом рядом с курсором ===== */
  const list = $('#voprosy [data-faq]');
  if (list) {
    const faqs = $$('.faq', list);
    const pad = (n) => String(n).padStart(2, '0');
    faqs.forEach((f, i) => { const no = document.createElement('span'); no.className = 'mono faq-no'; no.setAttribute('aria-hidden', 'true'); no.textContent = pad(i + 1); $('.faq-q', f).prepend(no); });
    if (fine && !reduce) {
      const GR = ['bg-bend', 'bg-green-wave', 'bg-crimson', 'bg-arc', 'bg-ember', 'bg-beam', 'bg-red-wave', 'bg-green-glow'];
      const card = document.createElement('div');
      card.className = 'faq-card grain'; card.setAttribute('aria-hidden', 'true');
      card.innerHTML = '<p class="mono"></p><div class="faq-card-t"></div>';
      document.body.append(card);
      const cardN = card.firstChild, cardT = card.lastChild;
      const C = { x: 0, y: 0, tx: 0, ty: 0, on: null, row: null, raf: 0 };
      const place = (e) => {
        const w = card.offsetWidth, h = card.offsetHeight;
        let x = e.clientX + 30, y = e.clientY + 24;
        if (x + w > innerWidth - 20) x = e.clientX - w - 30;
        C.tx = Math.max(12, x); C.ty = Math.max(20, Math.min(y, innerHeight - h - 20));
      };
      const show = (f, i, e) => {
        if (innerWidth < 900) return;
        if (C.on !== f) {
          C.on = f;
          cardT.innerHTML = $('.faq-a > div', f).innerHTML;
          cardN.textContent = pad(i + 1) + ' / ' + pad(faqs.length);
          GR.forEach((g, k) => card.classList.toggle(g, k === i % GR.length));
          place(e);
          if (!card.classList.contains('on')) { C.x = C.tx; C.y = C.ty; }
          card.classList.add('on');
        }
        place(e);
      };
      const hide = () => { C.on = null; card.classList.remove('on'); };
      const loop = () => {
        C.raf = 0;
        C.x += (C.tx - C.x) * 0.16; C.y += (C.ty - C.y) * 0.16; 
        card.style.transform = `translate(${C.x.toFixed(1)}px,${C.y.toFixed(1)}px)`;
        if (C.row || card.classList.contains('on')) C.raf = requestAnimationFrame(loop);
      };
      const wake = () => { if (!C.raf) C.raf = requestAnimationFrame(loop); };
      faqs.forEach((f, i) => {
        const row = $('.faq-q', f);
        row.addEventListener('pointerenter', (e) => { if (innerWidth < 900) return; C.row = row; if (!f.classList.contains('is-open')) show(f, i, e); wake(); });
        row.addEventListener('pointermove', (e) => {
          if (f.classList.contains('is-open')) { if (C.on) hide(); } else show(f, i, e);
          wake();
        });
        row.addEventListener('pointerleave', () => { hide(); if (C.row === row) C.row = null; });
        row.addEventListener('click', hide);
      });
      addEventListener('scroll', () => { if (C.on) hide(); }, { passive: true });
    }
  }
})();
