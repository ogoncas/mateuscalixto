document.addEventListener('DOMContentLoaded', () => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const burger = $('#hamburger'), nav = $('#nav'), header = $('#header');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Menu mobile */
  const setMenu = open => {
    burger.classList.toggle('active', open);
    nav.classList.toggle('active', open);
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    if (open) $('a', nav).focus();
  };
  const isOpen = () => nav.classList.contains('active');
  burger.addEventListener('click', () => setMenu(!isOpen()));
  $$('a', nav).forEach(a => a.addEventListener('click', () => isOpen() && setMenu(false)));
  $('#scrim').addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen()) { setMenu(false); burger.focus(); }
  });
  matchMedia('(min-width: 769px)').addEventListener('change', e => e.matches && setMenu(false));

  /* 2. Header com blur ao rolar */
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    header.classList.toggle('scrolled', scrollY > 50);
  };
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* 3. Reveal (IntersectionObserver) */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('active'); io.unobserve(en.target); }
    }), { threshold: 0.12 });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add('active'));

  /* 4. Link ativo */
  const links = $$('.nav-link');
  const spy = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    links.forEach(l => {
      const on = l.getAttribute('href') === '#' + en.target.id;
      l.classList.toggle('active-link', on);
      on ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current');
    });
  }), { rootMargin: '-40% 0px -55% 0px' });
  $$('main section[id]').forEach(s => spy.observe(s));

  /* 5. Parallax do hero (só desktop com mouse, respeita reduced motion) */
  const hero = $('.hero'), card = $('.code-card'), glow = $('.hero-bg-glow');
  if (card && matchMedia('(hover: hover) and (min-width: 1025px)').matches && !reduce) {
    let raf = 0, x = 0, y = 0;
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      x = (e.clientX - r.left) / r.width - 0.5;
      y = (e.clientY - r.top) / r.height - 0.5;
      raf = raf || requestAnimationFrame(() => {
        raf = 0;
        card.style.transform = `perspective(1000px) rotateX(${-y * 14}deg) rotateY(${x * 14}deg)`;
        glow.style.transform = `translate(${x * 60}px, ${y * 60}px)`;
      });
    });
    hero.addEventListener('pointerleave', () => { card.style.transform = ''; glow.style.transform = ''; });
  }

  /* 6. Ano do rodapé */
  $('#year').textContent = new Date().getFullYear();
});
