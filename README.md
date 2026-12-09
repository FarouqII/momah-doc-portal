# Flood Documentation Portal

A bilingual (Arabic/English) technical documentation portal for the flood and flash flood management project: Manuals and Drawings, in-browser PDF reading with a table of contents, Arabic and English versions of each document, PDF/Word/Excel/CAD downloads, full-text search, visitor comments, and an admin page.

**Hosting and handover instructions are in [DEPLOYMENT.md](DEPLOYMENT.md).** This file is for developers.

## How it fits together
- `site/` is the website. It is plain static files and works on any web server.
- `server/` is a small Node.js program (18+, no packages to install) that serves `site/` and adds `/admin/` and the comments feature. If it is stopped, the public pages keep working from any static host; only the admin and comment submission stop.
- `scripts/` holds developer tools; they are not needed to run the site.

```
site/
  config.js             site name, default language, logo
  index.html, manuals.html, drawings.html, document.html, search.html
  css/                  styles.css, theme.css (palette, fonts), comments.css
  js/                   i18n.js (all Arabic/English wording), common.js, page scripts
  data/documents.json   the catalogue, one entry per document
  data/search-index.json   full-text search data
  documents/manuals/, documents/drawings/   the files
  fonts/                IBM Plex Sans Arabic
  vendor/pdfjs/         PDF.js viewer
  web.config            IIS settings (Apache/nginx: see DEPLOYMENT.md)
server/
  server.mjs, lib/      web server, API, comments, uploads, catalogue
  admin/                the admin page
  data/                 created at runtime; never committed or shipped
scripts/
  fetch-pdfjs.sh, fetch-fonts.sh, build-search-index.mjs, generate-catalog.mjs, package.mjs, link-data.mjs
```

## Developer setup (Ubuntu / WSL2)
```bash
npm install
npm run setup     # downloads the PDF.js viewer into site/vendor/pdfjs
npm run fonts     # copies the IBM Plex Sans Arabic fonts into site/fonts
npm start         # http://localhost:8080  (admin: /admin/)
```
The first start prints the admin password once. Change it with `npm run admin:password`.
Commit `site/vendor/pdfjs` and `site/fonts` so the project is complete.

## Commands
| Command | Does |
|---|---|
| `npm start` | Website + admin + comments on port 8080 |
| `npm run admin:password` | Set a new admin password |
| `npm run index` | Rebuild the search index from the PDFs and check the catalogue |
| `npm run catalog` | Add catalogue entries for files copied into `site/documents/` by hand |
| `npm run package` | Check the project and build the delivery zip in `dist/` |
| `npm run serve` | Static preview only (no admin), port 8080 |

## Documents
Normally add them from `/admin/`: pick the section, upload the files, write titles and descriptions. The PDF's text is read in the admin's browser so search can find it, and the form warns about PDFs without bookmarks (no table of contents) or scanned PDFs (not searchable).

File slots:
- **PDF / Word / Excel:** for manuals (drawings take PDF and CAD).
- **CAD / other:** DWG, DXF, DWF, RVT, IFC, ZIP, PNG, JPG, TIFF. Download only.
- **Arabic version:** Arabic PDF, Arabic Word, or both. Files in the normal slots are the English version. On the document page readers can switch the document language independently of the page language; it defaults to the page language.

By hand: copy the files into `site/documents/<section>/`, name an Arabic version `name.ar.pdf` / `name.ar.docx`, run `npm run catalog` and then `npm run index`. `npm run catalog` only adds new entries; it never changes existing ones.

A catalogue entry:
```json
{
  "id": "gl-02-example",
  "section": "manuals",
  "title": { "en": "GL 02 Example", "ar": "" },
  "description": { "en": "Short summary.", "ar": "ملخص قصير." },
  "pdf": "documents/manuals/gl-02-example.pdf",
  "word": "documents/manuals/gl-02-example.docx",
  "pdf_ar": "documents/manuals/gl-02-example.ar.pdf",
  "word_ar": "documents/manuals/gl-02-example.ar.docx"
}
```
`id` is unique (lowercase letters, digits, hyphens). Every file field is optional, but at least one is needed.

## Comments
Visitors can send a comment (name, organization, email, phone, text) on any document. By default comments are **private**: only administrators see them, in Admin > Comments (per document, CSV export, delete). The admin can switch public display on, which shows name, organization and text only; email and phone are never public. Stored in `server/data/comments.json`, outside the public `site/` folder, with spam protection (hidden field, minimum fill time, rate limit, link limit).

## Settings (environment variables, all optional)
| Variable | Default | Meaning |
|---|---|---|
| `PORT` | 8080 | Port |
| `HOST` | 0.0.0.0 | Address (`127.0.0.1` = this machine only) |
| `MAX_UPLOAD_MB` | 200 | Largest single file |
| `TRUST_PROXY` | off | Set `1` behind nginx/IIS/Apache (HTTPS and visitor IP from the proxy) |
| `ADMIN_PASSWORD` | - | Fixed password instead of the stored one |
| `PORTAL_DATA` | - | Hosting with one persistent volume (e.g. Railway): keeps `site/documents`, `site/data`, `server/data` on it via `scripts/link-data.mjs` |

## What is stored where (`server/data/`, never committed)
| Item | Purpose |
|---|---|
| `admin.json` | Password hash |
| `comments.json` | Comments with contact details (file permissions 600) |
| `backups/documents-latest.json` | Catalogue as it was before the last change |
| `comment-backups/comments-latest.json` | Comments as they were before the last deletion |
| `trash/` | Files removed or replaced from the admin; never destroyed |
| `tmp/` | Uploads in progress, cleared on start |

## Security notes
- Serve over HTTPS and set `TRUST_PROXY=1` behind a proxy. Keep `/admin/` off the public internet (VPN, internal network or IP allow-list).
- Login locks for 15 minutes after 5 wrong attempts; sessions last 8 hours and end on restart.
- Uploads are checked by file signature, not only by name.

## Look and wording
Colours: top of `site/css/styles.css` (`#87BB40`, `#046B6A`, `#F2F2F2`, `#5B5B5B`). Font: IBM Plex Sans Arabic (self-hosted, SIL Open Font License). All interface wording: `site/js/i18n.js`. Name, logo, default language: `site/config.js`.

## Static-only hosting
The `site/` folder alone works on any static host (for example Vercel) for a read-only showcase: no admin, no comments, and changes mean editing `documents.json` and running `npm run index` by hand.