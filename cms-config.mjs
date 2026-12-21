// Generates dist/admin/config.yml (JSON is valid YAML) from the content files,
// so the editor always matches the content. Called by build.mjs.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const LABELS = { meta: 'Search engines (page title & description)', hero: 'Top section', ms: '4Ms section', four_ms: 'The 4Ms', stands: 'MIND stands for', cta: 'Call-to-action band', faq: 'FAQ section', q: 'Question', a: 'Answer', nav: 'Menu', kicker: 'Small heading above the title', title_accent: 'Title (second line, copper)', text: 'Text', lead: 'Intro text', items: 'Items', track_page: 'Track pages (shared text)', forms: 'Form messages', proof: 'Stories', for: 'Who it is for', learn: 'What you will learn', modules: 'Modules', who: 'Who', sample_note: 'Sample note (clear it once the real syllabus is in)', percent: 'Percent', hours_approx: 'Hours label ({n} is replaced by the number)', module_label: 'Module label ({n} is replaced by the number)', whatsapp_message: 'Pre-filled WhatsApp message' };
const human = k => LABELS[k] || k.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
const LONG = 70;
const PAGE_LABELS = { site: 'Site-wide text (menu, footer, shared sections)', home: 'Home page', about: 'About page', programs: 'Programs page', faq: 'FAQ page', apply: 'Apply page', contact: 'Contact page', proof: 'Stories, trainers & partners (hidden while empty)' };
const FIXED_LISTS = new Set(['stands', 'four_ms', 'parts', 'facts']);

// Schemas for lists that start empty, so their fields can't be inferred
const PROOF = {
  stories: [{ name: 'quote', widget: 'text' }, { name: 'name' }, { name: 'role', label: 'Track / role' }],
  trainers: [{ name: 'name' }, { name: 'role', label: 'Role' }, { name: 'photo', widget: 'image', required: false }],
  partners: [{ name: 'name' }, { name: 'logo', widget: 'image', required: false }],
};

function field(name, value, path = []) {
  const f = { label: human(name), name };
  if (Array.isArray(value)) {
    f.widget = 'list';
    if (FIXED_LISTS.has(name)) f.allow_add = false;
    if (PROOF[path.at(-1)] && name === 'items') {
      f.label = 'Items (section is hidden while this list is empty)';
      f.fields = PROOF[path.at(-1)].map(p => ({ label: p.label || human(p.name), widget: 'string', required: true, ...p }));
      return f;
    }
    if (value.length && typeof value[0] === 'object') {
      const keys = {};
      for (const item of value) for (const [k, v] of Object.entries(item)) if (!(k in keys) || String(v).length > String(keys[k]).length) keys[k] = v;
      f.fields = Object.entries(keys).map(([k, v]) => field(k, v, [...path, name]));
      const first = ['q', 'title', 'name', 'word', 'who'].find(k => k in keys);
      if (first) f.summary = '{{fields.' + first + '}}';
    } else {
      f.field = { label: 'Item', name: 'item', widget: 'string' };
    }
    return f;
  }
  if (value && typeof value === 'object') {
    f.widget = 'object';
    f.collapsed = true;
    f.fields = Object.entries(value).map(([k, v]) => field(k, v, [...path, name]));
    return f;
  }
  if (typeof value === 'number') return { ...f, widget: 'number', value_type: 'int' };
  return { ...f, widget: String(value).length > LONG ? 'text' : 'string', required: false };
}

function fileEntry(path, name, label, root) {
  const data = JSON.parse(readFileSync(join(root, path), 'utf8'));
  return { name, label, file: path, fields: Object.entries(data).map(([k, v]) => field(k, v, [name, k])) };
}

export function cmsConfig(root) {
  const cms = JSON.parse(readFileSync(join(root, 'content/cms.json'), 'utf8'));
  const backend = { name: 'github', repo: cms.repo, branch: cms.branch };
  if (cms.auth_base_url) backend.base_url = cms.auth_base_url;
  const collections = [{
    name: 'settings', label: 'Contact details & settings', editor: { preview: false },
    files: [{ name: 'settings', label: 'Phone, WhatsApp, email, social links, form key', file: 'content/settings.json', fields: [
      { label: 'Website address (e.g. https://mind-training.com)', name: 'site_url', widget: 'string', required: false },
      { label: 'Phone (as shown on the site)', name: 'phone', widget: 'string' },
      { label: 'WhatsApp number (digits only, with country code, e.g. 201001234567)', name: 'whatsapp', widget: 'string' },
      { label: 'Email', name: 'email', widget: 'string' },
      { label: 'Facebook link (leave empty to hide)', name: 'facebook', widget: 'string', required: false },
      { label: 'Instagram link (leave empty to hide)', name: 'instagram', widget: 'string', required: false },
      { label: 'LinkedIn link (leave empty to hide)', name: 'linkedin', widget: 'string', required: false },
      { label: 'Hide the site from Google (turn off at launch)', name: 'hide_from_search', widget: 'boolean', required: false },
      { label: 'Web3Forms access key (forms are emailed to the address it was created for)', name: 'form_access_key', widget: 'string', required: false },
    ] }],
  }];
  for (const [lang, title] of [['en', 'English'], ['ar', 'Arabic (العربية)']]) {
    const pages = Object.keys(PAGE_LABELS).map(p => fileEntry(`content/${lang}/${p}.json`, `${lang}-${p}`, PAGE_LABELS[p], root));
    collections.push({ name: `pages-${lang}`, label: `Pages: ${title}`, editor: { preview: false }, files: pages });
    const tracks = readdirSync(join(root, 'content', lang, 'tracks')).filter(f => f.endsWith('.json')).sort()
      .map(f => fileEntry(`content/${lang}/tracks/${f}`, `${lang}-${f.replace('.json', '')}`, human(f.replace('.json', '').replace(/-/g, ' ')), root));
    collections.push({ name: `tracks-${lang}`, label: `Tracks: ${title}`, editor: { preview: false }, files: tracks });
  }
  const config = {
    backend,
    media_folder: 'src/assets/uploads',
    public_folder: 'assets/uploads',
    site_url: JSON.parse(readFileSync(join(root, 'content/settings.json'), 'utf8')).site_url || undefined,
    collections,
  };
  if (cms.local_editing) config.local_backend = { url: 'http://127.0.0.1:8081/api/v1', allowed_hosts: ['localhost', '127.0.0.1'] };
  return JSON.stringify(config, null, 2);
}
