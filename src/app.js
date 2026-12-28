// Small enhancements on top of a page that works without JavaScript.
const root = document.documentElement;
root.classList.add('js');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Fade sections in as they enter the viewport.
const revealer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      entry.target.classList.add('seen');
      revealer.unobserve(entry.target);
    }
  }
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal').forEach((el) => revealer.observe(el));

// The top bar: solid once you leave the opening titles, with a line for how far down you are
// and the section you're in marked.
const bar = document.querySelector('.bar');
if (bar) {
  const update = () => {
    root.classList.toggle('scrolled', scrollY > innerHeight * 0.5);
    const max = root.scrollHeight - innerHeight;
    bar.style.setProperty('--p', max > 0 ? Math.min(scrollY / max, 1).toFixed(4) : '0');
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();

  const linkRow = bar.querySelector('.bar-links');
  const links = [...linkRow.querySelectorAll('a')];
  // Whatever crosses a line just above mid-screen is the current section; the titles clear it.
  const spy = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const link of links) {
        if (link.hash !== `#${entry.target.id}`) {
          link.removeAttribute('aria-current');
          continue;
        }
        link.setAttribute('aria-current', 'location');
        // On a phone the links scroll sideways, so keep the current one in view.
        const offset = link.offsetLeft - (linkRow.clientWidth - link.offsetWidth) / 2;
        linkRow.scrollTo({ left: offset, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }
  }, { rootMargin: '-45% 0px -55% 0px' });
  for (const id of ['top', ...links.map((link) => link.hash.slice(1))]) {
    const target = document.getElementById(id);
    if (target) spy.observe(target);
  }
}

// A link to a credit (the names under "The credits", or a shared URL) opens it too.
const openFromHash = () => {
  if (location.hash.length < 2) return;
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  const details = target?.querySelector(':scope > details');
  if (details) details.open = true;
  // An artist inside the folded "More artists" list: unfold it, then go to them.
  const fold = target?.parentElement?.closest('details');
  if (fold && !fold.open) {
    fold.open = true;
    target.scrollIntoView({ behavior: 'instant' });
  }
};
addEventListener('hashchange', openFromHash);
openFromHash();

// Players load only when someone opens a credit, so the page stays light.
function embedFrame(el) {
  const { type, id, title } = el.dataset;
  const frame = document.createElement('iframe');
  frame.loading = 'lazy';
  frame.title = title;
  frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
  if (type === 'spotify') {
    frame.src = `https://open.spotify.com/embed/${id}?theme=0`;
    frame.height = id.startsWith('track') ? 152 : 352;
  } else if (type === 'bandcamp') {
    frame.className = 'bc';
    frame.src = `https://bandcamp.com/EmbeddedPlayer/${id}/size=large/bgcol=16140f/linkcol=f0a63a/tracklist=false/artwork=small/transparent=true/`;
    frame.height = 120;
  } else if (type === 'youtube') {
    frame.className = 'yt';
    frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
  } else if (type === 'soundcloud') {
    frame.src = `https://w.soundcloud.com/player/?url=${encodeURIComponent(id)}&color=%23f0a63a&visual=false`;
    frame.height = 166;
  }
  return frame;
}

document.querySelectorAll('.embed[data-type]').forEach((el) => {
  const details = el.closest('details');
  if (el.dataset.type === 'youtube') {
    // A poster first; the YouTube player itself only after a click.
    const poster = document.createElement('button');
    poster.type = 'button';
    poster.className = 'yt-poster';
    poster.style.backgroundImage = `url(https://i.ytimg.com/vi/${el.dataset.id}/hqdefault.jpg)`;
    poster.setAttribute('aria-label', `Play: ${el.dataset.title}`);
    poster.innerHTML = '<span aria-hidden="true"></span>';
    poster.addEventListener('click', () => poster.replaceWith(embedFrame(el)));
    el.append(poster);
    return;
  }
  details.addEventListener('toggle', () => {
    if (details.open && !el.firstChild) el.append(embedFrame(el));
  });
});

// A photo that trails the pointer over each name, for mice and trackpads.
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const peek = document.createElement('div');
  peek.className = 'peek';
  peek.setAttribute('aria-hidden', 'true');
  const img = document.createElement('img');
  img.alt = '';
  peek.append(img);
  document.body.append(peek);
  document.querySelectorAll('summary[data-peek]').forEach((summary) => {
    const name = summary.querySelector('.credit-name, .entry-name');
    name.addEventListener('pointerenter', () => {
      if (summary.parentElement.open) return;
      img.src = summary.dataset.peek;
      peek.classList.add('on');
    });
    name.addEventListener('pointermove', (e) => {
      peek.style.left = `${e.clientX}px`;
      peek.style.top = `${e.clientY}px`;
    });
    name.addEventListener('pointerleave', () => peek.classList.remove('on'));
    summary.addEventListener('click', () => peek.classList.remove('on'));
  });
  addEventListener('scroll', () => peek.classList.remove('on'), { passive: true });
}
