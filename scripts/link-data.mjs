/*
 * Hosting helper for platforms that wipe the disk on every deploy but offer ONE persistent volume (e.g. Railway).
 *
 * It keeps the three folders that change at runtime on the volume and links them back into place:
 *     site/documents   uploaded documents
 *     site/data        catalogue + search index
 *     server/data      comments, password hash, backups
 *
 * Set PORTAL_DATA to the volume's mount path (for example /data). Without it this script does nothing,
 * so normal local use and normal servers are unaffected.
 * First start: the folders from the repository are copied onto the volume. Later starts keep what is on the volume.
 *
 *   node scripts/link-data.mjs && node server/server.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const volume = process.env.PORTAL_DATA || process.env.RAILWAY_VOLUME_MOUNT_PATH;
if (!volume) { console.log("PORTAL_DATA is not set - using the normal folders."); process.exit(0); }

function syncDescriptions(repoDir, volDir) {
  try {
    const repo = JSON.parse(fs.readFileSync(path.join(repoDir, "documents.json"), "utf8")).documents || [];
    const file = path.join(volDir, "documents.json");
    const vol = JSON.parse(fs.readFileSync(file, "utf8"));
    const fresh = new Map(repo.map((d) => [d.id, d.description]));
    let n = 0;
    for (const d of vol.documents || []) if (fresh.has(d.id) && JSON.stringify(d.description) !== JSON.stringify(fresh.get(d.id))) { d.description = fresh.get(d.id); n++; }
    fs.writeFileSync(file + ".tmp", JSON.stringify(vol, null, 2) + "\n"); fs.renameSync(file + ".tmp", file);
    console.log(`PORTAL_SYNC_DESCRIPTIONS: updated ${n} description(s) on the volume`);
  } catch (e) { console.log("PORTAL_SYNC_DESCRIPTIONS failed:", e.message); }
}

for (const [rel, name] of [["site/documents", "documents"], ["site/data", "data"], ["server/data", "server-data"]]) {
  const link = path.join(root, rel), target = path.join(volume, name);
  const st = fs.lstatSync(link, { throwIfNoEntry: false });
  if (st?.isSymbolicLink()) fs.rmSync(link);                                   // left over from an earlier start
  else if (st?.isDirectory()) {
    if (rel === "site/data" && process.env.PORTAL_SYNC_DESCRIPTIONS === "1" && fs.existsSync(target)) syncDescriptions(link, target);
    if (!fs.existsSync(target)) { fs.cpSync(link, target, { recursive: true }); console.log(`first start: copied ${rel} onto the volume`); }
    fs.rmSync(link, { recursive: true, force: true });                         // the volume copy is the one that counts from now on
  }
  fs.mkdirSync(target, { recursive: true });
  fs.mkdirSync(path.dirname(link), { recursive: true });
  fs.symlinkSync(target, link, "dir");
  console.log(`${rel}  ->  ${target}`);
}