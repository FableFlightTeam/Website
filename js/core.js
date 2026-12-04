(() => {
  'use strict';

  const d = document;
  const h = d.documentElement;
  const $ = (s, r = d) => r.querySelector(s);
  const $$ = (s, r = d) => Array.from(r.querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  const pages = [];
  const FF = (window.FF = { $, $$, reduced, finePointer, lenis: null, page: (fn) => pages.push(fn), scrollTo: () => {} });

  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (!hasGsap) h.classList.remove('motion');
  else {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  if ('scrollRestoration' in history && location.hash) history.scrollRestoration = 'manual';

  if (hasGsap && !reduced && typeof window.Lenis !== 'undefined') {
    const lenis = new Lenis({ lerp: 0.1, autoRaf: false });
    FF.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const marginOf = (el) => parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  const yOf = (el) => Math.round(el.getBoundingClientRect().top + scrollY - marginOf(el));

  FF.scrollTo = (target, opts = {}) => {
    const y = typeof target === 'number' ? target : yOf(target);
    if (FF.lenis) FF.lenis.scrollTo(y, { duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4), ...opts });
    else scrollTo({ top: y, behavior: reduced || opts.immediate ? 'auto' : 'smooth' });
  };

  const norm = (p) => p.replace(/\/index(\.html)?$/, '/').replace(/\.html$/, '').replace(/\/+$/, '') || '/';
  const byHash = (hash) => {
    if (!hash || hash.length < 2) return null;
    try { return d.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) { return null; }
  };

  // same page hash links scroll through lenis
  d.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || norm(url.pathname) !== norm(location.pathname) || !url.hash) return;
    const t = byHash(url.hash);
    if (!t) return;
    e.preventDefault();
    closeMenu();
    FF.scrollTo(t.id === 'top' ? 0 : t);
    history.replaceState(null, '', url.hash);
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
  });

  const nav = $('#nav');
  let lastY = scrollY;
  let travel = 0;
  const onScroll = () => {
    const y = FF.lenis ? FF.lenis.scroll : scrollY;
    const dy = y - lastY;
    lastY = y;
    nav.classList.toggle('is-solid', y > 40);
    if (h.classList.contains('menu-open') || nav.contains(d.activeElement)) return;
    // count distance in one direction so smooth scroll tails don't flicker it
    if (dy && Math.sign(dy) !== Math.sign(travel)) travel = 0;
    travel += dy;
    if (y < innerHeight * 0.5) nav.classList.remove('is-hidden');
    else if (travel > 12) nav.classList.add('is-hidden');
    else if (travel < -80) nav.classList.remove('is-hidden');
  };
  if (FF.lenis) FF.lenis.on('scroll', onScroll);
  else addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  nav.addEventListener('focusin', () => nav.classList.remove('is-hidden'));

  const menu = $('#menu');
  const toggle = $('.nav__toggle');

  function openMenu() {
    menu.hidden = false;
    h.classList.add('menu-open');
    toggle.setAttribute('aria-expanded', 'true');
    if (FF.lenis) FF.lenis.stop();
    if (hasGsap && !reduced) gsap.fromTo(menu, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: 'power2.out' });
    const first = $('a', menu);
    if (first) first.focus();
  }
  function closeMenu() {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    h.classList.remove('menu-open');
    toggle.setAttribute('aria-expanded', 'false');
    if (FF.lenis) FF.lenis.start();
  }
  if (menu && toggle) {
    toggle.addEventListener('click', () => (menu.hidden ? openMenu() : (closeMenu(), toggle.focus())));
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { closeMenu(); toggle.focus(); } });
    addEventListener('resize', () => { if (innerWidth > 900) closeMenu(); });
  }

  $$('[data-top]').forEach((b) => b.addEventListener('click', () => {
    FF.scrollTo(0);
    const logo = $('.logo');
    if (logo) logo.focus({ preventScroll: true });
  }));

  function setupStrips() {
    const wrap = $('.strips');
    if (!wrap) return;
    const tweens = $$('.strip', wrap).map((strip, i) => {
      const track = $('.strip__track', strip);
      const group = $('.strip__group', strip);
      const w = group.offsetWidth;
      // repeat the group so the loop never shows its end
      while (track.children.length * w < strip.offsetWidth + w) track.append(group.cloneNode(true));
      if (!hasGsap || reduced) return null;
      const [from, to] = i % 2 ? [-w, 0] : [0, -w];
      return gsap.fromTo(track, { x: from }, { x: to, duration: w / 70, ease: 'none', repeat: -1, paused: true });
    }).filter(Boolean);
    if (!tweens.length) return;

    let boost = 0;
    const st = ScrollTrigger.create({
      trigger: wrap,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (s) => tweens.forEach((t) => (s.isActive ? t.play() : t.pause())),
      onUpdate: (s) => { boost = Math.min(Math.abs(s.getVelocity()) / 250, 6); },
    });
    if (st.isActive) tweens.forEach((t) => t.play());
    // scrolling speeds the strips up, then they ease back
    gsap.ticker.add(() => {
      if (boost < 0.01) return;
      boost *= 0.93;
      tweens.forEach((t) => t.timeScale(1 + boost));
    });
  }

  async function start() {
    if (d.fonts && d.fonts.ready) await Promise.race([d.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
    pages.forEach((fn) => { try { fn(FF); } catch (err) { console.error(err); } });
    setupStrips();
    if (!hasGsap) return;

    $$('.nav__links a[href*="#"]').forEach((a) => {
      const url = new URL(a.href, location.href);
      const target = norm(url.pathname) === norm(location.pathname) && byHash(url.hash);
      if (!target) return;
      ScrollTrigger.create({ trigger: target, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => a.classList.toggle('is-current', s.isActive) });
    });

    ScrollTrigger.refresh();
    const target = byHash(location.hash);
    if (target && target.id !== 'top') {
      if (FF.lenis) { FF.lenis.resize(); FF.lenis.scrollTo(yOf(target), { immediate: true, force: true }); }
      else scrollTo(0, yOf(target));
      ScrollTrigger.update();
    }
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start);
  else start();
})();
