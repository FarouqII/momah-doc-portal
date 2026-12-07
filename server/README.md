# Portal server and admin

One small program (Node.js, **no packages to install**) that:
- serves the whole website (`site/`),
- provides the admin page at `/admin/` where documents are added, edited and deleted,
- writes the same files the public site already reads (`site/data/documents.json`, `site/data/search-index.json`, `site/documents/`).

The public pages never talk to this program. If it is stopped, the website keeps working; only the admin page is unavailable.

## Run
```bash
npm start            # or: ./start.sh   /   double-click start.bat on Windows
```
First start prints an admin password **once**. Change it any time:
```bash
npm run admin:password
```
Then open `http://localhost:8080/admin/`.

## Settings (environment variables, all optional)
| Variable | Default | Meaning |
|---|---|---|
| `PORT` | 8080 | Port to listen on |
| `HOST` | 0.0.0.0 | Address to listen on (`127.0.0.1` = this machine only) |
| `MAX_UPLOAD_MB` | 200 | Largest single file |
| `TRUST_PROXY` | off | Set `1` when behind nginx/IIS/Apache so HTTPS and the visitor's IP are read from the proxy's headers |
| `ADMIN_PASSWORD` | - | Fixed password instead of the stored one (for containers) |

## Production notes
- Put it behind the company's web server with **HTTPS** and set `TRUST_PROXY=1`. Passwords travel over the connection, so plain HTTP is only acceptable for local testing. The proxy can forward everything to this program.
- Keep `/admin/` off the public internet if possible (VPN, internal network or an IP allow-list at the proxy). The login locks for 15 minutes after 5 wrong attempts.
- Sessions last 8 hours and are lost on restart.

## Where things are stored (`server/data/`, not committed to git)
| Folder/file | Purpose |
|---|---|
| `admin.json` | Password hash |
| `backups/` | A copy of `documents.json` before every change (newest 50 kept). To undo a mistake, copy one back to `site/data/documents.json`. |
| `trash/` | Files removed, replaced or deleted from the admin are moved here, never destroyed. |
| `tmp/` | Uploads in progress (cleared on start) |

## What the admin does
- **Add:** choose the section, add a PDF and/or Word/Excel file, optional titles (English/Arabic; file name used if both empty), and a description in at least one language. The PDF's text is read in the admin's browser so site search can find it, and the form warns if the PDF has no bookmarks (no table of contents) or looks scanned.
- **Edit:** change titles/descriptions/section, replace or remove files.
- **Delete:** removes the entry and search data; files go to `trash/`.
