(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const $ = sel=>document.querySelector(sel);
  const all = sel=>[...document.querySelectorAll(sel)];
  const media=gsap.matchMedia();
  media.add({motion:'(prefers-reduced-motion:no-preference)',wide:'(min-width:701px)'},ctx=>{
    if(!ctx.conditions.motion) return;
    const wide=ctx.conditions.wide;
    const abort=new AbortController();
    const listen=(el,name,fn)=>el.addEventListener(name,fn,{signal:abort.signal});
    const scrub=(trigger,start='top 94%',end='top 55%')=>({trigger,start,end,scrub:.45,invalidateOnRefresh:true});
    const meter=document.createElement('div');
    meter.className='meter';
    document.body.append(meter);
    gsap.fromTo(meter,{scaleX:0},{scaleX:1,ease:'none',scrollTrigger:{start:0,end:'max',scrub:true}});
    const title=$('.hero-role');
    const original=title.innerHTML;
    const label=title.textContent;
    title.setAttribute('aria-label',label);
    title.replaceChildren(...Array.from(label,c=>{
      const s=document.createElement('span');
      s.className='letter'; s.textContent=c; s.setAttribute('aria-hidden','true');
      return s;
    }));
    const letters=[...title.children];
    if(scrollY<20 && !location.hash){
      const intro=gsap.from(letters,{yPercent:60,rotation:7,opacity:0,stagger:.03,duration:.72,ease:'power3.out'});
      listen(window,'scroll',()=>{if(intro.isActive()) intro.progress(1)});
    }
    const hero=gsap.timeline({scrollTrigger:{...scrub('.hero',0,'bottom top'),scrub:true}});
    hero.to('.hero-art',{scale:wide?1.52:1.26,yPercent:19,rotation:wide?-6:-3,ease:'none',duration:1},0)
      .fromTo(letters,{xPercent:0,yPercent:0,rotation:0,opacity:1},
        {xPercent:i=>i*(wide?18:9),yPercent:i=>-35-(i%4)*19,rotation:i=>(i%3-1)*11,
        opacity:0,stagger:{amount:.055,from:'end'},duration:.45,ease:'none',immediateRender:false},0);
    const reel=$('#showreel .external-video');
    gsap.fromTo(reel,{scale:wide?.56:.78,rotation:wide?-5:-2,clipPath:'inset(0 10% round 36px)'},
      {scale:1,rotation:0,clipPath:'inset(0 0% round 0px)',ease:'power2.out',
        scrollTrigger:scrub('#showreel','top 96%','top 22%')});
    for(const h of all('.section h2')){
      gsap.from(h,{xPercent:-5,rotation:-3,clipPath:'inset(0 100% 0 0)',duration:.85,ease:'power3.out',
        scrollTrigger:scrub(h,'top 98%','clamp(top 72%)')});
    }
    for(const tile of all('.filters button')){
      const col=all('.filters button').indexOf(tile)%(wide?3:2);
      gsap.from(tile,{rotationX:wide?-52:-24,y:wide?64:32,opacity:0,ease:'power2.out',
        scrollTrigger:scrub(tile,'top '+(100-col*3)+'%','top '+(75-col*4)+'%')});
      if(wide && matchMedia('(pointer:fine)').matches){
        const x=gsap.quickTo(tile,'x',{duration:.32}),y=gsap.quickTo(tile,'y',{duration:.32});
        listen(tile,'pointermove',e=>{
          const r=tile.getBoundingClientRect();
          x((e.clientX-r.left-r.width/2)*.046);y((e.clientY-r.top-r.height/2)*.09);
        });
        listen(tile,'pointerleave',()=>{x(0);y(0)});
      }
    }
    const grid=$('.carousel');
    let flight;
    listen($('#work'),'click',e=>{
      const tile=e.target.closest('.filters button');
      if(!e.target.closest('[data-filter]')) return;
      flight?.kill(); $('.flying-cover')?.remove();
      ScrollTrigger.refresh();
      const dest=grid.querySelector('.project:not([hidden]) .project-image');
      const img=tile?.querySelector('img');
      if(!img||!dest) return;
      const a=tile.getBoundingClientRect(),b=dest.getBoundingClientRect();
      const ghost=new Image();
      ghost.src=img.currentSrc||img.src; ghost.alt='';ghost.className='flying-cover';
      document.body.append(ghost);
      gsap.set(ghost,{left:b.left+scrollX,top:b.top+scrollY,width:b.width,height:b.height,transformOrigin:'0 0'});
      flight=gsap.timeline({onComplete:()=>ghost.remove()})
        .from(ghost,{x:a.left-b.left,y:a.top-b.top,scaleX:a.width/b.width,scaleY:a.height/b.height,
          filter:'grayscale(1)',duration:.56,ease:'power3.inOut'})
        .to(ghost,{clipPath:'inset(0 0 100% 0)',duration:.34,ease:'power2.inOut'},.44);
    });
    let frame;
    const depth=()=>{
      const center=grid.getBoundingClientRect().left+grid.clientWidth/2;
      for(const card of grid.querySelectorAll('.project:not([hidden])')){
        const r=card.getBoundingClientRect();
        const d=Math.min(1,Math.max(0,(Math.abs(r.left+r.width/2-center)-(grid.clientWidth-r.width)/2)/r.width));
        card.firstElementChild.style.transform=d?'perspective(900px) scale('+(1-.16*d)+') rotateY('+((r.left<center?1:-1)*d*24)+'deg)':'';
      }
    };
    listen(grid,'scroll',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(depth)});
    listen($('#work'),'click',()=>requestAnimationFrame(depth));
    const portrait=$('.about-portrait');
    const photo=portrait.querySelector('img');
    gsap.set(portrait,{clipPath:'inset(100% 0 0 0)'});
    const reveal=gsap.timeline({paused:true})
      .fromTo(portrait,{clipPath:'polygon(0% 100%,100% 100%,100% 100%,0% 100%)'},
        {clipPath:'polygon(0% 34%,100% 8%,100% 100%,0% 100%)',duration:.65,ease:'power2.inOut'})
      .to(portrait,{clipPath:'polygon(0% 0%,100% 0%,100% 100%,0% 100%)',duration:.52,ease:'power2.out'})
      .fromTo(photo,{scale:1.35,yPercent:6},{scale:1,yPercent:0,duration:1.45,ease:'power2.out'},0);
    // Keep the mask closed until decoding finishes, then follow scroll in either direction.
    const state={progress:0,ready:0};
    const syncPortrait=()=>reveal.progress(state.progress*state.ready);
    gsap.to(state,{progress:1,ease:'none',onUpdate:syncPortrait,
      scrollTrigger:{...scrub(portrait,'top 97%','top 44%'),scrub:.65}});
    const decoded=gsap.to(state,{ready:1,paused:true,duration:1.45,ease:'none',onUpdate:syncPortrait});
    const preload=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting) return;
      preload.disconnect();
      photo.loading='eager';
      photo.decode().catch(()=>{}).then(()=>{
        if(abort.signal.aborted) return;
        decoded.play();
      });
    },{rootMargin:'900px 0px'});
    preload.observe(portrait);
    const bio=$('.about p:not(.kicker)');
    const text=bio.textContent;
    bio.replaceChildren(...text.split(/(\s+)/).map(word=>{
      if(!word.trim()) return document.createTextNode(word);
      const span=document.createElement('span');span.textContent=word;return span;
    }));
    gsap.from(bio.children,{opacity:.43,stagger:.045,duration:.22,ease:'none',scrollTrigger:scrub(bio,'top 88%','bottom 65%')});
    for(const row of all('.timeline li,.skills>div')){
      gsap.fromTo(row,{'--stroke':0,y:30,opacity:.2},{'--stroke':1,y:0,opacity:1,duration:.85,
        ease:'power2.out',scrollTrigger:scrub(row,'top 99%','clamp(top 78%)')});
    }
    document.fonts.ready.then(()=>ScrollTrigger.refresh());
    return ()=>{
      abort.abort();preload.disconnect();meter.remove();flight?.kill();$('.flying-cover')?.remove();cancelAnimationFrame(frame);
      all('.project>a').forEach(el=>el.style.removeProperty('transform'));
      title.innerHTML=original;title.removeAttribute('aria-label');bio.textContent=text;
    };
  });
})();
