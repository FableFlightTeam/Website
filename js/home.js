FF.page(({ $, $$, reduced, finePointer }) => {
  const d = document;
  const hasGsap = typeof window.gsap !== 'undefined';
  const SVG = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs = {}) => {
    const el = d.createElementNS(SVG, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  };
  const rng = (seed) => () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = (r) => Math.sqrt(-2 * Math.log(r() || 1e-6)) * Math.cos(2 * Math.PI * r());
  const fmt = (n) => Math.round(n).toLocaleString('en-US');

  const hero = $('.hero');
  if (hero) {
    const tape = $('.hud__tape', hero);
    const track = $('.hud__track', hero);
    const pitchG = $('.hud__pitch', hero);
    const bankG = $('.hud__bank', hero);
    const out = { hdg: $('[data-hud="hdg"]', hero), alt: $('[data-hud="alt"]', hero), spd: $('[data-hud="spd"]', hero) };

    const PX = 7;
    const card = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
    let html = '';
    for (let deg = 0; deg <= 720; deg += 5) {
      const n = deg % 360;
      const major = n % 30 === 0;
      html += `<span class="${major ? 'maj' : ''}" style="left:${deg * PX}px">${major ? `<b>${card[n] || String(n / 10).padStart(2, '0')}</b>` : ''}</span>`;
    }
    track.innerHTML = html;

    const K = 7;
    pitchG.append(svgEl('path', { d: 'M-190 0H-34M34 0H190' }));
    [-20, -15, -10, -5, 5, 10, 15, 20].forEach((p) => {
      const y = -p * K;
      const tick = p > 0 ? 6 : -6;
      pitchG.append(svgEl('path', { d: `M-74 ${y + tick}V${y}H-30M74 ${y + tick}V${y}H30`, 'stroke-dasharray': p > 0 ? '' : '7 5', opacity: p % 10 === 0 ? 0.95 : 0.55 }));
      if (p % 10 === 0) {
        [-96, 96].forEach((x) => {
          const t = svgEl('text', { x, y: y + 3.5, 'text-anchor': 'middle', stroke: 'none' });
          t.textContent = Math.abs(p);
          pitchG.append(t);
        });
      }
    });
    [-30, -20, -10, 10, 20, 30].forEach((a) => {
      const r = (a * Math.PI) / 180;
      const len = Math.abs(a) === 30 ? 12 : 7;
      bankG.append(svgEl('line', { x1: 152 * Math.sin(r), y1: -152 * Math.cos(r), x2: (152 + len) * Math.sin(r), y2: -(152 + len) * Math.cos(r), opacity: 0.8 }));
    });

    const target = { roll: 0, pitch: 0, drift: 0 };
    const state = { roll: 0, pitch: 0, drift: 0 };
    let last = {};
    if (finePointer && !reduced) {
      addEventListener('pointermove', (e) => {
        const nx = e.clientX / innerWidth - 0.5;
        target.roll = nx * -16;
        target.pitch = (e.clientY / innerHeight - 0.5) * -6;
        target.drift = nx * 8;
      }, { passive: true });
    }

    const render = () => {
      const t = hasGsap ? gsap.ticker.time : 0;
      const y = scrollY;
      const k = reduced ? 1 : 0.06;
      for (const key in state) state[key] += (target[key] - state[key]) * k;
      const roll = state.roll + (reduced ? 0 : Math.sin(t * 0.7) * 1.6 + Math.sin(t * 0.23) * 1.1);
      const pitch = state.pitch + Math.min(y / 70, 14) + (reduced ? 0 : Math.sin(t * 0.45) * 0.6);
      pitchG.setAttribute('transform', `rotate(${roll.toFixed(2)}) translate(0 ${(pitch * K).toFixed(1)})`);
      bankG.setAttribute('transform', `rotate(${roll.toFixed(2)})`);
      const n = (((274 + y / 12 + state.drift) % 360) + 360) % 360;
      track.style.transform = `translate3d(${(tape.clientWidth / 2 - (n + 360) * PX).toFixed(1)}px,0,0)`;
      const vals = { hdg: String(Math.round(n) % 360).padStart(3, '0'), alt: fmt(11800 + y * 6), spd: String(Math.round(312 + y / 18)) };
      for (const key in vals) if (vals[key] !== last[key]) out[key].textContent = vals[key];
      last = vals;
    };

    if (!hasGsap || reduced) render();
    else {
      ScrollTrigger.create({ trigger: hero, start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? gsap.ticker.add(render) : gsap.ticker.remove(render)) });
      gsap.ticker.add(render);

      gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })
        .to($('.hero__media', hero), { yPercent: 18, scale: 1.08, ease: 'none' }, 0)
        .to($('.hero__content', hero), { yPercent: -16, autoAlpha: 0, ease: 'power1.in' }, 0)
        .to($('.hud', hero), { autoAlpha: 0, ease: 'none' }, 0);

      const title = $('.hero__title', hero);
      const split = SplitText.create(title, { type: 'lines,chars', mask: 'lines' });
      split.masks.forEach((m) => m.classList.add('split-mask'));
      gsap.set(title, { visibility: 'visible', animation: 'none' });
      gsap.timeline()
        .fromTo($('.hero__img', hero), { scale: 1.18 }, { scale: 1, duration: 2.4, ease: 'expo.out' }, 0)
        .from(split.chars, { yPercent: 112, duration: 1.2, stagger: 0.022, ease: 'expo.out' }, 0.05)
        .from('[data-hero-foot]', { autoAlpha: 0, y: 16, duration: 1, ease: 'expo.out' }, 0.5)
        .from($('.hud', hero), { autoAlpha: 0, duration: 1.4, ease: 'power2.out' }, 0.4);
    }
  }

  const stage = $('.flights__stage');
  if (stage && hasGsap && !reduced) {
    const scenes = $$('.scene', stage);
    const media = scenes.map((s) => $('.scene__media', s));
    const words = scenes.map((s) => {
      const sp = SplitText.create($('h2', s), { type: 'words', mask: 'words' });
      sp.masks.forEach((m) => m.classList.add('split-mask'));
      return sp.words;
    });
    const copy = scenes.map((s) => $('.scene__cap p', s));
    const rail = $$('.rail button', stage);
    const digits = $('.flights__digits-col', stage);
    const bar = $('.flights__progress i', stage);

    const HOLD = 0.35;
    const GAP = 1.5;
    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    tl.to({}, { duration: HOLD });
    scenes.forEach((s, i) => {
      if (!i) return;
      const at = HOLD + (i - 1) * GAP;
      tl.to(words[i - 1], { yPercent: -110, duration: 0.4, stagger: 0.03, ease: 'power2.in' }, at)
        .to(copy[i - 1], { autoAlpha: 0, y: -16, duration: 0.3, ease: 'power2.in' }, at)
        .fromTo(s, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power3.inOut' }, at + 0.1)
        .fromTo(media[i], { xPercent: 16, scale: 1.2 }, { xPercent: 0, scale: 1, duration: 1.2, ease: 'power3.inOut' }, at + 0.1)
        .to(media[i - 1], { xPercent: -12, scale: 1.04, duration: 1.1, ease: 'power3.inOut' }, at + 0.1)
        .from(words[i], { yPercent: 112, duration: 0.5, stagger: 0.05, ease: 'power3.out' }, at + 0.65)
        .from(copy[i], { autoAlpha: 0, y: 20, duration: 0.45, ease: 'power2.out' }, at + 0.75)
        .addLabel('s' + i, at + 0.55);
    });
    tl.to({}, { duration: 0.45 });

    let current = 0;
    tl.eventCallback('onUpdate', () => {
      const t = tl.time();
      let idx = 0;
      for (let i = 1; i < scenes.length; i++) if (t >= tl.labels['s' + i]) idx = i;
      bar.style.transform = `scaleX(${tl.progress().toFixed(4)})`;
      if (idx === current) return;
      current = idx;
      rail.forEach((b, k) => (k === idx ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
      gsap.to(digits, { yPercent: -25 * idx, duration: 0.6, ease: 'power3.inOut', overwrite: true });
    });

    const st = ScrollTrigger.create({
      trigger: stage,
      start: 'top top',
      end: () => '+=' + Math.round(innerHeight * (scenes.length - 1) * 1.2),
      pin: true,
      scrub: 0.8,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      animation: tl,
    });
    rail.forEach((b, i) => b.addEventListener('click', () => {
      const t = i ? tl.labels['s' + i] + 0.6 : 0;
      FF.scrollTo(Math.round(st.start + (st.end - st.start) * (t / tl.duration())), { duration: 1.6 });
    }));
  }

  const lens = $('.lens');
  if (lens) setupLens(lens);

  function setupLens(lens) {
    const img = $('picture img', lens);
    const layers = $$('.layer');
    const modes = layers.map((l) => l.dataset.mode);
    const nameEl = $('.lens__name', lens);
    const srcEl = $('.lens__src', lens);
    const fx = {
      terrain: $('.fx--terrain', lens),
      tiles: $('.fx--tiles', lens),
      roads: $('.fx--roads', lens),
      night: $('.fx--night', lens),
      weather: $('.fx--weather', lens),
    };
    let mode = null;
    let size = { w: 0, h: 0 };
    let inView = false;
    const dpr = Math.min(devicePixelRatio || 1, 2);

    const canvasFor = (host) => {
      let c = $('canvas', host);
      if (!c) { c = d.createElement('canvas'); host.append(c); }
      c.width = Math.round(size.w * dpr);
      c.height = Math.round(size.h * dpr);
      const ctx = c.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return ctx;
    };

    // contour lines traced from the photo brightness (marching squares)
    function drawTerrain() {
      if (!img.naturalWidth) return;
      const W = 200;
      const H = Math.round((W * img.naturalHeight) / img.naturalWidth);
      const c = d.createElement('canvas');
      c.width = W; c.height = H;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, W, H);
      let px;
      try { px = x.getImageData(0, 0, W, H).data; } catch (e) { return; }
      let g = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) g[i] = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255;
      for (let pass = 0; pass < 3; pass++) {
        const o = new Float32Array(W * H);
        for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
          let s = 0, n = 0;
          for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
            const X = xx + dx, Y = yy + dy;
            if (X >= 0 && Y >= 0 && X < W && Y < H) { s += g[Y * W + X]; n++; }
          }
          o[yy * W + xx] = s / n;
        }
        g = o;
      }
      const ctx = canvasFor(fx.terrain);
      ctx.clearRect(0, 0, size.w, size.h);
      const s = Math.max(size.w / W, size.h / H) * 1.04;
      const ox = (size.w - W * s) * 0.32;
      const oy = (size.h - H * s) * 0.5;
      const P = (a, b) => [ox + a * s, oy + b * s];
      const LEVELS = 16;
      for (let li = 1; li < LEVELS; li++) {
        const L = li / LEVELS;
        const major = li % 4 === 0;
        ctx.beginPath();
        for (let yy = 0; yy < H - 1; yy++) for (let xx = 0; xx < W - 1; xx++) {
          const a = g[yy * W + xx], b = g[yy * W + xx + 1], c2 = g[(yy + 1) * W + xx + 1], e = g[(yy + 1) * W + xx];
          const k = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c2 > L ? 2 : 0) | (e > L ? 1 : 0);
          if (k === 0 || k === 15) continue;
          const T = () => P(xx + (L - a) / (b - a), yy);
          const R = () => P(xx + 1, yy + (L - b) / (c2 - b));
          const B = () => P(xx + (L - e) / (c2 - e), yy + 1);
          const Lf = () => P(xx, yy + (L - a) / (e - a));
          const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
          switch (k) {
            case 1: case 14: seg(Lf(), B()); break;
            case 2: case 13: seg(B(), R()); break;
            case 3: case 12: seg(Lf(), R()); break;
            case 4: case 11: seg(T(), R()); break;
            case 6: case 9: seg(T(), B()); break;
            case 7: case 8: seg(Lf(), T()); break;
            case 5: seg(Lf(), T()); seg(B(), R()); break;
            case 10: seg(T(), R()); seg(Lf(), B()); break;
          }
        }
        ctx.strokeStyle = major ? 'rgba(239,181,130,.95)' : 'rgba(239,181,130,.42)';
        ctx.lineWidth = major ? 1.2 : 0.7;
        ctx.stroke();
      }
    }

    let tileCells = [];
    function buildTiles() {
      const cols = size.w < 500 ? 5 : 7;
      const rows = Math.max(3, Math.round((cols * size.h) / size.w));
      fx.tiles.style.setProperty('--cols', cols);
      fx.tiles.innerHTML = '<i><b></b></i>'.repeat(cols * rows);
      tileCells = $$('b', fx.tiles);
    }
    function playTiles() {
      if (!hasGsap || reduced) { tileCells.forEach((c) => (c.style.opacity = 0)); return; }
      gsap.fromTo(tileCells, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.35, ease: 'power1.out', stagger: { amount: 1.1, from: 'random' }, overwrite: true });
    }

    function buildRoads() {
      const r = rng(7);
      const { w, h } = size;
      const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: 'none' });
      for (let i = 0; i < 11; i++) {
        let x = r() < 0.5 ? -10 : w + 10;
        let y = h * (0.35 + r() * 0.62);
        let a = x < 0 ? -0.25 + r() * 0.5 : Math.PI - 0.25 + r() * 0.5;
        let path = `M${x.toFixed(1)} ${y.toFixed(1)}`;
        const step = Math.max(w, h) / 34;
        for (let k = 0; k < 46; k++) {
          a += (r() - 0.5) * 0.42;
          x += Math.cos(a) * step;
          y += Math.sin(a) * step * 0.6;
          path += `L${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        svg.append(svgEl('path', { d: path, pathLength: 1, 'stroke-width': i < 4 ? 1.6 : 0.8, opacity: i < 4 ? 0.95 : 0.6 }));
      }
      for (let c = 0; c < 4; c++) {
        const cx = w * (0.15 + r() * 0.7);
        const cy = h * (0.55 + r() * 0.38);
        for (let k = 0; k < 26; k++) {
          svg.append(svgEl('rect', {
            x: (cx + gauss(r) * w * 0.05).toFixed(1), y: (cy + gauss(r) * h * 0.03).toFixed(1),
            width: (2 + r() * 5).toFixed(1), height: (2 + r() * 5).toFixed(1),
          }));
        }
      }
      fx.roads.replaceChildren(svg);
    }
    function playRoads() {
      if (!hasGsap || reduced) return;
      gsap.fromTo($$('path', fx.roads), { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.8, stagger: 0.07, ease: 'power2.out', overwrite: true });
      gsap.fromTo($$('rect', fx.roads), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: { amount: 1.2, from: 'random' }, delay: 0.4, overwrite: true });
    }

    function drawNight() {
      const r = rng(21);
      const ctx = canvasFor(fx.night);
      const { w, h } = size;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (let c = 0; c < 9; c++) {
        const cx = w * (0.06 + r() * 0.88);
        const cy = h * (0.5 + r() * 0.45);
        const sx = w * (0.02 + r() * 0.06);
        const sy = sx * 0.45;
        const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, sx * 2.6);
        glow.addColorStop(0, 'rgba(255,170,90,.22)');
        glow.addColorStop(1, 'rgba(255,170,90,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(cx - sx * 3, cy - sx * 3, sx * 6, sx * 6);
        const n = 30 + Math.floor(r() * 90);
        for (let k = 0; k < n; k++) {
          ctx.fillStyle = `rgba(255,${190 + Math.floor(r() * 50)},${110 + Math.floor(r() * 60)},${0.55 + r() * 0.45})`;
          ctx.beginPath();
          ctx.arc(cx + gauss(r) * sx, cy + gauss(r) * sy, 0.5 + r() * 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    let flakes = [];
    let snowCtx = null;
    let snowing = false;
    const blips = [];
    function buildWeather() {
      const r = rng(3);
      snowCtx = canvasFor(fx.weather);
      flakes = Array.from({ length: Math.round((size.w * size.h) / 2600) }, () => ({ x: r() * size.w, y: r() * size.h, r: 0.5 + r() * 1.8, v: 18 + r() * 40, s: r() * 6.28 }));
      if (!blips.length && hasGsap) {
        [['+12', 0.24, 18], ['−04', 0.46, 26], ['+31', 0.68, 22]].forEach(([txt, y, dur], i) => {
          const b = d.createElement('span');
          b.className = 'blip';
          b.textContent = txt;
          b.style.top = y * 100 + '%';
          fx.weather.append(b);
          blips.push(gsap.fromTo(b, { left: i % 2 ? '108%' : '-8%' }, { left: i % 2 ? '-8%' : '108%', duration: dur, ease: 'none', repeat: -1, paused: true, delay: -dur * (0.2 + i * 0.25) }));
        });
      }
    }
    let lastT = 0;
    function snow() {
      const t = gsap.ticker.time;
      const dt = Math.min(t - lastT, 0.05);
      lastT = t;
      const { w, h } = size;
      snowCtx.clearRect(0, 0, w, h);
      snowCtx.fillStyle = 'rgba(245,244,240,.85)';
      snowCtx.beginPath();
      for (const f of flakes) {
        f.y += f.v * dt;
        f.x += Math.sin(t + f.s) * 12 * dt - 14 * dt;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * (w + 40); }
        if (f.x < -4) f.x = w + 4;
        snowCtx.moveTo(f.x + f.r, f.y);
        snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      }
      snowCtx.fill();
    }
    function weather(on) {
      on = on && inView && hasGsap && !reduced;
      if (on === snowing) return;
      snowing = on;
      blips.forEach((b) => (on ? b.play() : b.pause()));
      if (on) { lastT = gsap.ticker.time; gsap.ticker.add(snow); } else gsap.ticker.remove(snow);
    }

    function build() {
      const r = lens.getBoundingClientRect();
      if (!r.width || (Math.abs(r.width - size.w) < 2 && Math.abs(r.height - size.h) < 2)) return;
      size = { w: r.width, h: r.height };
      drawTerrain();
      buildTiles();
      buildRoads();
      drawNight();
      buildWeather();
      if (mode === 'imagery') tileCells.forEach((c) => (c.style.opacity = 0));
    }

    const setMode = (i) => {
      const m = modes[i];
      if (!m || m === mode) return;
      mode = m;
      lens.dataset.mode = m;
      layers.forEach((l, k) => l.classList.toggle('is-active', k === i));
      nameEl.textContent = $('h3', layers[i]).textContent;
      srcEl.textContent = layers[i].dataset.src;
      if (m === 'imagery') playTiles();
      if (m === 'roads') playRoads();
      weather(m === 'weather');
    };

    const init = () => {
      build();
      setMode(0);
      new ResizeObserver(() => { clearTimeout(init.t); init.t = setTimeout(build, 200); }).observe(lens);
    };
    if (img.complete && img.naturalWidth) init();
    else { img.loading = 'eager'; img.addEventListener('load', init, { once: true }); }

    if (hasGsap) {
      ScrollTrigger.create({ trigger: '.layers', start: 'top bottom', end: 'bottom top', onToggle: (s) => { inView = s.isActive; weather(mode === 'weather'); } });
      layers.forEach((l, i) => ScrollTrigger.create({ trigger: l, start: 'top 62%', end: 'bottom 62%', onToggle: (s) => s.isActive && setMode(i) }));
    }
    if (finePointer) layers.forEach((l, i) => l.addEventListener('pointerenter', () => setMode(i)));
  }

  const roster = $('.roster');
  if (roster) {
    const radios = $$('[role="radio"]', roster);
    const plane = $('.stage__plane');
    const img = $('[data-stage-img]');
    const nameEl = $('[data-stage-name]');
    const catEl = $('[data-stage-cat]');
    const noteEl = $('[data-stage-note]');
    const src = (b) => `/assets/aircraft/${b.dataset.ac}.webp`;
    let current = radios.find((b) => b.getAttribute('aria-checked') === 'true') || radios[0];
    let busy = null;

    radios.forEach((b) => b.setAttribute('tabindex', b === current ? '0' : '-1'));

    // preload the renders once the hangar is near
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      radios.forEach((b) => { const i = new Image(); i.src = src(b); });
      io.disconnect();
    }, { rootMargin: '600px 0px' });
    io.observe(roster);

    const show = (b) => {
      img.src = src(b);
      nameEl.textContent = b.textContent.trim();
      catEl.textContent = $('h3', b.closest('.roster__group')).textContent;
      noteEl.textContent = b.dataset.note || '';
    };

    const select = (b, focus) => {
      if (focus) b.focus();
      if (b === current) return;
      current.setAttribute('aria-checked', 'false');
      current.setAttribute('tabindex', '-1');
      b.setAttribute('aria-checked', 'true');
      b.setAttribute('tabindex', '0');
      current = b;
      if (!hasGsap || reduced) return show(b);
      if (busy) busy.kill();
      const next = new Image();
      next.src = src(b);
      busy = gsap.timeline()
        .to(img, { xPercent: -14, autoAlpha: 0, duration: 0.28, ease: 'power2.in' })
        .add(() => {
          const go = () => {
            show(b);
            gsap.fromTo(img, { xPercent: 18, yPercent: 4, rotation: -2, autoAlpha: 0 }, { xPercent: 0, yPercent: 0, rotation: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out' });
          };
          (next.decode ? next.decode() : Promise.resolve()).then(go, go);
        });
    };

    radios.forEach((b) => b.addEventListener('click', () => select(b)));
    roster.addEventListener('keydown', (e) => {
      const i = radios.indexOf(d.activeElement);
      if (i < 0) return;
      const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      let n = null;
      if (e.key in keys) n = (i + keys[e.key] + radios.length) % radios.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = radios.length - 1;
      if (n === null) return;
      e.preventDefault();
      select(radios[n], true);
    });

    if (hasGsap && !reduced) gsap.to(plane, { y: -8, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }

  const files = $$('.files li');
  const detectSystem = async () => {
    const ua = navigator.userAgent;
    const uad = navigator.userAgentData;
    if ((uad && uad.mobile) || /android|iphone|ipad|ipod/i.test(ua)) return null;
    const p = ((uad && uad.platform) || navigator.platform || '') + ' ' + ua;
    const os = /win/i.test(p) ? 'windows' : /mac/i.test(p) ? 'mac' : /linux|x11|cros/i.test(p) ? 'linux' : null;
    if (!os) return null;
    let arch = os === 'mac' ? 'arm64' : 'x86_64';
    if (uad && uad.getHighEntropyValues) {
      try {
        const v = await uad.getHighEntropyValues(['architecture']);
        if (v.architecture === 'arm') arch = 'arm64';
        else if (v.architecture === 'x86') arch = 'x86_64';
      } catch (e) {}
    } else if (/aarch64|arm64/i.test(ua)) arch = 'arm64';
    return { os, arch };
  };

  if (files.length) {
    detectSystem().then((sys) => {
      if (!sys) return;
      const match = files.filter((li) => li.dataset.os === sys.os && li.dataset.arch === sys.arch);
      const li = match.find((m) => m.hasAttribute('data-primary')) || match[0];
      if (!li) return;
      li.classList.add('is-yours');
      const a = $('a', li);
      const btn = $('[data-download]');
      if (!btn) return;
      btn.href = a.href;
      $('[data-download-label]', btn).textContent = `Download for ${$('b', li).textContent}`;
      $('[data-download-meta]', btn).textContent = `v1.2.0 · ${$('.tnum', li).textContent}`;
    });
  }

  const copy = $('#copy');
  if (copy) {
    const status = $('#copy-status');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('#cmd').textContent.trim());
        copy.textContent = 'Copied';
        status.textContent = 'Commands copied to the clipboard.';
      } catch (e) {
        copy.textContent = 'Select the text to copy';
      }
      setTimeout(() => { copy.textContent = 'Copy'; status.textContent = ''; }, 2000);
    });
  }
});
