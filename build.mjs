// MIND website builder: turns content/*.json into static HTML in dist/.
// No dependencies. Run:  node build.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { cmsConfig } from './cms-config.mjs';

const ROOT = dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const OUT = join(ROOT, 'dist');
const read = p => JSON.parse(readFileSync(join(ROOT, 'content', p), 'utf8'));

const settings = read('settings.json');
const LANGS = {
  en: { dir: 'ltr', prefix: '', other: 'ar' },
  ar: { dir: 'rtl', prefix: 'ar/', other: 'en' },
};
const TRACKS = [
  { slug: 'civil-engineering', color: 'burgundy', icon: 'civil' },
  { slug: 'project-management', color: 'copper', icon: 'pm' },
  { slug: 'electrical-engineering', color: 'navy', icon: 'electrical' },
  { slug: 'mechanical-engineering', color: 'brown', icon: 'mechanical' },
];
const MS_COLORS = ['burgundy', 'copper', 'brown', 'navy']; // brand guide mapping
const PART_COLORS = ['burgundy', 'copper', 'navy'];

// ---------- helpers ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
const map = (arr, fn) => (arr || []).map(fn).join('');
const v = c => `var(--${c})`;
const ink = c => (c === 'copper' ? 'var(--copper-dk)' : v(c));

const ICONS = {
  civil: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 34h32M8 34V16l12-8 12 8v18M15 34v-9h10v9M14 18h2M24 18h2"/></svg>',
  pm: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 8h28M6 8v26M12 15h12M18 22h12M10 29h10"/></svg>',
  electrical: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M22 4 8 23h11l-2 13 15-20H21l1-12Z"/></svg>',
  mechanical: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><circle cx="20" cy="20" r="6"/><path d="M20 4v5M20 31v5M4 20h5M31 20h5M8.7 8.7l3.5 3.5M27.8 27.8l3.5 3.5M8.7 31.3l3.5-3.5M27.8 12.2l3.5-3.5"/></svg>',
  arrow: '<svg class="arr" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8h10M9 4l4 4-4 4"/></svg>',
  tick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  student: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5-10-5Z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/></svg>',
  graduate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></svg>',
  employer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 21V8l6-4v17M9 21V10l6-3v14M15 21V12l6 3v6M2 21h20"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/></svg>',
  gear: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13.6 13.6l5.7 5.7M44.7 44.7l5.7 5.7M13.6 50.4l5.7-5.7M44.7 19.3l5.7-5.7"/><circle cx="32" cy="32" r="10"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8V6.5c0-.7.5-1 1-1h2V2h-3c-3 0-4 2-4 4.3V8H7v3.5h3V22h4V11.5h3l.5-3.5H14Z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm-2 6h4v12H2V9Zm7 0h4v1.7c.6-1 1.9-2 3.9-2 4 0 4.1 2.7 4.1 6V21h-4v-5.5c0-1.5 0-3.3-2-3.3s-2.1 1.5-2.1 3.2V21H9V9Z"/></svg>',
};
const NET_HERO = `<svg class="net" viewBox="0 0 400 400" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M18 70 82 30 150 52M82 30 60 120 18 70M310 24 372 60 388 140 340 110 372 60M388 140 360 220M30 300 70 368 150 392M70 368 20 250M300 380 380 330 392 250 360 220 300 380"/><g fill="currentColor" stroke="none">${[[18,70],[82,30],[150,52],[60,120],[310,24],[372,60],[388,140],[340,110],[360,220],[30,300],[70,368],[150,392],[20,250],[300,380],[380,330],[392,250]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3?4:3}"/>`).join('')}</g></svg>`;
const NET_BAND = `<svg class="net" viewBox="0 0 400 300" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M20 40 120 20 220 60 330 30 390 110 300 160 220 60M120 20 160 130 300 160 360 260M160 130 60 200 20 40M60 200 200 280 360 260"/><g fill="currentColor" stroke="none">${[[20,40],[120,20],[220,60],[330,30],[390,110],[300,160],[160,130],[360,260],[60,200],[200,280]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4"/>`).join('')}</g></svg>`;

// ---------- page frame ----------
function frame(ctx, { page, title, description, body, current }) {
  const { lang, L, site, rel } = ctx;
  const other = LANGS[L.other];
  const href = p => rel + L.prefix + p;
  const otherHref = rel + other.prefix + page;
  const nav = [['index.html', site.nav.home, 'home'], ['about.html', site.nav.about, 'about'], ['programs.html', site.nav.programs, 'programs'], ['faq.html', site.nav.faq, 'faq'], ['contact.html', site.nav.contact, 'contact']];
  const wa = waLink(site.whatsapp_message);
  const socials = ['facebook', 'instagram', 'linkedin'].filter(k => settings[k]);
  const canonical = settings.site_url ? settings.site_url.replace(/\/$/, '') + '/' : '';
  const alt = canonical ? `<link rel="canonical" href="${esc(canonical + L.prefix + page)}">
<link rel="alternate" hreflang="en" href="${esc(canonical + page)}">
<link rel="alternate" hreflang="ar" href="${esc(canonical + 'ar/' + page)}">` : '';
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${L.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${settings.hide_from_search ? '<meta name="robots" content="noindex, nofollow">\n' : ''}<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="claude:search" content="${esc(description)} Part of the bilingual MIND Training Company website, in warm beige, burgundy and copper brand colors.">
${alt}
<link rel="icon" href="${rel}assets/logo.jpeg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=Poppins:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${rel}styles.css">
</head>
<body>
<a class="skip" href="#main">${esc(site.nav.skip)}</a>
<header class="site-head">
  <div class="wrap">
    <a class="brand" href="${href('index.html')}" aria-label="${esc(site.nav.home_label)}"><span class="brand-mark"><img src="${rel}assets/logo.jpeg" alt=""></span><b>MIND</b></a>
    <nav class="nav" id="nav">
      ${nav.map(([p, label, key]) => `<a href="${href(p)}"${key === current ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('\n      ')}
      <a class="lang" href="${otherHref}" lang="${L.other}" hreflang="${L.other}">${esc(site.nav.lang_switch)}</a>
      <a class="btn btn-primary nav-apply" href="${href('apply.html')}">${esc(site.nav.apply)}</a>
    </nav>
    <a class="btn btn-primary head-apply" href="${href('apply.html')}">${esc(site.nav.apply)}</a>
    <button class="menu-btn" aria-label="${esc(site.nav.menu)}" aria-expanded="false" aria-controls="nav">${ICONS.menu}</button>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <div class="wrap">
    <div class="foot-grid">
      <div>
        <a class="brand" href="${href('index.html')}"><span class="brand-mark"><img src="${rel}assets/logo.jpeg" alt=""></span><b>MIND</b></a>
        <p class="foot-about">${esc(site.footer.about)}</p>
        <div class="tag">${esc(site.footer.values)}</div>
        ${socials.length ? `<div class="socials">${socials.map(k => `<a href="${esc(settings[k])}" aria-label="${k}" rel="noopener" target="_blank">${ICONS[k]}</a>`).join('')}</div>` : ''}
      </div>
      <div>
        <h4>${esc(site.footer.programs)}</h4>
        <ul>${map(ctx.tracks, t => `<li><a href="${href('tracks/' + t.slug + '.html')}">${esc(t.data.name)}</a></li>`)}</ul>
      </div>
      <div>
        <h4>${esc(site.footer.company)}</h4>
        <ul><li><a href="${href('about.html')}">${esc(site.nav.about)}</a></li><li><a href="${href('programs.html')}">${esc(site.nav.programs)}</a></li><li><a href="${href('faq.html')}">${esc(site.nav.faq)}</a></li><li><a href="${href('apply.html')}">${esc(site.nav.apply)}</a></li></ul>
      </div>
      <div>
        <h4>${esc(site.footer.contact)}</h4>
        <ul>
          <li><a href="${wa}" rel="noopener" target="_blank">${esc(site.whatsapp_label)}</a></li>
          <li><a href="tel:${esc(settings.phone.replace(/\s/g, ''))}" dir="ltr">${esc(settings.phone)}</a></li>
          <li><a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a></li>
          <li>${esc(site.address)}</li>
        </ul>
      </div>
    </div>
    <div class="foot-bottom"><span>© ${new Date().getFullYear()} ${esc(site.footer.rights)}</span><span>${esc(site.brand_tagline)}</span></div>
  </div>
</footer>
<a class="wa-float" href="${wa}" aria-label="${esc(site.whatsapp_label)}" rel="noopener" target="_blank">${ICONS.wa}</a>
<script src="${rel}script.js" defer></script>
</body>
</html>
`;
}

function waLink(msg) {
  const num = String(settings.whatsapp || '').replace(/\D/g, '');
  return `https://wa.me/${num}${msg ? '?text=' + encodeURIComponent(msg) : ''}`;
}

// ---------- shared sections ----------
const sectionHead = (k, t, text, extra = '') => `<div class="sec-head"><div>${k ? `<div class="kicker">${esc(k)}</div>` : ''}<h2>${esc(t)}</h2>${text ? `<p class="lead">${esc(text)}</p>` : ''}</div>${extra}</div>`;
const centerHead = (k, t, text) => `<div class="center sec-center">${k ? `<div class="kicker">${esc(k)}</div>` : ''}<h2>${esc(t)}</h2>${text ? `<p class="lead">${esc(text)}</p>` : ''}</div>`;

const pageHero = (ctx, title, text, crumbs, buttons = '') => `<section class="t-hero">${NET_BAND}<div class="wrap">
  ${crumbs ? `<nav class="crumbs" aria-label="Breadcrumb">${crumbs}</nav>` : ''}
  <h1>${esc(title)}</h1>
  ${text ? `<p class="lead">${esc(text)}</p>` : ''}
  ${buttons ? `<div class="btns">${buttons}</div>` : ''}
</div></section>`;

const standsGrid = site => `<div class="stands">${map(site.stands, (s, i) => `<div class="stand" style="background:${v(['burgundy', 'copper', 'navy', 'brown'][i % 4])}"><b>${esc(s.letter)}</b><h3>${esc(s.word)}</h3><p>${esc(s.text)}</p></div>`)}</div>`;

const trackCards = ctx => `<div class="tracks">${map(ctx.tracks, t => `<a class="track" href="${ctx.href('tracks/' + t.slug + '.html')}">
  <div class="track-top" style="background:${v(t.color)}">${ICONS[t.icon]}<h3>${esc(t.data.name)}</h3></div>
  <div class="track-body"><p>${esc(t.data.summary)}</p><span class="more">${esc(ctx.site.view_track)} ${ICONS.arrow}</span></div>
</a>`)}</div>`;

const structureBlock = (ctx, kicker, title) => {
  const s = ctx.site.structure;
  return `<div class="wrap structure">
  <div class="hours"><b>${esc(s.hours)}</b><span>${esc(s.hours_label)}</span><p>${esc(s.hours_note)}</p></div>
  <div><div class="kicker">${esc(kicker)}</div><h2>${esc(title)}</h2>
    <div class="bars">${map(s.parts, (p, i) => `<div class="bar-row"><div class="lbl"><span>${esc(p.name)}<small>${esc(p.desc)}</small></span><em>${Number(p.percent)}%</em></div><div class="bar"><i style="width:${Number(p.percent)}%;background:${v(PART_COLORS[i % 3])}"></i></div></div>`)}</div>
  </div></div>`;
};

const msGrid = (site, field) => `<div class="ms">${map(site.four_ms, (m, i) => `<div class="m"><div class="ini" style="background:${v(MS_COLORS[i % 4])}">${esc(m.initial || 'M')}</div><h3 style="color:${ink(MS_COLORS[i % 4])}">${esc(m.name)}</h3><p>${esc(m[field])}</p></div>`)}</div>`;

const beliefBand = site => `<section class="band belief"><div class="wrap">${ICONS.gear}<div><h2>${esc(site.belief.title)}</h2><p>${esc(site.belief.text)}</p></div></div></section>`;

const partSteps = site => {
  const total = Number(site.structure.hours) || 0;
  return `<div class="steps">${map(site.structure.parts, (p, i) => `<div class="step" style="background:${v(PART_COLORS[i % 3])}"><div class="pct">${Number(p.percent)}%</div><div class="hrs">${esc(site.structure.hours_approx.replace('{n}', Math.round(total * p.percent / 100)))}</div><h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p></div>`)}</div>`;
};

const faqList = (items, openFirst = true) => `<div class="faq">${map(items, (f, i) => `<details${openFirst && i === 0 ? ' open' : ''}><summary>${esc(f.q)}</summary><p>${nl(f.a)}</p></details>`)}</div>`;

const ctaBand = ctx => `<section class="band cta"><div class="wrap"><div><h2>${esc(ctx.site.cta.title)}</h2><p>${esc(ctx.site.cta.text)}</p></div><div class="btns"><a class="btn btn-light" href="${ctx.href('apply.html')}">${esc(ctx.site.nav.apply)}</a><a class="btn btn-wa" href="${waLink(ctx.site.whatsapp_message)}" rel="noopener" target="_blank">${ICONS.wa} ${esc(ctx.site.whatsapp_label)}</a></div></div></section>`;

// Sections shown only when real content exists (managed in the CMS)
function proofSections(ctx) {
  const p = ctx.proof, out = [];
  if (p.stories?.items?.length) out.push(`<section class="band"><div class="wrap">${centerHead('', p.stories.title)}<div class="stories">${map(p.stories.items, s => `<figure class="story"><blockquote>${esc(s.quote)}</blockquote><figcaption><b>${esc(s.name)}</b><span>${esc(s.role)}</span></figcaption></figure>`)}</div></div></section>`);
  if (p.trainers?.items?.length) out.push(`<section class="band alt"><div class="wrap">${centerHead('', p.trainers.title)}<div class="people">${map(p.trainers.items, t => `<div class="person">${t.photo ? `<img src="${ctx.rel}${esc(t.photo.replace(/^\//, ''))}" alt="${esc(t.name)}" loading="lazy">` : `<div class="ph">${esc(t.name.slice(0, 1))}</div>`}<b>${esc(t.name)}</b><span>${esc(t.role)}</span></div>`)}</div></div></section>`);
  if (p.partners?.items?.length) out.push(`<section class="band"><div class="wrap">${centerHead('', p.partners.title)}<div class="logos">${map(p.partners.items, l => `<div class="logo-tile">${l.logo ? `<img src="${ctx.rel}${esc(l.logo.replace(/^\//, ''))}" alt="${esc(l.name)}" loading="lazy">` : `<span>${esc(l.name)}</span>`}</div>`)}</div></div></section>`);
  return out.join('\n');
}

// ---------- pages ----------
function home(ctx) {
  const { site } = ctx, h = ctx.pages.home;
  const audIcon = ['student', 'graduate', 'employer'];
  const target = k => ctx.href(k === 'contact' ? 'contact.html' : 'apply.html');
  return frame(ctx, { page: 'index.html', current: 'home', title: h.meta.title, description: h.meta.description, body: `
<section class="hero"><div class="wrap">
  <div>
    <div class="kicker">${esc(h.hero.kicker)}</div>
    <h1>${esc(h.hero.title)} <span>${esc(h.hero.title_accent)}</span></h1>
    <p class="lead">${esc(h.hero.text)}</p>
    <div class="btns"><a class="btn btn-primary" href="${ctx.href('apply.html')}">${esc(site.nav.apply)}</a><a class="btn btn-ghost" href="${ctx.href('programs.html')}">${esc(h.hero.secondary)}</a></div>
    <p class="note">${ICONS.spark} ${esc(h.hero.note)}</p>
  </div>
  <div class="hero-art">${NET_HERO}<div class="logo-card"><img src="${ctx.rel}assets/logo.jpeg" alt="${esc(h.hero.logo_alt)}"></div></div>
</div></section>

<section class="band alt"><div class="wrap">${centerHead(h.stands.kicker, h.stands.title, h.stands.text)}${standsGrid(site)}</div></section>

<section class="band"><div class="wrap">${sectionHead(h.tracks.kicker, h.tracks.title, h.tracks.text, `<a class="btn btn-ghost" href="${ctx.href('programs.html')}">${esc(h.tracks.link)}</a>`)}${trackCards(ctx)}</div></section>

<section class="band alt">${structureBlock(ctx, h.structure.kicker, h.structure.title)}</section>

<section class="band"><div class="wrap">${centerHead(h.ms.kicker, h.ms.title, h.ms.text)}${msGrid(site, 'trainee')}</div></section>

${beliefBand(site)}

<section class="band alt"><div class="wrap">${sectionHead(h.audience.kicker, h.audience.title)}<div class="aud">${map(h.audience.items, (a, i) => `<div class="aud-card"><div class="ic">${ICONS[audIcon[i % 3]]}</div><h3>${esc(a.title)}</h3><p>${esc(a.text)}</p><a href="${target(a.link)}">${esc(a.link_label)}</a></div>`)}</div></div></section>

${proofSections(ctx)}

<section class="band alt"><div class="wrap">${centerHead(h.faq.kicker, h.faq.title)}${faqList(ctx.pages.faq.items.slice(0, Number(h.faq.count) || 4))}<p class="center more-link"><a class="btn btn-ghost" href="${ctx.href('faq.html')}">${esc(h.faq.more)}</a></p></div></section>

${ctaBand(ctx)}` });
}

function about(ctx) {
  const { site } = ctx, a = ctx.pages.about;
  return frame(ctx, { page: 'about.html', current: 'about', title: a.meta.title, description: a.meta.description, body: `
${pageHero(ctx, a.hero.title, a.hero.text)}

<section class="band"><div class="wrap two">
  <div><div class="kicker">${esc(a.who.kicker)}</div><h2>${esc(a.who.title)}</h2></div>
  <div class="prose">${map(a.who.paragraphs, p => `<p>${esc(p)}</p>`)}</div>
</div></section>

<section class="band alt"><div class="wrap vm">
  <div class="vm-card"><div class="ic">${ICONS.eye}</div><h3>${esc(a.vision.title)}</h3><p>${esc(a.vision.text)}</p></div>
  <div class="vm-card"><div class="ic">${ICONS.target}</div><h3>${esc(a.mission.title)}</h3><p>${esc(a.mission.text)}</p></div>
</div></section>

${beliefBand(site)}

<section class="band"><div class="wrap">${centerHead(a.values.kicker, a.values.title, a.values.text)}${msGrid(site, 'company')}</div></section>

<section class="band alt"><div class="wrap">${centerHead(a.stands.kicker, a.stands.title, a.stands.text)}${standsGrid(site)}</div></section>

${proofSections(ctx)}

${ctaBand(ctx)}` });
}

function programs(ctx) {
  const { site } = ctx, p = ctx.pages.programs;
  return frame(ctx, { page: 'programs.html', current: 'programs', title: p.meta.title, description: p.meta.description, body: `
${pageHero(ctx, p.hero.title, p.hero.text, '', `<a class="btn btn-primary" href="${ctx.href('apply.html')}">${esc(site.nav.apply)}</a>`)}

<section class="band"><div class="wrap">${sectionHead(p.tracks.kicker, p.tracks.title, p.tracks.text)}${trackCards(ctx)}</div></section>

<section class="band alt">${structureBlock(ctx, p.structure.kicker, p.structure.title)}</section>

<section class="band"><div class="wrap">${centerHead(p.parts.kicker, p.parts.title, p.parts.text)}${partSteps(site)}</div></section>

<section class="band alt"><div class="wrap">${centerHead(p.shared.kicker, p.shared.title, p.shared.text)}${msGrid(site, 'trainee')}</div></section>

<section class="band"><div class="wrap">${sectionHead(p.admission.kicker, p.admission.title)}<div class="facts flat">${map(p.admission.items, f => `<div class="fact"><b>${esc(f.title)}</b><span>${esc(f.text)}</span></div>`)}</div></div></section>

${ctaBand(ctx)}` });
}

function trackPage(ctx, t) {
  const { site } = ctx, d = t.data, tp = site.track_page;
  const crumbs = `<a href="${ctx.href('index.html')}">${esc(site.nav.home)}</a><span>/</span><a href="${ctx.href('programs.html')}">${esc(site.nav.programs)}</a><span>/</span><span>${esc(d.name)}</span>`;
  const others = ctx.tracks.filter(o => o.slug !== t.slug);
  return frame(ctx, { page: `tracks/${t.slug}.html`, current: 'programs', title: d.meta.title, description: d.meta.description, body: `
<div class="track-theme" style="--accent:${v(t.color)}">
${pageHero(ctx, d.title, d.intro, crumbs, `<a class="btn btn-primary" href="${ctx.href('apply.html')}?track=${t.slug}">${esc(site.nav.apply)}</a><a class="btn btn-ghost" href="#learn">${esc(tp.learn_button)}</a>`)}
</div>
<div class="wrap"><div class="facts">${map(tp.facts, f => `<div class="fact"><b>${esc(f.title)}</b><span>${esc(f.text)}</span></div>`)}</div></div>

<section class="band"><div class="wrap two">
  <div><div class="kicker">${esc(tp.for_kicker)}</div><h2>${esc(d.for.title)}</h2><p class="lead">${esc(d.for.text)}</p></div>
  <ul class="ticks">${map(d.for.items, i => `<li>${ICONS.tick}<span><b>${esc(i.who)}</b> ${esc(i.text)}</span></li>`)}</ul>
</div></section>

<section class="band alt" id="learn"><div class="wrap">
  ${sectionHead(tp.learn_kicker, d.learn.title, '', '')}
  ${d.learn.sample_note ? `<span class="sample">${esc(d.learn.sample_note)}</span>` : ''}
  <div class="modules">${map(d.learn.modules, (m, i) => `<div class="mod"><div class="n">${esc(tp.module_label.replace('{n}', i + 1))}</div><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p></div>`)}</div>
</div></section>

<section class="band"><div class="wrap">${centerHead(tp.parts_kicker, tp.parts_title)}${partSteps(site)}</div></section>

<section class="band alt"><div class="wrap two">
  <div><div class="kicker">${esc(tp.outcomes_kicker)}</div><h2>${esc(tp.outcomes_title)}</h2><p class="lead">${esc(tp.outcomes_text)}</p></div>
  <ul class="ticks">${map(site.four_ms, (m, i) => `<li>${ICONS.tick}<span><b style="color:${ink(MS_COLORS[i % 4])}">${esc(m.name)}:</b> ${esc(m.short)}</span></li>`)}<li>${ICONS.tick}<span><b>${esc(tp.certificate.replace('{track}', d.name))}</b></span></li></ul>
</div></section>

<section class="band cta"><div class="wrap"><div><h2>${esc(tp.apply_title.replace('{track}', d.name))}</h2><p>${esc(tp.apply_text)}</p></div><div class="btns"><a class="btn btn-light" href="${ctx.href('apply.html')}?track=${t.slug}">${esc(site.nav.apply)}</a><a class="btn btn-wa" href="${waLink(site.whatsapp_message)}" rel="noopener" target="_blank">${ICONS.wa} ${esc(site.whatsapp_label)}</a></div></div></section>

<section class="band alt slim"><div class="wrap"><h2 class="h-sm">${esc(tp.others_title)}</h2><div class="others">${map(others, o => `<a class="other" href="${ctx.href('tracks/' + o.slug + '.html')}"><i style="background:${v(o.color)}"></i><b>${esc(o.data.name)}</b>${ICONS.arrow}</a>`)}</div></div></section>` });
}

function faq(ctx) {
  const f = ctx.pages.faq;
  return frame(ctx, { page: 'faq.html', current: 'faq', title: f.meta.title, description: f.meta.description, body: `
${pageHero(ctx, f.hero.title, f.hero.text)}
<section class="band"><div class="wrap">${faqList(f.items)}</div></section>
<section class="band alt slim"><div class="wrap ask"><div><h2 class="h-sm">${esc(f.ask.title)}</h2><p>${esc(f.ask.text)}</p></div><div class="btns"><a class="btn btn-ghost" href="${ctx.href('contact.html')}">${esc(f.ask.button)}</a><a class="btn btn-wa" href="${waLink(ctx.site.whatsapp_message)}" rel="noopener" target="_blank">${ICONS.wa} ${esc(ctx.site.whatsapp_label)}</a></div></div></section>
${ctaBand(ctx)}` });
}

function formAttrs(ctx, subject) {
  return `data-key="${esc(settings.form_access_key || '')}" data-subject="${esc(subject)}" data-ok="${esc(ctx.site.forms.success)}" data-err="${esc(ctx.site.forms.error)}" data-off="${esc(ctx.site.forms.not_configured)}" data-sending="${esc(ctx.site.forms.sending)}"`;
}

function apply(ctx) {
  const { site } = ctx, a = ctx.pages.apply, f = a.form;
  return frame(ctx, { page: 'apply.html', current: '', title: a.meta.title, description: a.meta.description, body: `
${pageHero(ctx, a.hero.title, a.hero.text)}
<section class="band"><div class="wrap apply">
  <div>
    <div class="kicker">${esc(a.steps.kicker)}</div><h2>${esc(a.steps.title)}</h2>
    <ol class="next-steps">${map(a.steps.items, s => `<li><b>${esc(s.title)}</b><span>${esc(s.text)}</span></li>`)}</ol>
    <ul class="contact-list">
      <li><span class="ic">${ICONS.wa}</span><span>${esc(a.whatsapp_prompt)}<small><a href="${waLink(site.whatsapp_message)}" rel="noopener" target="_blank" dir="ltr">${esc(settings.phone)}</a></small></span></li>
      <li><span class="ic">${ICONS.mail}</span><span>${esc(a.email_prompt)}<small><a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a></small></span></li>
    </ul>
  </div>
  <form class="form js-form" id="apply-form" ${formAttrs(ctx, 'New MIND application')} novalidate>
    <input type="checkbox" name="botcheck" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
    <label>${esc(f.name)}<input id="f-name" name="name" autocomplete="name" required></label>
    <label>${esc(f.phone)}<input id="f-phone" name="phone" type="tel" autocomplete="tel" dir="ltr" required></label>
    <label class="full">${esc(f.email)}<input id="f-email" name="email" type="email" autocomplete="email" dir="ltr" required></label>
    <label>${esc(f.track)}<select id="f-track" name="track" required><option value="" disabled selected>${esc(f.choose)}</option>${map(ctx.tracks, t => `<option value="${t.slug}">${esc(t.data.name)}</option>`)}</select></label>
    <label>${esc(f.status)}<select id="f-status" name="status" required><option value="" disabled selected>${esc(f.choose)}</option>${map(f.status_options, o => `<option>${esc(o)}</option>`)}</select></label>
    <label>${esc(f.university)}<input id="f-uni" name="university"></label>
    <label>${esc(f.major)}<input id="f-major" name="major"></label>
    <label>${esc(f.year)}<input id="f-year" name="graduation_year" inputmode="numeric" maxlength="4" dir="ltr"></label>
    <label class="full">${esc(f.why)} <small>${esc(f.optional)}</small><textarea id="f-why" name="motivation"></textarea></label>
    <div class="actions full"><button class="btn btn-primary" type="submit">${esc(f.submit)}</button><span class="or">${esc(f.or)} <a href="${waLink(site.whatsapp_message)}" rel="noopener" target="_blank">${esc(f.whatsapp)}</a></span></div>
    <div class="status full" role="status" aria-live="polite"></div>
  </form>
</div></section>` });
}

function contact(ctx) {
  const { site } = ctx, c = ctx.pages.contact, f = c.form;
  const socials = ['facebook', 'instagram', 'linkedin'].filter(k => settings[k]);
  return frame(ctx, { page: 'contact.html', current: 'contact', title: c.meta.title, description: c.meta.description, body: `
${pageHero(ctx, c.hero.title, c.hero.text)}
<section class="band"><div class="wrap">
  <div class="channels">
    <a class="channel" href="${waLink(site.whatsapp_message)}" rel="noopener" target="_blank"><span class="ic wa">${ICONS.wa}</span><b>${esc(c.channels.whatsapp)}</b><span dir="ltr">${esc(settings.phone)}</span></a>
    <a class="channel" href="tel:${esc(settings.phone.replace(/\s/g, ''))}"><span class="ic">${ICONS.phone}</span><b>${esc(c.channels.phone)}</b><span dir="ltr">${esc(settings.phone)}</span></a>
    <a class="channel" href="mailto:${esc(settings.email)}"><span class="ic">${ICONS.mail}</span><b>${esc(c.channels.email)}</b><span>${esc(settings.email)}</span></a>
    <div class="channel"><span class="ic">${ICONS.pin}</span><b>${esc(c.channels.address)}</b><span>${esc(site.address)}</span></div>
  </div>
  ${socials.length ? `<div class="social-row"><span>${esc(c.channels.social)}</span><div class="socials">${socials.map(k => `<a href="${esc(settings[k])}" aria-label="${k}" rel="noopener" target="_blank">${ICONS[k]}</a>`).join('')}</div></div>` : ''}
</div></section>
<section class="band alt"><div class="wrap apply">
  <div>
    <div class="kicker">${esc(c.employers.kicker)}</div><h2>${esc(c.employers.title)}</h2><p class="lead">${esc(c.employers.text)}</p>
    <p class="muted">${esc(c.form.note)}</p>
  </div>
  <form class="form js-form" id="contact-form" ${formAttrs(ctx, 'New message from the MIND website')} novalidate>
    <input type="checkbox" name="botcheck" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
    <h3 class="full">${esc(f.title)}</h3>
    <label>${esc(f.name)}<input id="c-name" name="name" autocomplete="name" required></label>
    <label>${esc(f.contact)}<input id="c-contact" name="contact" required></label>
    <label class="full">${esc(f.topic)}<select id="c-topic" name="topic">${map(f.topics, t => `<option>${esc(t)}</option>`)}</select></label>
    <label class="full">${esc(f.message)}<textarea id="c-message" name="message" required></textarea></label>
    <div class="actions full"><button class="btn btn-primary" type="submit">${esc(f.submit)}</button></div>
    <div class="status full" role="status" aria-live="polite"></div>
  </form>
</div></section>` });
}

// ---------- build ----------
if (existsSync(OUT)) rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(ROOT, 'src'), OUT, { recursive: true });

let count = 0;
const write = (rel, html) => {
  const p = join(OUT, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, html);
  count++;
};

for (const [lang, L] of Object.entries(LANGS)) {
  const site = read(`${lang}/site.json`);
  const pages = Object.fromEntries(['home', 'about', 'programs', 'faq', 'apply', 'contact'].map(n => [n, read(`${lang}/${n}.json`)]));
  const proof = read(`${lang}/proof.json`);
  const tracks = TRACKS.map(t => ({ ...t, data: read(`${lang}/tracks/${t.slug}.json`) }));
  const mk = depth => {
    const rel = '../'.repeat(depth + (L.prefix ? 1 : 0));
    return { lang, L, site, pages, proof, tracks, rel, href: p => rel + L.prefix + p };
  };
  const top = mk(0), sub = mk(1);
  write(L.prefix + 'index.html', home(top));
  write(L.prefix + 'about.html', about(top));
  write(L.prefix + 'programs.html', programs(top));
  write(L.prefix + 'faq.html', faq(top));
  write(L.prefix + 'apply.html', apply(top));
  write(L.prefix + 'contact.html', contact(top));
  for (const t of tracks) write(`${L.prefix}tracks/${t.slug}.html`, trackPage(sub, t));
}
writeFileSync(join(OUT, '.nojekyll'), '');
writeFileSync(join(OUT, 'robots.txt'), settings.hide_from_search ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nDisallow: /admin/\n');
mkdirSync(join(OUT, 'admin'), { recursive: true });
writeFileSync(join(OUT, 'admin', 'config.yml'), cmsConfig(ROOT));
console.log(`Built ${count} pages into dist/`);
