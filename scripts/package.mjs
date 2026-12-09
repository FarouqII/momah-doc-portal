/*
 * Builds the delivery zip:   npm run package
 *
 * 1. Checks that the project is complete (PDF.js viewer, fonts, every file in the catalogue exists, search index up to date).
 * 2. Zips only what the customer needs. Never included: .git, node_modules, server/data (passwords, comments, backups, trash),
 *    logs, earlier zips. The contractor therefore gets a fresh admin password on first start.
 * Result: dist/flood-docs-portal-<date>.zip   (or .tar.gz if the "zip" program is missing)
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const p = (...a) => path.join(root, ...a);
const problems = [], warnings = [];
const need = (ok, msg) => { if (!ok) problems.push(msg); };
const warn = (ok, msg) => { if (!ok) warnings.push(msg); };

// ---- 1. completeness checks ----
need(fs.existsSync(p("site/vendor/pdfjs/web/viewer.html")), "PDF.js viewer is missing (run: npm run setup).");
for (const f of ["Regular", "Medium", "SemiBold", "Bold"]) need(fs.existsSync(p(`site/fonts/IBMPlexSansArabic-${f}.woff2`)), `Font file missing: site/fonts/IBMPlexSansArabic-${f}.woff2 (run: npm run fonts).`);
need(fs.existsSync(p("DEPLOYMENT.md")), "DEPLOYMENT.md is missing.");

let docs = [];
try { docs = JSON.parse(fs.readFileSync(p("site/data/documents.json"), "utf8")).documents || []; }
catch (e) { problems.push("site/data/documents.json cannot be read: " + e.message); }
need(docs.length > 0, "The catalogue is empty.");
const FILE_FIELDS = ["pdf", "word", "excel", "other", "pdf_ar", "word_ar"];
for (const d of docs) {
  need(!/^sample-/.test(d.id), `Demo document still in the catalogue: ${d.id}`);
  need(FILE_FIELDS.some((k) => d[k]), `"${d.id}" has no file.`);
  for (const k of FILE_FIELDS) if (d[k]) need(fs.existsSync(p("site", d[k])), `"${d.id}": ${k} file not found (${d[k]}).`);
  warn((d.description?.en || "").trim() || (d.description?.ar || "").trim(), `"${d.id}" has no description.`);
}
// every PDF must be in the search index
let index = { docs: [] };
try { index = JSON.parse(fs.readFileSync(p("site/data/search-index.json"), "utf8")); } catch { problems.push("search-index.json cannot be read (run: npm run index)."); }
const indexed = new Set(index.docs.map((e) => `${e.id}|${e.lang === "ar" ? "ar" : "en"}`));
for (const d of docs) {
  if (d.pdf) warn(indexed.has(`${d.id}|en`), `"${d.id}": English PDF is not in the search index (run: npm run index).`);
  if (d.pdf_ar) warn(indexed.has(`${d.id}|ar`), `"${d.id}": Arabic PDF is not in the search index (run: npm run index).`);
}
for (const e of index.docs) if (!docs.some((d) => d.id === e.id)) warn(false, `Search index has an entry for a document that no longer exists: ${e.id}`);
// files on disk that the catalogue does not use (leftovers)
const used = new Set(docs.flatMap((d) => FILE_FIELDS.map((k) => d[k]).filter(Boolean)));
for (const sec of ["manuals", "drawings"]) {
  const dir = p("site/documents", sec);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) if (!used.has(`documents/${sec}/${f}`)) warn(false, `File not used by any document (will be shipped anyway): documents/${sec}/${f}`);
}
const cfg = fs.readFileSync(p("site/config.js"), "utf8");
warn(!/commentsEnabled/.test(cfg), "site/config.js still contains the unused 'commentsEnabled' setting (harmless; can be deleted).");

warnings.forEach((w) => console.log("  warning: " + w));
if (problems.length) { problems.forEach((x) => console.error("  PROBLEM: " + x)); console.error("\nNot packaged. Fix the problems above and run again."); process.exit(1); }

// ---- 2. build the archive ----
const date = new Date().toISOString().slice(0, 10);
const name = `flood-docs-portal-${date}`;
const include = ["site", "server", "scripts", "package.json", "README.md", "DEPLOYMENT.md", "start.sh", "start.bat", ".gitignore"].filter((x) => fs.existsSync(p(x)));

const stage = fs.mkdtempSync(path.join(fs.realpathSync(process.env.TMPDIR || "/tmp"), "portal-"));
const top = path.join(stage, name);
fs.mkdirSync(top);
for (const x of include) fs.cpSync(p(x), path.join(top, x), { recursive: true, dereference: true, filter: (src) => {
  const rel = path.relative(root, src).split(path.sep).join("/");
  return !(rel === "server/data" || rel.startsWith("server/data/") || rel.includes("node_modules") || rel.endsWith(".log") || rel.endsWith(".DS_Store"));
} });
fs.mkdirSync(path.join(top, "server/data"), { recursive: true });   // empty; created fresh on first start
fs.mkdirSync(p("dist"), { recursive: true });

let out;
try {
  out = p("dist", name + ".zip");
  fs.rmSync(out, { force: true });
  execFileSync("zip", ["-q", "-r", out, name], { cwd: stage });
} catch {
  out = p("dist", name + ".tar.gz");
  execFileSync("tar", ["-czf", out, "-C", stage, name]);
}
fs.rmSync(stage, { recursive: true, force: true });
const mb = (fs.statSync(out).size / 1048576).toFixed(1);
console.log(`\nCreated ${path.relative(root, out)}  (${mb} MB, ${docs.length} documents)`);
console.log("Not included on purpose: server/data (passwords, comments, backups), .git, node_modules.");
