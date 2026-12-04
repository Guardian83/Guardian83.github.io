import { countdownParts } from './countdown.js';

for (const clock of document.querySelectorAll('[data-countdown]')) {
  const values = Array.from(clock.querySelectorAll('[data-value]'));
  const deadline = Number(clock.dataset.countdown);
  const numbers = new Intl.NumberFormat(document.documentElement.lang, {
    minimumIntegerDigits: 2,
    useGrouping: false,
  });
  const status = clock.querySelector('[data-countdown-status]');
  let timer;
  function tick() {
    const parts = countdownParts(deadline);
    parts.forEach((value, index) => {
      values[index].textContent = numbers.format(value);
    });
    if (parts.every((value) => value === 0)) {
      status.textContent = clock.dataset.closed;
      clearInterval(timer);
    }
  }
  timer = setInterval(tick, 1000);
  tick();
}

for (const carousel of document.querySelectorAll('.jury-carousel')) {
  const rail = carousel.querySelector('.jury-rail');
  for (const control of carousel.querySelectorAll('[data-jury-step]')) {
    control.hidden = false;
    control.addEventListener('click', () => {
      const rtl = getComputedStyle(rail).direction === 'rtl';
      const card = rail.firstElementChild;
      rail.scrollBy({
        left: Number(control.dataset.juryStep) * (rtl ? -1 : 1) * (card.offsetWidth + 18),
      });
    });
  }
}

for (const watch of document.querySelectorAll('[data-watch-film]')) {
  watch.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const film = watch.closest('.home-film');
    const launch = film.querySelector('[data-play]:not([hidden]), [data-vimeo]');
    if (launch) {
      event.preventDefault();
      launch.click();
    } else {
      const video = film.querySelector('video');
      if (video) {
        event.preventDefault();
        video
          .play()
          .then(() => video.focus())
          .catch(() => video.focus());
      }
    }
  });
}

for (const gallery of document.querySelectorAll('[data-editorial-gallery]')) {
  const full = gallery.querySelector('[data-gallery-full]');
  const image = full.querySelector('img');
  const caption = gallery.querySelector('[data-gallery-caption]');
  let version = 0;
  gallery.addEventListener('click', async (event) => {
    const link = event.target.closest('[data-gallery-item]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const selection = ++version;
    const candidate = new Image();
    candidate.src = link.href;
    try {
      await candidate.decode();
    } catch {
      return;
    }
    if (version !== selection) return;
    gallery.querySelector('[aria-current]')?.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'true');
    full.href = link.href;
    image.src = link.href;
    image.alt = link.dataset.imageAlt;
    caption.textContent = link.dataset.caption;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      image.getAnimations().forEach((animation) => animation.cancel());
      image.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
    }
  });
}
