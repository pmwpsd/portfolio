const from = new URLSearchParams(location.search).get('from');
const scoped = [...document.querySelectorAll('.project-nav')].find(nav=>nav.dataset.scope===from);
if (scoped) {
  document.querySelectorAll('.project-nav').forEach(nav=>nav.hidden=nav!==scoped);
  const back=document.querySelector('.back');
  back.href=scoped.querySelector('.overview').href;
  back.textContent='← '+scoped.querySelector('.overview').textContent;
  document.querySelector('.languages a').search='?from='+from;
}
const work = document.querySelector('#work');
if (work) {
  const grid = work.querySelector('.projects');
  const cards = [...grid.children];
  const revealImage = box => {
    const template = box.querySelector('template');
    if (template) template.replaceWith(template.content);
  };
  const nearby = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      revealImage(entry.target);
      nearby.unobserve(entry.target);
    }
  }, {rootMargin:'500px 0px'});
  work.querySelectorAll('template').forEach(template => {
    if (nearby) nearby.observe(template.parentElement);
    else revealImage(template.parentElement);
  });
  // Warm only the same-origin HTML after deliberate interest, never the player.
  const prefetched = new Set();
  for (const link of grid.querySelectorAll('.project > a')) {
    let timer;
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const net = navigator.connection;
        if (net?.saveData || /2g/.test(net?.effectiveType) || link.origin !== location.origin ||
            prefetched.has(link.href) || location.protocol === 'file:') return;
        const hint = document.createElement('link');
        hint.rel = 'prefetch';
        hint.href = link.href;
        document.head.append(hint);
        prefetched.add(link.href);
      }, 160);
    }
    link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') schedule(); });
    link.addEventListener('focus', schedule);
    for (const event of ['pointerleave','blur','click']) link.addEventListener(event,()=>clearTimeout(timer));
  }
  const buttons = [...work.querySelectorAll('[data-filter]')];
  const steps = work.querySelectorAll('.step');
  const status = work.querySelector('#filter-status');
  const progress = work.querySelector('.slider-progress');
  const mobile = matchMedia('(max-width:700px)');
  const reel = grid.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let items = cards.filter(card=>!card.hidden);
  work.querySelector('.filters').hidden = buttons[0].hidden = false;
  grid.classList.add('carousel');
  const stride = () => items[0].offsetWidth + parseFloat(getComputedStyle(grid).columnGap);
  function update() {
    progress.hidden = grid.scrollWidth <= grid.clientWidth + 1;
    if (!progress.hidden) progress.style.setProperty('--progress',Math.min(1,(grid.scrollLeft+grid.clientWidth)/grid.scrollWidth));
    if (mobile.matches && grid.classList.contains('filtered')) {
      if (status.parentElement !== reel) reel.prepend(status);
      const active = buttons.find(b => b.getAttribute('aria-pressed') === 'true');
      const category = active.querySelector('span:last-of-type')?.textContent || active.textContent;
      const noun = document.documentElement.lang === 'de' ? 'Projekt' : 'Project';
      const plural = document.documentElement.lang === 'de' ? 'e' : 's';
      const label = category + ' · ' + items.length + ' ' + noun + (items.length === 1 ? '' : plural);
      if (status.textContent !== label) status.textContent = label;
      steps.forEach(step => step.hidden = true);
      return;
    }
    if (status.parentElement === reel) reel.after(status);
    const first = Math.round(grid.scrollLeft / stride()) + 1;
    const last = Math.min(items.length,first + (grid.clientWidth > stride() ? 1 : 0));
    const label = first === last ? first : first + '–' + last;
    const category = work.querySelector('.filters [aria-pressed=true] span:last-of-type');
    const text = (category ? category.textContent+' · ' : '') + label + ' / ' + items.length;
    if (status.textContent !== text) status.textContent = text;
    steps.forEach(step => step.hidden = grid.scrollWidth <= grid.clientWidth + 1);
  }
  function move(dir) {
    const index = Math.round(grid.scrollLeft / stride());
    const columns = grid.clientWidth > stride() ? 2 : 1;
    revealImage(items[dir > 0 ? (index + columns) % items.length : (index + items.length - 1) % items.length]);
    const max = grid.scrollWidth - grid.clientWidth;
    const left = dir > 0 && grid.scrollLeft >= max-1 ? 0 :
      dir < 0 && grid.scrollLeft <= 1 ? max : grid.scrollLeft + dir * stride();
    grid.scrollTo({left,behavior:reduced.matches?'instant':'smooth'});
  }
  steps.forEach((step,i)=>step.onclick=()=>move(i?1:-1));
  grid.addEventListener('scroll',update);
  new ResizeObserver(update).observe(grid);
  mobile.addEventListener('change', update);
  function select(button,initial=false){
    buttons.forEach(b=>b.setAttribute('aria-pressed',b===button));
    const key = button.dataset.filter;
    const anchor=button.dataset.anchor||'work';
    if (!initial) history.replaceState(null,'','#'+anchor);
    document.querySelector('.languages a').hash=anchor;
    grid.classList.toggle('filtered',key !== 'all');
    cards.forEach(card=>{
      card.getAnimations().forEach(a=>a.cancel());
      card.hidden = key === 'all' ? card.hasAttribute('data-category-only') : !card.dataset.categories.split(' ').includes(key);
      card.querySelector('a').search=key==='all'?'':'?from='+anchor;
    });
    items = cards.filter(card=>!card.hidden);
    items.slice(0,2).forEach(revealImage);
    grid.classList.toggle('single',items.length===1);
    grid.scrollLeft = 0;
    update();
    if (!reduced.matches) items.slice(0,2).forEach((card,i)=>card.animate([
      {opacity:0,transform:'translateY(32px)',clipPath:'inset(0 0 70% 0)'},
      {opacity:1,transform:'none',clipPath:'inset(0)'}
    ],{duration:540,delay:i*90,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}));
    if (initial) {
      requestAnimationFrame(()=>reel.scrollIntoView({block:mobile.matches?'start':'center',behavior:'instant'}));
    } else if (mobile.matches)
      reel.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
    else if (grid.getBoundingClientRect().bottom > innerHeight)
      grid.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
  }
  buttons.forEach(button=>button.onclick=()=>select(button));
  function openCategory(){
    const button=buttons.find(b=>b.dataset.anchor===location.hash.slice(1));
    if(button) select(button,true);
    else if(location.hash==='#work' && grid.classList.contains('filtered')){
      select(buttons[0],true);
    }
  }
  openCategory();
  window.addEventListener('hashchange',openCategory);
  const topLink=document.createElement('a');
  topLink.className='to-top';
  topLink.href='#main';
  topLink.textContent='↑';
  topLink.setAttribute('aria-label',document.documentElement.lang==='de'?'Nach oben':'Back to top');
  document.body.append(topLink);
  const showTop=()=>{topLink.hidden=scrollY<innerHeight*1.25};
  showTop();
  window.addEventListener('scroll',showTop,{passive:true});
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
