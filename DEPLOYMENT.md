# Deployment guide

For whoever hosts this website. Plain steps, no programming needed.

## 1. What you received
One folder with:
- `site/` - the website itself (pages, documents, search data).
- `server/` - a small program that also gives the **admin page** (add, edit, delete documents and read comments).
- `start.sh` (Linux/macOS) and `start.bat` (Windows) - one-click start.

The only requirement is **Node.js 18 or newer** (https://nodejs.org, the "LTS" version). Nothing else to install: no database, no packages.

## 2. Start it
1. Unzip the folder anywhere on the server.
2. Start it: double-click `start.bat` (Windows), or run `./start.sh` (Linux).
3. **The first start prints the admin password once. Copy it and store it safely**:
   ```
   First start - your admin password is:  xxxxxxxxxxxx
   ```
   It is never shown again.
4. Open `http://localhost:8080/` (website) and `http://localhost:8080/admin/` (admin).

## 3. The admin password
- The password is created automatically on the **first start** and shown once (step 2.3). The first administrator is whoever starts the program the first time.
- Change it any time: `npm run admin:password` (or `node server/server.mjs --set-password`), enter the new password twice, then restart the program.
- Lost it? Run the same command; no old password is needed, because it needs access to the server.
- Fixed password instead (containers, hosting panels): set the environment variable `ADMIN_PASSWORD`.
- After 5 wrong attempts the login is locked for 15 minutes. Sessions last 8 hours.

## 4. Going live
1. Put the program behind the organisation's web server or reverse proxy (nginx, IIS, Apache) with **HTTPS**, and set the environment variable `TRUST_PROXY=1`.
2. Run it as a service so it restarts after a reboot (systemd, Windows Service / NSSM, PM2, or Docker; any works).
3. **Keep `/admin/` private** (VPN, internal network, or an IP allow-list on the proxy). Visitors never need it.
4. Open `/admin/` and sign in once to confirm it works.

Settings (environment variables, all optional): `PORT` (8080), `HOST` (0.0.0.0), `MAX_UPLOAD_MB` (200), `TRUST_PROXY`, `ADMIN_PASSWORD`.

## 5. Day-to-day use
- **Add or change documents:** `/admin/` > Add document. Choose Manuals or Drawings, upload the PDF/Word/Excel/CAD files, optionally an Arabic version, and write the titles and descriptions. It is live immediately.
- **Comments:** visitors can send comments on each document. By default only administrators can read them (Admin > Comments). The admin can switch public display on or off, export to CSV, and delete. Email and phone numbers are never shown on the public site.
- **Arabic version of a document:** in the same form, "Arabic version" (Arabic PDF, Arabic Word, or both). Readers switch the document language on the document page.

## 6. Backups (important)
Everything that changes lives in three folders. **Back these up regularly** (a copy of the folders is enough; stop nothing):
| Folder | Contains |
|---|---|
| `site/documents/` | the uploaded files |
| `site/data/` | the catalogue and search index |
| `server/data/` | admin password, comments, the last catalogue/comments backup, and a `trash/` of removed files |

To restore, copy the folders back and restart.

## 7. Updating the website itself (design, wording)
Replace the files in `site/` and `server/` with the new version but **keep** `site/documents/`, `site/data/` and `server/data/`. Then restart.
Branding and the default language: `site/config.js`. All wording: `site/js/i18n.js`.

## 8. If something is wrong
| Problem | Check |
|---|---|
| Page does not open | Is the program running? Is the port open in the firewall? |
| "node is not recognized" | Install Node.js 18+ and reopen the window. |
| Cannot sign in | Check the password; wait 15 minutes if locked; reset with `npm run admin:password`. |
| New document missing in search | Documents added from the admin are indexed automatically. If a PDF was scanned (images only), its text cannot be searched. |
| Uploaded files rejected | Allowed: PDF, Word, Excel, DWG, DXF, DWF, RVT, IFC, ZIP, PNG, JPG, TIFF; up to 200 MB each (`MAX_UPLOAD_MB`). |

## 9. Optional: no Node.js install
Download the "Windows Binary (.zip)" or "Linux Binary" from https://nodejs.org/en/download, unpack it into a folder named `runtime/node` inside this folder (so that `runtime/node/node.exe` or `runtime/node/bin/node` exists). `start.bat` / `start.sh` use it automatically.
