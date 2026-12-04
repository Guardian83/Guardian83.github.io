const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('.site-nav');
const groups = Array.from(document.querySelectorAll('.nav-group'));

function setMenu(open) {
  nav?.classList.toggle('is-open', open);
  menu?.setAttribute('aria-expanded', String(open));
}
menu?.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
for (const group of groups) {
  group.addEventListener('toggle', () => {
    if (group.open)
      groups
        .filter((other) => other !== group)
        .forEach((other) => {
          other.open = false;
        });
  });
}
document.addEventListener('click', (event) => {
  for (const group of groups) if (!group.contains(event.target)) group.open = false;
  if (menu && !menu.contains(event.target) && !nav?.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const group = groups.find((item) => item.open);
  if (group) {
    group.open = false;
    group.querySelector('summary').focus();
  } else if (menu?.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const syncHeader = () => {
  document.querySelector('.site-header')?.classList.toggle('is-scrolled', window.scrollY > 24);
};
syncHeader();
window.addEventListener('scroll', syncHeader, { passive: true });

for (const play of document.querySelectorAll('[data-play]')) {
  const video = play.previousElementSibling;
  play.hidden = false;
  const syncPlay = () => {
    play.hidden = !video.paused || video.currentTime > 0;
  };
  video.addEventListener('play', syncPlay);
  video.addEventListener('pause', syncPlay);
  play.addEventListener('click', () => {
    video
      .play()
      .then(() => video.focus())
      .catch(() => {
        play.hidden = true;
        video.focus();
      });
  });
}
for (const launch of document.querySelectorAll('[data-vimeo]')) {
  launch.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const url = new URL(launch.dataset.vimeo);
    url.searchParams.set('autoplay', '1');
    const frame = document.createElement('iframe');
    frame.src = url.href;
    frame.title = launch.dataset.title;
    frame.allow = 'autoplay; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    launch.replaceWith(frame);
    frame.focus();
  });
}
