const work = document.querySelector('#work');
if (work) {
  const grid = work.querySelector('.projects');
  const cards = [...grid.children];
  const buttons = [...work.querySelectorAll('[data-filter]')];
  const steps = work.querySelectorAll('.step');
  const status = work.querySelector('#filter-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let items = cards;
  work.querySelector('.filters').hidden = buttons[0].hidden = false;
  grid.classList.add('carousel');
  const stride = () => items[0].offsetWidth + parseFloat(getComputedStyle(grid).columnGap);
  function update() {
    const first = Math.round(grid.scrollLeft / stride()) + 1;
    const last = Math.min(items.length,first + (grid.clientWidth > stride() ? 1 : 0));
    const label = first === last ? first : first + '–' + last;
    const text = label + ' / ' + items.length;
    if (status.textContent !== text) status.textContent = text;
    steps.forEach(step => step.hidden = grid.scrollWidth <= grid.clientWidth + 1);
  }
  function move(dir) {
    const max = grid.scrollWidth - grid.clientWidth;
    const left = dir > 0 && grid.scrollLeft >= max-1 ? 0 :
      dir < 0 && grid.scrollLeft <= 1 ? max : grid.scrollLeft + dir * stride();
    grid.scrollTo({left,behavior:reduced.matches?'instant':'smooth'});
  }
  steps.forEach((step,i)=>step.onclick=()=>move(i?1:-1));
  grid.addEventListener('scroll',update);
  new ResizeObserver(update).observe(grid);
  buttons.forEach(button=>button.onclick=()=>{
    buttons.forEach(b=>b.setAttribute('aria-pressed',b===button));
    const key = button.dataset.filter;
    cards.forEach(card=>{
      card.getAnimations().forEach(a=>a.cancel());
      card.hidden = key !== 'all' && !card.dataset.categories.split(' ').includes(key);
    });
    items = cards.filter(card=>!card.hidden);
    grid.classList.toggle('single',items.length===1);
    grid.scrollLeft = 0;
    update();
    if (!reduced.matches) items.slice(0,2).forEach((card,i)=>card.animate([
      {opacity:0,transform:'translateY(32px)',clipPath:'inset(0 0 70% 0)'},
      {opacity:1,transform:'none',clipPath:'inset(0)'}
    ],{duration:540,delay:i*90,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}));
    if (grid.getBoundingClientRect().bottom > innerHeight)
      grid.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
  });
}

document.querySelectorAll('.external-video').forEach(player => {
  const play = player.querySelector('.video-play');
  const stop = player.querySelector('.video-stop');
  let frame;
  play.addEventListener('click', () => {
    frame = document.createElement('iframe');
    frame.title = player.dataset.provider;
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
