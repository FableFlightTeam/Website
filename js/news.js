FF.page(({ $, $$, reduced }) => {
  if (typeof window.gsap === 'undefined' || reduced) return;

  const title = $('.news-hero__title');
  if (title) {
    const split = SplitText.create(title, { type: 'chars', mask: 'chars' });
    gsap.from(split.chars, { yPercent: 110, duration: 1.1, stagger: 0.04, ease: 'expo.out' });
  }

  const media = $('.feat__media');
  if (media) {
    gsap.fromTo(media, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.feat', start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  const crew = $('.crew');
  if (crew) {
    gsap.from($$('li', crew), { autoAlpha: 0, y: 16, duration: 0.8, stagger: 0.03, ease: 'expo.out', scrollTrigger: { trigger: crew, start: 'top 85%' } });
  }

  // details can't animate height natively, so take over the toggle
  $$('details.post').forEach((post) => {
    const summary = $('summary', post);
    const body = $('.post__body', post);
    summary.addEventListener('click', (e) => {
      e.preventDefault();
      if (post.dataset.busy) return;
      post.dataset.busy = '1';
      const done = () => { delete post.dataset.busy; body.style.height = ''; ScrollTrigger.refresh(); };
      if (post.open) {
        gsap.fromTo(body, { height: body.offsetHeight }, { height: 0, duration: 0.45, ease: 'power3.inOut', onComplete: () => { post.open = false; done(); } });
      } else {
        post.open = true;
        gsap.fromTo(body, { height: 0 }, { height: body.scrollHeight, duration: 0.55, ease: 'power3.out', onComplete: done });
        gsap.from($$('li', body), { autoAlpha: 0, y: 8, duration: 0.4, stagger: 0.03, ease: 'power2.out', delay: 0.1 });
      }
    });
  });
});
