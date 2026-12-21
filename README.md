# MIND website

A bilingual (English + Arabic) website for MIND Training Company. It has 20 static pages built from editable content files.

| Page | English | Arabic |
|---|---|---|
| Home | `/` | `/ar/` |
| About, Programs, FAQ, Apply, Contact | `/about.html` … | `/ar/about.html` … |
| 4 track pages | `/tracks/civil-engineering.html` … | `/ar/tracks/…` |

## How it works

```
content/            ← all text lives here (edit by hand or in the CMS)
  settings.json     ← phone, WhatsApp, email, social links, form key
  cms.json          ← CMS connection (GitHub repo, login server)
  en/*.json         ← English text, one file per page
  ar/*.json         ← Arabic text, same structure
src/                ← styles.css, script.js, logo, CMS editor page
build.mjs           ← turns content + src into plain HTML in dist/
cms-config.mjs      ← generates the CMS editor config from the content files
.github/workflows/  ← builds and deploys to GitHub Pages on every change
```

The build needs only Node.js (version 18 or later). It has no other dependencies.

## Run it on your computer

```powershell
node build.mjs
```
```powershell
python -m http.server 8766 --bind 127.0.0.1 --directory dist
```
Then open http://127.0.0.1:8766.

## Before going live: replace the placeholders

Edit `content/settings.json`, or use the CMS's "Contact details & settings" section:

| Field | What to put |
|---|---|
| `phone` | The number as visitors should see it, e.g. `+20 100 123 4567` |
| `whatsapp` | Digits only, with country code, e.g. `201001234567` |
| `email` | The public contact email |
| `facebook` / `instagram` / `linkedin` | Full profile links. Leave a field empty to hide its icon. |
| `form_access_key` | See "Forms" below |
| `hide_from_search` | `true` keeps search engines away while placeholders are in. **Set to `false` at launch.** |
| `site_url` | The final address, e.g. `https://mind-training.com`. This adds canonical and language tags for Google. |

Also replace these:
- **Office address:** `address` in `content/en/site.json` and `content/ar/site.json`.
- **Track modules:** the modules are samples. Replace them with MIND's real syllabus in `content/*/tracks/*.json`. Then clear `sample_note` to remove the "Sample modules" label.

## Forms (Apply + Contact)

Forms are emailed through [Web3Forms](https://web3forms.com), which is free (250 submissions a month).
1. Go to web3forms.com and enter the inbox that should receive applications. They email you an **access key**.
2. Paste the key into `form_access_key` in `content/settings.json`.

Until a key is set, the forms tell visitors to use WhatsApp instead. A hidden spam trap is built in.

## Put it on GitHub Pages

1. Create a GitHub repository and push this `site` folder as the repository root, on the `main` branch.
2. In the repository, go to **Settings → Pages → Build and deployment** and set Source to **GitHub Actions**.
3. Every push to `main` rebuilds and deploys the site automatically. The address appears under Settings → Pages.
4. For your own domain, add it under Settings → Pages → Custom domain and set `site_url` to match.

## Editing content without code (Decap CMS)

Staff edit text at **`/admin/`** on the live site. Every save commits to GitHub, and the site redeploys in about a minute.

### One-time setup
1. In `content/cms.json`, set `repo` to your repository, e.g. `mind-training/website`.
2. **Login server.** GitHub sign-in needs a small authentication service, which GitHub Pages can't run. The simplest free option is the [decap-proxy Cloudflare Worker](https://github.com/sterlingwes/decap-proxy):
   - Create a GitHub OAuth App. Set its callback URL to the worker's `/callback` address.
   - Deploy the worker with the app's client ID and secret.
   - Put the worker's address (e.g. `https://mind-auth.yourname.workers.dev`) in `auth_base_url` in `content/cms.json`.
3. Give each editor a GitHub account with write access to the repository.

### What editors see
- **Contact details & settings:** phone, WhatsApp, email, social links, form key.
- **Pages: English** and **Pages: Arabic:** every page's text, plus site-wide text (menu, footer, 4Ms, program structure).
- **Tracks: English / Arabic:** each track's intro, audience and modules.
- **Stories, trainers & partners:** these sections stay **hidden until you add items**. Add a graduate story, a trainer (with photo) or a partner (with logo), and the section appears on the Home and About pages.

Each language is a separate file. When you change English text, update the Arabic version too.

### Editing on your own computer (no login needed)
```powershell
npx decap-server@3.12.1
```
Run that inside this folder. In a second window, build and serve the site as shown above, then open http://127.0.0.1:8766/admin/ and click **Login**. Changes are written straight to the files in `content/`. Rebuild to see them.

Before launch, you can set `local_editing` to `false` in `content/cms.json` to remove the local option.

## Brand rules used

- **Colors:**
  - Warm Beige `#E6D5B8`
  - Deep Burgundy `#3B1F2E`
  - Muted Copper `#B87333`
  - Warm Brown `#8F6A56`
  - Deep Navy `#16263B`
- **Fonts:** Poppins (headings), DM Sans (body), Cairo (Arabic).
- **4Ms colors (brand guide mapping):**
  - Masterful = Burgundy
  - Mature = Copper
  - Moral = Brown
  - Modern = Navy
