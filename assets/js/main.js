/* Urvi Design Studio — interactions
   Everything here enhances a page that already works without JavaScript.
   Libraries (self-hosted): GSAP 3.13 + ScrollTrigger + SplitText, Lenis 1.3. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const page = document.body.dataset.page;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const motion = root.classList.contains('motion') && window.gsap && window.ScrollTrigger;

  $$('[data-year]').forEach(el => (el.textContent = new Date().getFullYear()));

  /* ---------- Smooth scrolling (Lenis) synced with GSAP ---------- */
  let lenis = null;
  if (motion) {
    gsap.registerPlugin(ScrollTrigger, window.SplitText);
    // Smooth scrolling only for mouse/trackpad. On phones (iPhone Safari especially) it
    // interferes with the scroll-driven hero, and touch scrolling is already smooth.
    if (window.Lenis && fine) {
      lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }
  const scrollToTarget = (target) => {
    if (lenis) lenis.scrollTo(target, { offset: target === 0 ? 0 : -90, duration: 1.4 });
    else if (target === 0) scrollTo({ top: 0, behavior: 'smooth' });
    else target.scrollIntoView({ behavior: motion ? 'smooth' : 'auto' });
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="#"]');
    if (!a || e.metaKey || e.ctrlKey) return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    const target = url.hash === '#top' ? 0 : document.getElementById(url.hash.slice(1));
    if (target === null) return;
    e.preventDefault();
    setMenu(false);
    scrollToTarget(target);
    if (target !== 0) {
      history.pushState(null, '', url.hash);
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  });

  /* ---------- Header: takes the colours of whatever is under it ---------- */
  const hdr = $('[data-hdr]');
  let lastY = scrollY, ticking = false;
  const themed = $$('[data-theme]');
  function headerTone() {
    ticking = false;
    const y = scrollY, probe = hdr.offsetHeight / 2;
    let sec = null;
    for (const s of themed) {
      const r = s.getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) { sec = s; break; }
    }
    if (sec) {
      const cs = getComputedStyle(sec);
      const photo = sec.dataset.hdrTone === 'photo';
      hdr.style.setProperty('--hdr-fg', photo ? '#fff' : cs.getPropertyValue('--fg'));
      hdr.style.setProperty('--hdr-logo', photo ? '#fff' : cs.getPropertyValue('--logo'));
      hdr.style.setProperty('--hdr-bg', cs.getPropertyValue('--bg'));
      hdr.toggleAttribute('data-solid', y > 40 && !photo && !sec.matches('.hero'));
    }
    const menuOpen = document.body.classList.contains('menu-open');
    hdr.toggleAttribute('data-hidden', y > 500 && y > lastY + 2 && !menuOpen);
    if (y < lastY - 2) hdr.removeAttribute('data-hidden');
    lastY = y;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(headerTone); } }, { passive: true });
  hdr.addEventListener('focusin', () => hdr.removeAttribute('data-hidden'));
  headerTone();

  /* ---------- Mobile menu ---------- */
  const menuBtn = $('[data-menu-btn]'), menu = $('[data-menu]');
  function setMenu(open) {
    if (!menuBtn || menu.hidden === !open) return;
    menuBtn.setAttribute('aria-expanded', open);
    $('[data-menu-label]').textContent = open ? 'Close' : 'Menu';
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    $('#main').inert = open;
    open ? lenis?.stop() : lenis?.start();
    if (open) {
      $('a', menu).focus();
      if (motion) gsap.from($$('li, .menu__foot a', menu), { y: 40, opacity: 0, stagger: .05, duration: .8, ease: 'expo.out' });
    }
  }
  menuBtn?.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  matchMedia('(min-width: 1001px)').addEventListener('change', e => e.matches && setMenu(false));

  /* ---------- Cursor label over projects ---------- */
  const cursor = $('[data-cursor]');
  if (fine && cursor) {
    let x = 0, y = 0;
    const move = motion
      ? { x: gsap.quickTo(cursor, 'x', { duration: .45, ease: 'power3' }), y: gsap.quickTo(cursor, 'y', { duration: .45, ease: 'power3' }) }
      : { x: v => (cursor.style.translate = `${v}px ${y}px`), y: v => (y = v) };
    addEventListener('pointermove', e => { x = e.clientX; move.y(e.clientY); move.x(x); }, { passive: true });
    document.addEventListener('pointerover', e => cursor.classList.toggle('is-on', !!e.target.closest('[data-cursor-target] a')));
  }

  /* ---------- Generic reveals ---------- */
  if (motion) {
    $$('[data-split]').forEach(el => {
      SplitText.create(el, {
        type: 'lines', mask: 'lines', autoSplit: true,
        onSplit: self => gsap.from(self.lines, { yPercent: 110, duration: 1.4, stagger: .09, ease: 'expo.out', delay: .15 }),
      });
    });
    // Words "ink in" from a mid-tone that still meets WCAG contrast for large text
    const hex = v => v.trim().replace('#', '').match(/../g).map(h => parseInt(h, 16));
    const mix = (a, b, t) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`;
    $$('[data-words]').forEach(el => {
      const cs = getComputedStyle(el);
      let from = null;
      try { from = mix(hex(cs.getPropertyValue('--fg')), hex(cs.getPropertyValue('--bg')), .36); } catch { /* non-hex theme: skip */ }
      if (!from) return;
      SplitText.create(el, {
        type: 'words', autoSplit: true, aria: 'none',
        onSplit: self => gsap.fromTo(self.words, { color: from }, {
          color: cs.color, stagger: .1, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 50%', scrub: true },
        }),
      });
    });
    $$('[data-reveal]').forEach(el => gsap.from(el, {
      y: 48, opacity: 0, duration: 1.3, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    }));
    $$('[data-reveal-img]').forEach(el => {
      gsap.fromTo(el, { clipPath: 'inset(18% 0% 0% 0%)', y: 60 }, {
        clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 1.5, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 92%', once: true },
      });
    });
    $$('[data-count]').forEach(el => {
      const end = +el.dataset.count, o = { v: 0 };
      gsap.to(o, { v: end, duration: 2.2, ease: 'power3.out', onUpdate: () => (el.textContent = Math.round(o.v)),
        scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    });
  }

  /* ---------- Landing: hero wordmark opens into the photograph ---------- */
  function homeHero() {
    const stage = $('[data-hero]');
    if (!stage || !motion) return;
    const section = stage.parentElement;
    const svg = $('[data-hero-svg]'), letters = $('[data-hero-letters]'), solid = $('[data-hero-solid]');
    const maskBg = $('.hero__mask-bg', svg), veil = $('.hero__veil-rect', svg);
    const photo = $('[data-hero-photo]'), tag = $('[data-hero-tag]');
    const fade = [tag, $('[data-hero-meta]'), $('[data-hero-cue]')];
    const caption = $('[data-hero-caption]');
    root.classList.add('hero-ready');

    // The letter shapes inside the SVG mask are placed once and never animated:
    // Safari (iPhone) does not repaint a masked layer when shapes inside the mask
    // move. The zoom is a CSS transform on the whole SVG, which every browser handles.
    const FX = 688, FY = 190;            // zoom focus: inside the stem of the "I"
    const st = { k: 1 };
    let s = 1, Fx = 0, Fy = 0;
    const apply = () => { svg.style.transform = `scale(${st.k})`; };
    const layout = () => {
      const W = stage.clientWidth, H = stage.clientHeight;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      [maskBg, veil].forEach(r => { r.setAttribute('width', W); r.setAttribute('height', H); });
      s = Math.min((W * 0.8) / 812, (H * 0.42) / 379);
      const x0 = (W - 812 * s) / 2, y0 = (H - 379 * s) / 2 - H * 0.05;
      Fx = x0 + FX * s; Fy = y0 + FY * s;
      const t = `translate(${Fx} ${Fy}) scale(${s}) translate(${-FX} ${-FY})`;
      letters.setAttribute('transform', t);
      solid.setAttribute('transform', t);
      svg.style.transformOrigin = `${Fx}px ${Fy}px`;
      stage.style.setProperty('--tag-top', `${y0 + 379 * s + Math.max(16, 34 * s)}px`);
      apply();
    };
    layout();
    addEventListener('resize', layout);
    gsap.set(caption, { autoAlpha: 0, y: 40 });

    // Intro: the orange letters rise into place (they sit outside the mask). The photo
    // fades in underneath once they have landed, so it never peeks through early.
    const photoWrap = photo.closest('.hero__photo');
    gsap.from(solid.children, { y: 160, opacity: 0, duration: 1.5, stagger: .07, ease: 'expo.out', delay: .1 });
    gsap.fromTo(photoWrap, { autoAlpha: 0 }, { autoAlpha: 1, duration: .4, delay: 1.4 });
    gsap.from(fade, { opacity: 0, y: 24, duration: 1.2, stagger: .12, ease: 'expo.out', delay: .7 });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.6,
        onUpdate: self => {
          const photoMode = self.progress > 0.62;
          if ((section.dataset.hdrTone === 'photo') !== photoMode) {
            photoMode ? (section.dataset.hdrTone = 'photo') : delete section.dataset.hdrTone;
            headerTone();
          }
        },
      },
    });
    tl.to(solid, { opacity: 0, duration: .14 }, 0)
      .to([$('.hero__brand', stage), $('[data-hero-ui]')], { opacity: 0, y: -30, duration: .1 }, 0)
      .fromTo(photo, { scale: 1.4 }, { scale: 1, duration: 1 }, 0)
      .to(st, { k: 70, duration: .6, ease: 'power3.in', onUpdate: apply }, .14)
      .to(veil, { opacity: 0, duration: .04 }, .7)
      .to(caption, { autoAlpha: 1, y: 0, duration: .14, ease: 'power2.out' }, .78);
  }

  /* ---------- Landing: horizontal project rail ---------- */
  function homeRail() {
    const pin = $('[data-hscroll]');
    if (!pin || !motion) return;
    gsap.matchMedia().add('(min-width: 900px)', () => {
      root.classList.add('hscroll-ready');
      const rail = $('[data-hrail]'), bar = $('[data-hprogress]');
      const dist = () => Math.max(0, rail.scrollWidth - innerWidth);
      const tween = gsap.to(rail, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: pin, pin: true, scrub: 0.8, start: 'top top', end: () => '+=' + dist(),
          invalidateOnRefresh: true, onUpdate: self => gsap.set(bar, { scaleX: self.progress }),
        },
      });
      $$('.hcard__media img', rail).forEach(img => gsap.fromTo(img, { xPercent: -5, scale: 1.14 }, {
        xPercent: 5, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
      }));
      return () => root.classList.remove('hscroll-ready');
    });
  }

  /* ---------- Floating image previews (services, portfolio list) ---------- */
  // anchor(row, box) may return {x, y} to pin the image beside the hovered row
  // (so it never covers text); otherwise the image trails the pointer.
  function follower(list, rowSel, box, anchor) {
    if (!list || !box || !fine) return;
    const img = $('img', box);
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0, row = null;
    const loop = () => {
      const bw = box.offsetWidth, bh = box.offsetHeight, gap = 36;
      let pin = anchor && row ? anchor(row, bw, bh) : null;
      box.classList.toggle('is-hidden', !!(pin && pin.hide));
      if (pin && pin.hide) pin = { x: cx, y: cy };
      const tx = pin ? pin.x : (x + gap + bw > innerWidth - 12 ? x - gap - bw : x + gap);
      const ty = pin ? pin.y : (y - gap - bh < 12 ? y + gap : y - gap - bh);
      cx += (tx - cx) * .16; cy += (ty - cy) * .16;
      box.style.transform = `translate(${cx}px, ${cy}px) rotate(${(tx - cx) * .02}deg)`;
      raf = requestAnimationFrame(loop);
    };
    list.addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; });
    list.addEventListener('pointerover', e => {
      row = e.target.closest(rowSel); if (!row) return;
      if (img.getAttribute('src') !== row.dataset.preview) img.src = row.dataset.preview;
      box.classList.add('is-on');
      if (!raf) {
        x = e.clientX; y = e.clientY;
        const pin = anchor ? anchor(row, box.offsetWidth, box.offsetHeight) : null;
        cx = pin && !pin.hide ? pin.x : x; cy = pin && !pin.hide ? pin.y : y;
        loop();
      }
    });
    list.addEventListener('pointerleave', () => { box.classList.remove('is-on'); cancelAnimationFrame(raf); raf = 0; row = null; });
  }

  // Services: place the photo in the empty space between the name and the description
  const serviceAnchor = (row, bw, bh) => {
    const nameRight = Math.max(...$$('.svc__name').map(n => n.getBoundingClientRect().right));
    const text = $('.svc__text', row).getBoundingClientRect();
    const r = row.getBoundingClientRect();
    const xMax = text.left - bw - 32;
    if (xMax < nameRight + 24) return { hide: true };   // no free space on this screen width
    const yMid = r.top + r.height / 2 - bh / 2;
    return { x: Math.max(nameRight + 24, xMax - 40), y: Math.min(Math.max(yMid, 12), innerHeight - bh - 12) };
  };

  /* ---------- Portfolio: filters, grid/list, hover slideshows ---------- */
  function portfolio() {
    const grid = $('[data-pgrid]'), list = $('[data-plist]');
    if (!grid) return;
    const cards = $$('.pcard', grid), rows = $$('tbody tr', list), results = $('[data-results]');
    const vt = fn => {
      if (!document.startViewTransition || !motion) return fn();
      const t = document.startViewTransition(fn);
      t.ready.catch(() => {}); t.finished.catch(() => {});
    };
    $$('[data-filter]').forEach(btn => btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      vt(() => {
        [...cards, ...rows].forEach(el => (el.hidden = f !== 'all' && el.dataset.cat !== f));
        $$('[data-filter]').forEach(b => b.setAttribute('aria-pressed', b === btn));
        const n = cards.filter(c => !c.hidden).length;
        results.textContent = `Showing ${n} project${n === 1 ? '' : 's'}`;
      });
      setTimeout(() => window.ScrollTrigger?.refresh(), 700);
    }));
    $$('[data-view]').forEach(btn => btn.addEventListener('click', () => {
      vt(() => {
        grid.hidden = btn.dataset.view !== 'grid';
        list.hidden = btn.dataset.view !== 'list';
        $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b === btn));
      });
      setTimeout(() => window.ScrollTrigger?.refresh(), 700);
    }));
    follower($('tbody', list), 'tr', $('[data-list-preview]'));

    if (!fine) return;
    cards.forEach(card => {
      const media = $('[data-cycle]', card);
      const srcs = media.dataset.cycle.split(',').filter(Boolean);
      let timer = 0, i = -1, imgs = null;
      card.addEventListener('pointerenter', () => {
        if (!imgs) imgs = srcs.map(src => { const im = new Image(); im.src = src; im.alt = ''; im.className = 'cyc'; media.append(im); return im; });
        const step = () => { imgs.forEach(im => im.classList.remove('on')); i = (i + 1) % (imgs.length + 1); if (i < imgs.length) imgs[i].classList.add('on'); };
        timer = setInterval(step, 850); step();
      });
      card.addEventListener('pointerleave', () => { clearInterval(timer); i = -1; imgs?.forEach(im => im.classList.remove('on')); });
    });
  }

  /* ---------- Project page: cover parallax + lightbox ---------- */
  function project() {
    const cover = $('[data-pj-cover] img');
    if (cover && motion) {
      gsap.fromTo(cover, { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: cover.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    }
    const lb = $('[data-lb]');
    if (!lb) return;
    const btns = $$('[data-lightbox]'), lbImg = $('[data-lb-img]');
    let cur = 0, opener = null;
    const show = i => {
      cur = (i + btns.length) % btns.length;
      const src = $('img', btns[cur]);
      lbImg.src = src.currentSrc || src.src;
      lbImg.srcset = src.srcset; lbImg.sizes = '100vw';
      lbImg.alt = src.alt;
      $('[data-lb-count]').textContent = `${String(cur + 1).padStart(2, '0')} / ${String(btns.length).padStart(2, '0')}`;
      $('[data-lb-alt]').textContent = src.alt;
      if (motion) gsap.fromTo(lbImg, { opacity: 0, scale: .97 }, { opacity: 1, scale: 1, duration: .6, ease: 'expo.out' });
    };
    btns.forEach((b, i) => b.addEventListener('click', () => { opener = b; show(i); lb.showModal(); lenis?.stop(); }));
    const close = () => { lb.close(); };
    lb.addEventListener('close', () => { lenis?.start(); opener?.focus({ preventScroll: true }); });
    $('[data-lb-close]').addEventListener('click', close);
    $('[data-lb-prev]').addEventListener('click', () => show(cur - 1));
    $('[data-lb-next]').addEventListener('click', () => show(cur + 1));
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
    let sx = null;
    lb.addEventListener('touchstart', e => (sx = e.touches[0].clientX), { passive: true });
    lb.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); sx = null; });
  }

  if (page === 'home') { homeHero(); homeRail(); follower($('[data-services]'), '.svc', $('[data-svc-preview]'), serviceAnchor); }
  if (page === 'portfolio') portfolio();
  if (page === 'project') project();
  if (motion) {
    addEventListener('load', () => ScrollTrigger.refresh());
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
  }
})();
