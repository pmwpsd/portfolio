const filters = document.querySelector('.filters');
if (filters) {
  filters.hidden = false;
  const buttons = [...filters.querySelectorAll('button')];
  const menu = filters.querySelector('.filter-menu');
  const summary = menu.querySelector('summary');
  const cards = [...document.querySelectorAll('#project-grid .project')];
  const status = document.querySelector('#filter-status');
  filters.addEventListener('click', event => {
    const selected = event.target.closest('button[data-filter]');
    if (!selected) return;
    const category = selected.dataset.filter;
    summary.querySelector('strong').textContent = selected.textContent;
    buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === category));
    cards.forEach(card => {
      card.hidden = category !== 'all' && !card.dataset.categories.split(' ').includes(category);
    });
    const count = cards.filter(card => !card.hidden).length;
    const projectLabel = document.documentElement.lang === 'de' ? ' Projekte' : ' projects';
    status.classList.toggle('sr-only', count > 0);
    status.textContent = count > 0 ? count + projectLabel : status.dataset.empty;
    if (menu.contains(selected)) {
      menu.open = false;
      summary.focus({preventScroll:true});
    }
  });
}

document.querySelectorAll('.external-video').forEach(player => {
  const play = player.querySelector('.video-play');
  const stop = player.querySelector('.video-stop');
  let frame;
  play.addEventListener('click', () => {
    frame = document.createElement('iframe');
    frame.title = player.dataset.title || player.dataset.provider;
    frame.src = player.dataset.source;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    player.append(frame);
    play.hidden = true;
    stop.hidden = false;
    stop.focus({ preventScroll: true });
  });
  stop.addEventListener('click', () => {
    frame.remove();
    stop.hidden = true;
    play.hidden = false;
    play.focus();
  });
});

document.querySelectorAll('[data-contact-email]').forEach(button => {
  button.hidden = false;
  button.addEventListener('click', () => {
    const email = new TextDecoder().decode(Uint8Array.from(atob(button.dataset.contactEmail), char => char.charCodeAt(0)));
    const link = document.createElement('a');
    link.href = 'mailto:' + email;
    link.textContent = email;
    button.replaceWith(link);
    link.focus();
  });
});
