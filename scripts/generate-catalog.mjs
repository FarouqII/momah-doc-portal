/*
 * Scans site/documents/ and adds an entry to site/data/documents.json for every file group
 * that is not listed yet. A PDF and a Word file with the same name are paired into one entry;
 * spreadsheets (.xlsx/.xls) become an "excel" download.
 * An Arabic version is a file with ".ar" before the extension: "guide.pdf" + "guide.ar.pdf" (or guide.ar.docx) form one entry.
 *
 *   npm run catalog                 add new entries (existing entries are never changed)
 *   npm run catalog -- --prune      also remove entries whose files no longer exist
 *
 * New entries get a title made from the file name - edit titles/descriptions in documents.json afterwards.
 * Files inside a folder called "drawings" go to the Drawings section; everything else goes to Manuals.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.join(root, "site");
const docsDir = path.join(site, "documents");
const catalogPath = path.join(site, "data/documents.json");
const prune = process.argv.includes("--prune");

const TYPES = { ".pdf": "pdf", ".docx": "word", ".doc": "word", ".xlsx": "excel", ".xls": "excel" };
for (const x of [".dwg", ".dxf", ".dwf", ".rvt", ".ifc", ".zip", ".png", ".jpg", ".jpeg", ".tif", ".tiff"]) TYPES[x] = "other";   // CAD and other downloads
const FIELDS = ["pdf", "word", "excel", "other", "pdf_ar", "word_ar"];

const exists = (p) => fs.access(p).then(() => true, () => false);
const rel = (p) => path.relative(site, p).split(path.sep).join("/");
const hasArabic = (s) => /[\u0600-\u06FF]/.test(s);
const slug = (s) =>
  s.normalize("NFKD").replace(/[^\x00-\x7F]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

async function walk(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".") || e.name.startsWith("~$")) continue; // hidden and Word temp files
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const catalog = JSON.parse(await fs.readFile(catalogPath, "utf8"));
let docs = catalog.documents || [];

if (prune) {
  const kept = [];
  for (const d of docs) {
    let any = false;
    for (const f of FIELDS) if (d[f] && (await exists(path.join(site, d[f])))) any = true;
    if (any) kept.push(d);
    else console.log(`- removed "${d.id}" (its files no longer exist)`);
  }
  docs = kept;
}

const known = new Set();
docs.forEach((d) => FIELDS.forEach((f) => d[f] && known.add(d[f])));
const ids = new Set(docs.map((d) => d.id));

// Group files by folder + base name (case-insensitive)
const groups = new Map();
for (const file of (await walk(docsDir)).sort()) {
  const ext = path.extname(file).toLowerCase();
  if (!TYPES[ext]) { console.warn(`  ! ignored unsupported file: ${rel(file)}`); continue; }
  if (/[#?%]/.test(path.basename(file))) console.warn(`  ! rename this file (contains # ? or %): ${rel(file)}`);
  let base = path.basename(file, path.extname(file));
  let kind = TYPES[ext];
  if (/\.ar$/i.test(base) && (kind === "pdf" || kind === "word")) { base = base.replace(/\.ar$/i, ""); kind += "_ar"; }   // Arabic version
  const key = path.dirname(file) + "/" + base.toLowerCase();
  if (!groups.has(key)) groups.set(key, { base, dir: path.dirname(file), files: {} });
  const g = groups.get(key);
  if (g.files[kind]) console.warn(`  ! two ${kind} files named "${base}" - using ${rel(g.files[kind])}`);
  else g.files[kind] = file;
}

let added = 0, n = 0;
for (const g of groups.values()) {
  const paths = Object.values(g.files).map(rel);
  if (paths.some((p) => known.has(p))) continue; // already listed

  let id = slug(g.base) || `doc-${++n}`;
  for (let i = 2; ids.has(id); i++) id = `${slug(g.base) || "doc"}-${i}`;
  ids.add(id);

  const name = g.base.replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim();
  const section = rel(g.dir).split("/").includes("drawings") ? "drawings" : "manuals";
  const entry = {
    id,
    section,
    title: hasArabic(name) ? { en: "", ar: name } : { en: name.charAt(0).toUpperCase() + name.slice(1), ar: "" },
    description: { en: "", ar: "" }
  };
  for (const f of FIELDS) if (g.files[f]) entry[f] = rel(g.files[f]);
  docs.push(entry);
  added++;
  console.log(`+ ${id}  [${section}]  ${paths.join("  +  ")}`);
}

await fs.writeFile(catalogPath, JSON.stringify({ ...catalog, documents: docs }, null, 2) + "\n");
console.log(`\n${added} new entr${added === 1 ? "y" : "ies"} added, ${docs.length} total in documents.json.`);
if (added) console.log("Next: edit titles/descriptions in site/data/documents.json (Arabic + English), then run: npm run index");