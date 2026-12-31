import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { copy } from './content/copy.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const assetVersion = async name => createHash('sha256')
  .update(await readFile(join(root, 'assets', name))).digest('hex').slice(0, 12);
const [stylesVersion, scriptVersion] = await Promise.all(['style.css', 'site.js'].map(assetVersion));
const json = async name => JSON.parse(await readFile(join(root, 'content', name + '.json'), 'utf8'));
const motionScripts = await Promise.all(['gsap.min.js','ScrollTrigger.min.js','studio.js'].map(async name => name+'?v='+await assetVersion(name)));
const profile = await json('profile');
const previews = await json('previews');
for (const [path, meta] of Object.entries(previews)) {
  if (await assetVersion(path.slice(7)).catch(() => '') !== meta.hash) delete previews[path];
}
const contactEmail = process.env.PORTFOLIO_EMAIL?.trim() || (await readFile(join(root, 'content', '.email.local'), 'utf8')
  .catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return '';
  })).trim();
if (process.env.GITHUB_ACTIONS === 'true' && !contactEmail) {
  throw new Error('Configure the PORTFOLIO_EMAIL repository secret before deploying.');
}
const initials = profile.name.trim().split(/\s+/).map(part => part[0]).join('').toUpperCase();
const allProjects = await json('projects');
const slugs = new Set();
for (const project of allProjects) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) || slugs.has(project.slug)) {
    throw new Error('Invalid or duplicate project slug: ' + project.slug);
  }
  slugs.add(project.slug);
}
const projects = allProjects.filter(project => project.visible).sort((a, b) => a.order - b.order);
const anchors = { all:'work', graphic:'graphic-design', motion:'motion-design', video:'video-production', digital:'webdesign', app:'app-design', learning:'e-learning', ai:'ki', '3d':'3d' };
const output = join(root, 'dist');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(join(root, 'assets'), join(output, 'assets'), { recursive: true });
await writeFile(join(output, '.nojekyll'), '');

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);
const local = (value, lang) => typeof value === 'object' && value !== null ? value[lang] ?? value.de : value;
const arrow = '<span aria-hidden="true">↗</span>';
const languages = ['de', 'en'];
const routes = [
  { path: '' },
  ...projects.map(project => ({ path: 'projekte/' + project.slug + '/', project })),
  { path: 'impressum/', legal: 'imprint' },
  { path: 'datenschutz/', legal: 'privacy' }
];
const urlFor = (lang, path = '') => (lang === 'en' ? 'en/' : '') + path;
const siteUrl = process.env.PORTFOLIO_SITE_URL || profile.siteUrl;
const base = siteUrl ? siteUrl.replace(/\/$/, '') + '/' : '';
const sitemap = [];

for (const lang of languages) {
  const alternate = lang === 'de' ? 'en' : 'de';
  const t = copy[lang];
  const categories = [['all', t.all], ...Object.entries(t.categories)];
  const tr = value => esc(local(value, lang));
  const titleOf = project => tr(project.title);
  const tags = project => project.categories.map(category => t.categories[category]).join(' · ');
  for (const route of routes) {
    const current = urlFor(lang, route.path);
    const href = path => esc(relative(current || '.', path || '.').replaceAll('\\', '/') || '.') + (path.endsWith('/') || path === '' ? '/' : '');
    const home = href(urlFor(lang));
    const a = href('assets/');
    const contact = contactEmail ? `<button class="email-reveal" type="button" data-contact-email="${Buffer.from(contactEmail, 'utf8').toString('base64')}" hidden>${t.revealEmail}</button><noscript>${t.emailNeedsScript}</noscript>` : '';
    const image = (path, alt = '', sizes = '(max-width:700px) 94vw, min(46vw, 655px)', hero = false) => {
      const meta = previews[path];
      let attrs = hero ? 'class="hero-art" fetchpriority="high"' : 'loading="lazy"';
      if (meta) {
        attrs += ` width="${meta.width}" height="${meta.height}"`;
        if (Object.keys(meta.variants).length) {
          const sources = {...meta.variants, [meta.width]:path};
          const set = Object.entries(sources).map(([w,file])=>href(file)+' '+w+'w').join(', ');
          attrs += ` srcset="${set}" sizes="${sizes}"`;
        }
      }
      return '<img '+attrs+' decoding="async" src="' + href(path) + '" alt="' + tr(alt) + '">';
    };
    const phone = p => '<div class="phone"' + (p.screenshot ? '' : ' aria-hidden="true"') +
      '><div class="phone-screen">' + (p.screenshot ? image(p.screenshot, p.screenshotAlt) :
        '<span>' + t.appScreen + '</span>') + '</div></div>';
    const deferred = markup => `<template>${markup}</template><noscript>${markup}</noscript>`;
    const card = p => `
      <article class="project"${p.categoryOnly ? " hidden data-category-only" : ""} data-categories="${esc(p.categories.join(' '))}">
        <a href="${href(urlFor(lang, 'projekte/' + p.slug + '/'))}">
          <div class="project-image ${p.categories.includes('app') ? 'app-image' : ''}">
            ${p.cover ? deferred(image(p.cover, p.coverAlt)) : p.categories.includes('app') ? phone(p) : ''}
            ${p.placeholder ? '<span class="placeholder">' + t.placeholder + '</span>' : ''}
          </div>
          <div class="project-info"><div><p class="project-tags">${esc(tags(p))}</p><h3>${titleOf(p)}</h3></div><span class="project-arrow" aria-hidden="true">↗</span></div>
        </a>
      </article>`;
    function video(v) {
      if (!v) return '';
      if (v.type === 'linkedin') {
        const url = new URL(v.src);
        if (url.origin !== 'https://www.linkedin.com') throw new Error('Invalid LinkedIn video URL');
        return '<a class="button secondary" href="' + esc(url.href) + '">' + t.watchLinkedIn + ' ' + arrow + '</a>';
      }
      const poster = v.poster ? ' poster="' + href(previews[v.poster]?.variants[800] || v.poster) + '"' : '';
      if (v.type === 'local') {
        return '<video controls playsinline preload="none"' + (v.format === 'portrait' ? ' class="portrait-video"' : '') + poster + ' src="' + href(v.src) + '">' +
          (v.captions ? '<track kind="captions" src="' + href(v.captions) + '" srclang="' + lang + '">' : '') + '</video>';
      }
      const youtube = v.type === 'youtube' && /^[\w-]{11}$/.test(v.id);
      const vimeo = v.type === 'vimeo' && /^\d+$/.test(v.id);
      if (!youtube && !vimeo) throw new Error('Invalid video source: ' + JSON.stringify(v));
      const provider = youtube ? 'YouTube' : 'Vimeo';
      const source = youtube ? 'https://www.youtube-nocookie.com/embed/' + v.id + '?autoplay=1' :
        'https://player.vimeo.com/video/' + v.id + '?dnt=1&autoplay=1';
      const original = youtube ? 'https://www.youtube.com/watch?v=' + v.id : 'https://vimeo.com/' + v.id;
      return `<div class="external-video${v.format === 'portrait' ? ' portrait-video' : ''}" data-source="${esc(source)}" data-provider="${provider}">
        <div class="video-controls">
        <button type="button" class="button secondary video-stop" hidden>${t.stop}</button>
        <a class="video-original" href="${esc(original)}">${t.watchOriginal} · ${provider} ${arrow}</a></div>
        <button type="button" class="video-play" aria-label="${t.playExternal} · ${provider}">
          ${v.poster ? image(v.poster,'',v.format==='portrait'?'min(94vw,380px)':'min(94vw,1330px)') : ''}<span class="video-play-icon" aria-hidden="true"></span>
        </button></div>`;
    }
    const nav = `<header class="site-header frame"><a class="brand" href="${home}" aria-label="${esc(profile.name)}"><span class="brand-mark">${esc(initials)}<span>.</span></span></a>
      <nav aria-label="${lang === 'de' ? 'Hauptnavigation' : 'Main navigation'}">${['work','about','contact'].map((id, i) => '<a href="' + home + '#' + id + '">' + t.nav[i] + '</a>').join('')}</nav>
      <div class="languages" aria-label="Deutsch / English">${languages.map(code => code === lang
        ? '<span aria-current="true">' + code.toUpperCase() + '</span>'
        : '<a lang="' + code + '" hreflang="' + code + '" href="' + href(urlFor(code, route.path)) + '">' + code.toUpperCase() + '</a>').join('<span class="language-divider">/</span>')}</div>
    </header>`;
    const footer = `<footer class="frame footer"><span>© ${esc(profile.name)}</span><div><a href="${href(urlFor(lang, 'impressum/'))}">${t.imprint}</a><a href="${href(urlFor(lang, 'datenschutz/'))}">${t.privacy}</a></div></footer>`;
    const heading = route.project ? titleOf(route.project) : route.legal ? t[route.legal] : '';
    let body;
    if (route.project) {
      const p = route.project;
      const scopes = p.categoryOnly ? p.categories : ['all',...p.categories];
      const projectNav = scopes.map(key=>{
        const group=projects.filter(item=>key==='all' ? !item.categoryOnly : item.categories.includes(key));
        const index=group.indexOf(p);
        const nextLink=dir=>{
          const item=group[(index+dir+group.length)%group.length];
          const label=dir<0 ? (lang==='de'?'← Vorheriges Projekt':'← Previous project') : (lang==='de'?'Nächstes Projekt →':'Next project →');
          const path=urlFor(lang,'projekte/'+item.slug+'/');
          const thumb=item.cover||item.screenshot;
          return '<a class="neighbor" href="'+href(path)+(key==='all'?'':'?from='+anchors[key])+'">'+
            (thumb?'<img loading="lazy" src="'+href(thumb)+'" alt="">':'')+
            '<span><small>'+label+'</small>'+titleOf(item)+'</span></a>';
        };
        return `<nav class="project-nav" data-scope="${anchors[key]}" ${key===scopes[0]?'':'hidden'} aria-label="${t.work}">
          ${group.length>2?nextLink(-1):''}
          <a class="overview" href="${home}#${anchors[key]}">${key==='all'?t.all:t.categories[key]}</a>
          ${group.length>1?nextLink(1):''}
        </nav>`;
      }).join('');
      const coverInGallery = p.gallery?.some(item => item.src === p.cover);
      const showCover = p.cover && !p.video && !coverInGallery;
      const showPhone = !p.cover && p.categories.includes('app') && !p.gallery?.some(item => item.src === p.screenshot);
      const designFigures = (items, prefix, headingLevel) => `<div class="model-grid">${items.map((item, index) => {
        const id = prefix + '-' + index;
        return `<figure>
          <figcaption><${headingLevel} id="${id}-title">${tr(item.title)}</${headingLevel}><p>${tr(item.description)}</p></figcaption>
          <a href="${href(item.src)}" aria-labelledby="${id}-title ${id}-open">
            ${image(item.src,'','(max-width:700px) 86vw, min(43vw,435px)')}<span id="${id}-open">${t.openModel} ${arrow}</span>
          </a>
        </figure>`;
      }).join('')}</div>`;
      const facts = ['year','client','role','software'].flatMap(key => {
        const value = Array.isArray(p[key]) ? esc(p[key].join(' · ')) : tr(p[key]);
        return value ? ['<div><dt>' + t.fields[key] + '</dt><dd>' + value + '</dd></div>'] : [];
      }).join('');
      body = `<article class="frame detail"><a class="back" href="${home}#work">← ${t.back}</a>
        <p class="kicker">${esc(tags(p))}</p><h1>${heading}</h1>
        <p class="lede">${tr(p.description)}</p>
        ${p.preview ? '<a class="button secondary" href="' + esc(p.preview) + '">' + (p.previewLabel ? tr(p.previewLabel) : t.preview) + ' ' + arrow + '</a>' : ''}
        ${p.placeholder ? '<p class="kicker">' + t.placeholder + '</p>' : ''}
        ${showCover || showPhone ? '<div class="project-image detail-image ' + (showPhone ? 'app-image' : '') + '">' + (showCover ? image(p.cover, p.coverAlt,'min(94vw,960px)') : phone(p)) + '</div>' : ''}
        ${facts ? '<dl class="facts">' + facts + '</dl>' : ''}
        ${['brief','approach','process','outcome'].map(key => local(p[key], lang) ? '<section><h2>' + t.fields[key] + '</h2><p>' + tr(p[key]) + '</p></section>' : '').join('')}
        ${p.makingOf ? `<div class="video-pair">
          <section><h2>${lang === 'de' ? 'Werbespot' : 'Commercial'}</h2>${video(p.video)}</section>
          <section><h2>${p.makingOfLabel ? tr(p.makingOfLabel) : lang === 'de' ? 'Making-of' : 'Making of'}</h2>${video(p.makingOf)}</section>
        </div>` : video(p.video)}
        ${p.models?.length || p.personas?.length ? `<section class="project-models">
          <h2>${t.fields.process}</h2>
          ${p.models?.length ? designFigures(p.models, 'model', 'h3') : ''}
          ${p.personas?.length ? `<h3 class="model-subtitle">${t.personas}</h3>${designFigures(p.personas, 'persona', 'h4')}` : ''}
        </section>` : ''}
        ${p.gallery?.length ? '<div class="gallery">' + p.gallery.map(item => {
          const picture = image(item.src, item.alt, '(max-width:700px) 94vw, min(46vw,470px)');
          const media = item.fullSize ? '<a class="gallery-full-size" href="' + href(item.src) + '">' +
            picture + '<span>' + t.openModel + ' ' + arrow + '</span></a>' : picture;
          return '<figure>' + media + (item.caption ? '<figcaption>' + tr(item.caption) + '</figcaption>' : '') + '</figure>';
        }).join('') + '</div>' : ''}
        ${p.sourceLink ? '<a class="button secondary" href="' + esc(p.sourceLink.url) + '">' + tr(p.sourceLink.label) + ' ' + arrow + '</a>' : ''}
        ${projectNav}
      </article>`;
    } else if (route.legal) {
      const isPrivacy = route.legal === 'privacy';
      const address = esc(profile.address || t.addressPending);
      body = `<article class="frame detail legal"><h1>${heading}</h1>
        <h2>${isPrivacy ? t.controller : t.siteOperator}</h2>
        ${isPrivacy
          ? '<p>' + esc(profile.name) + '<br>' + address + '<br>' + (contact || t.emailPending) + '</p>'
          : '<address><p>' + esc(profile.name) + '<br>' + address.split(', ').join('<br>') + '</p></address><h2>' + t.contact + '</h2><p>' + (contact || t.emailPending) + '</p>'}
        ${route.legal === 'privacy' ? t.legal.map(([heading, paragraph]) => '<section><h2>' + heading + '</h2><p>' + paragraph + '</p></section>').join('') : ''}
      </article>`;
    } else {
      body = `
      <section class="hero" aria-labelledby="hero-title">
        ${image('assets/hero-graphic-motion.webp','','max(100vw,795px)',true)}
        <div class="frame hero-content">
          <p class="kicker location">${lang === 'de' ? 'Großraum Stuttgart' : 'Stuttgart region'}</p>
          <h1 id="hero-title">
            <span class="hero-name">${esc(profile.name)}</span>
            <span class="hero-role">${t.heroRole}<span class="hero-period">.</span></span>
          </h1>
          <div class="hero-bottom">
            <div class="actions"><a class="hero-action hero-action-primary" href="#work"><span aria-hidden="true">↓</span>${t.workAction}</a><a class="hero-action" href="#contact">${t.contactAction} ${arrow}</a>${profile.showreel ? '<a class="hero-action" href="#showreel">' + t.showreel + ' ↓</a>' : ''}</div>
            <div class="hero-copy"><p class="hero-line">${t.heroFocus}</p>
            <p class="intro">${t.intro}</p><p class="availability">${lang==='de'?'Offen für neue berufliche Herausforderungen':'Open to new opportunities'}</p></div>
          </div>
        </div>
      </section>
      ${profile.showreel ? '<section class="frame section" id="showreel"><h2>' + t.showreel + '</h2>' + video(profile.showreel) + '</section>' : ''}
      <section class="frame section work" id="work"><div class="section-top"><h2>${t.work}<span>.</span></h2>
        <button hidden class="reset-work" data-filter="all" aria-pressed="true">${t.all}</button>
      </div>
      <div hidden class="filters" role="group" aria-label="${t.categoryFilter}">
        ${categories.slice(1).map(([key,label]) => {
          const items = projects.filter(p=>p.categories.includes(key));
          const sample = items.find(p=>p.slug===({graphic:'photoshop-bildkompositionen',video:'leben',digital:'peru-dschungel-tour','3d':'gaming-pc',ai:'rift',app:'lumivelo'})[key]) || items.find(p=>p.cover);
          return '<button data-filter="'+key+'" data-anchor="'+anchors[key]+'" aria-pressed="false">'+(sample ? '<span class="tile-art">'+deferred(image(sample.cover,'','(max-width:700px) 45vw, min(31vw,435px)'))+'</span>' : '')+'<span>'+label+'</span><small aria-hidden="true">'+String(items.length).padStart(2,'0')+'</small></button>';
        }).join('')}
      </div>
      <div class="reel" role="region" aria-label="${t.work}">
        <button hidden class="step prev" aria-label="${lang==='de'?'Vorheriges Projekt':'Previous project'}" aria-controls="project-grid"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h18m-7-7 7 7-7 7"/></svg></button>
        <div class="projects" id="project-grid">${projects.map(p => card(p)).join('')}</div>
        <button hidden class="step next" aria-label="${lang==='de'?'Nächstes Projekt':'Next project'}" aria-controls="project-grid"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h18m-7-7 7 7-7 7"/></svg></button>
      </div>
      <p role="status" id="filter-status"></p><div class="slider-progress" hidden aria-hidden="true"></div>
        <p class="work-note">${t.performanceNote} <a href="#contact">${t.performanceAction} ${arrow}</a></p>
      </section>
      <section class="frame section about" id="about"><div><p class="kicker">${t.about}</p><h2>${t.aboutTitle}</h2>${t.bio.map(text => '<p>' + text + '</p>').join('')}<p><strong>${t.philosophy}</strong></p></div>
        ${profile.portrait ? '<figure class="about-portrait">' + image(profile.portrait, (lang === 'de' ? 'Porträt von ' : 'Portrait of ') + profile.name) + '</figure>' : ''}
        <ol class="timeline">${t.timeline.map(([date, item]) => '<li><span>' + date + '</span>' + item + '</li>').join('')}</ol>
      </section>
      <section class="frame section" id="skills"><h2>${t.skills}<span>.</span></h2><div class="skills">${t.skillGroups.map(([heading, items]) => '<div><h3>' + heading + '</h3><p>' + items + '</p></div>').join('')}</div></section>
      <section class="frame section contact" id="contact"><h2>${t.contact}</h2><div class="contact-links">${contact || '<p>' + t.contactPending + '</p>'}</div></section>`;
    }
    const documentTitle = heading ? heading + ' | ' + esc(profile.name) : esc(profile.name) + ' — ' + t.heroRole;
    const description = route.project ? tr(route.project.description) : esc(t.description);
    const canonical = base ? '<link rel="canonical" href="' + esc(base + current) + '">' : '';
    const alternates = languages.map(code => '<link rel="alternate" hreflang="' + code + '" href="' + (base ? esc(base + urlFor(code, route.path)) : href(urlFor(code, route.path))) + '">').join('');
    const html = `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#101110"><title>${documentTitle}</title>
<meta name="description" content="${description}"><meta property="og:title" content="${documentTitle}"><meta property="og:description" content="${description}">
<meta property="og:image" content="${esc(base || 'https://pmwpsd.github.io/portfolio/')}assets/pascal-wagner.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
${canonical}${alternates}<link rel="icon" type="image/svg+xml" href="${a}pw.svg">
<link rel="stylesheet" href="${a}style.css?v=${stylesVersion}"><script defer src="${a}site.js?v=${scriptVersion}"></script>${route.path === "" ? motionScripts.map(file=>'<script defer src="'+a+file+'"></script>').join("") : ""}</head>
<body><a class="skip" href="#main">${t.skip}</a>${nav}<main id="main">${body}</main>${footer}</body></html>`;
    await mkdir(join(output, current), { recursive: true });
    await writeFile(join(output, current, 'index.html'), html);
    if (base) sitemap.push('<url><loc>' + esc(base + current) + '</loc></url>');
  }
}
if (base) await writeFile(join(output, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + sitemap.join('') + '</urlset>');
console.log('Built ' + (routes.length * languages.length) + ' pages in dist.');

