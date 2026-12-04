import { scrollStage } from './city-history-data.js';

const simplified = matchMedia('(prefers-reduced-motion: reduce), (max-height: 490px)');

for (const hero of document.querySelectorAll('[data-history]')) {
  const steps = [...hero.querySelectorAll('[data-period]')];
  if (steps.length < 2) continue;
  const header = document.querySelector('.site-header');
  const stage = hero.querySelector('.history-stage');
  const frames = [...hero.querySelectorAll('[data-history-frame]')];
  const caption = hero.querySelector('.history-description');
  const heading = hero.querySelector('[data-history-heading]');
  const description = hero.querySelector('[data-history-description]');
  const summaries = [...hero.querySelectorAll('.history-summary li')].map((item) => ({
    heading: item.querySelector('[data-era-caption]').textContent,
    description: item.querySelector('[data-era-description]').textContent,
  }));
  const cta = hero.querySelector('.history-cta');
  const ready = new Set([0]);
  const requested = new Set([0]);
  let active = 0;
  let painted = [0];
  let animation = 0;
  let start = 0;
  let span = 1;
  let enabled = false;
  let lastScroll;

  hero.style.setProperty('--era-count', String(steps.length));

  function queue() {
    if (enabled && !animation) animation = requestAnimationFrame(paint);
  }

  function load(index) {
    if (!frames[index] || requested.has(index)) return;
    requested.add(index);
    const images = [...frames[index].querySelectorAll('img')];
    const focal = frames[index].querySelector('.history-focal img');
    for (const image of images) {
      image.src = image.dataset.src;
      image.decode().then(queue, () => {
        image.closest('.history-panel').hidden = true;
        queue();
      });
    }
    focal.decode().then(
      () => {
        ready.add(index);
        queue();
      },
      () => {},
    );
  }

  function measure() {
    const headerHeight = header?.offsetHeight ?? 0;
    hero.style.setProperty('--history-header', headerHeight + 'px');
    span = Math.max(1, hero.offsetHeight - stage.offsetHeight);
    start = hero.getBoundingClientRect().top + scrollY - headerHeight;
    queue();
  }

  function updateCaption(current) {
    steps[active].removeAttribute('aria-current');
    steps[current].setAttribute('aria-current', 'step');
    heading.textContent = summaries[current].heading;
    description.textContent = summaries[current].description;
    active = current;
  }

  function scene(index, foreground, mix) {
    const { style } = frames[index];
    style.opacity = '1';
    style.zIndex = foreground ? '1' : '0';
    style.setProperty(
      '--scene-scale',
      String(foreground ? 1.075 - mix * 0.035 : 1.04 + mix * 0.035),
    );
    style.setProperty('--scene-shift', (foreground ? (1 - mix) * 2 : mix * -2) + '%');
    // The aligned focal view arrives first. The flanking views follow with an offset reveal.
    const inset = (threshold, width) =>
      100 * (1 - Math.min(1, Math.max(0, (mix - threshold) / width)));
    style.setProperty('--focal-cut', (foreground ? inset(0, 0.88) / 2 : 0) + '%');
    style.setProperty('--start-cut', (foreground ? inset(0.13, 0.87) : 0) + '%');
    style.setProperty('--end-cut', (foreground ? inset(0.25, 0.75) : 0) + '%');
    style.setProperty('--layer-alpha', String(foreground ? Math.min(1, mix * 2.5) : 1));
  }

  function paint() {
    animation = 0;
    const {
      journey,
      from,
      to,
      mix,
      active: current,
    } = scrollStage((scrollY - start) / span, steps.length);
    hero.style.setProperty('--journey', String(journey));
    load(from);
    load(to);
    load(from - 1);
    if (mix >= 0.45) load(to + 1);
    const base = ready.has(from) ? from : ready.has(to) ? to : painted[0];
    const blend = base === from && ready.has(to) && to !== from ? to : null;
    const visible = blend === null ? [base] : [base, blend];
    for (const index of painted) if (!visible.includes(index)) frames[index].style.opacity = '0';
    scene(base, false, blend === null ? 0 : mix);
    if (blend !== null) scene(blend, true, mix);
    painted = visible;
    if (current !== active) {
      updateCaption(current);
      caption.getAnimations().forEach((item) => item.cancel());
      caption.animate(
        [
          { opacity: 0.3, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 230, easing: 'ease-out' },
      );
    }
  }

  const size = new ResizeObserver(measure);
  size.observe(stage);
  if (header) size.observe(header);
  function setup() {
    enabled = !simplified.matches;
    hero.toggleAttribute('data-history-ready', enabled);
    if (!enabled) {
      cancelAnimationFrame(animation);
      caption.getAnimations().forEach((item) => item.cancel());
      animation = 0;
      for (const index of new Set([0, ...painted])) frames[index].removeAttribute('style');
      painted = [0];
      updateCaption(0);
      hero.style.removeProperty('--journey');
    } else load(1);
    measure();
  }
  setup();
  simplified.addEventListener('change', setup);
  window.addEventListener(
    'scroll',
    () => {
      const position = Math.min(start + span, Math.max(start, scrollY));
      if (position === lastScroll) return;
      lastScroll = position;
      queue();
    },
    { passive: true },
  );
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('pageshow', measure);
  cta.addEventListener('click', (event) => {
    if (!enabled || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.scrollTo({ top: start + (span * 0.9) / (steps.length - 1), behavior: 'smooth' });
  });
}
