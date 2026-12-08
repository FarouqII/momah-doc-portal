/*
 * Reads and writes the public catalogue (site/data/documents.json) and search index
 * (site/data/search-index.json), and moves document files in and out of site/documents/.
 * Every change is serialised (one at a time), backed up first, and written atomically.
 */
import fsp from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { SITE, DATA, AppError } from "./config.mjs";
import * as uploads from "./uploads.mjs";

const CATALOG = path.join(SITE, "data", "documents.json");
const INDEX = path.join(SITE, "data", "search-index.json");
const BACKUPS = path.join(DATA, "backups");
const TRASH = path.join(DATA, "trash");
const SECTIONS = ["manuals", "drawings"];
const KINDS = ["pdf", "word", "excel", "other", "pdf_ar", "word_ar"];
const EN_KINDS = ["pdf", "word", "excel", "other"];
/** File name on disk: <id>.<ext>, or <id>.ar.<ext> for the Arabic version. */
const fileRel = (section, id, kind, name) => `documents/${section}/${id}${kind.endsWith("_ar") ? ".ar" : ""}${path.extname(name).toLowerCase()}`;
const firstOf = (o) => EN_KINDS.map((k) => o[k]).find(Boolean) || o.pdf_ar || o.word_ar;
const MAX_TITLE = 200, MAX_DESC = 2000;

// ---------- helpers ----------
let chain = Promise.resolve();
function withLock(fn) {
  const run = chain.then(fn, fn);
  chain = run.catch(() => {});
  return run;
}
const exists = (p) => fsp.access(p).then(() => true, () => false);
const hasArabic = (s) => /[؀-ۿ]/.test(s);
const slug = (s) => s.normalize("NFKD").replace(/[^\x00-\x7F]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const clean = (s, max) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");
const stamp = () => new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);

async function readJson(file, fallback) {
  try { return JSON.parse(await fsp.readFile(file, "utf8")); } catch (e) { if (e.code === "ENOENT") return fallback; throw e; }
}
async function writeAtomic(file, data) {
  await fsp.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${crypto.randomBytes(4).toString("hex")}`;
  await fsp.writeFile(tmp, data);
  await fsp.rename(tmp, file);
}
async function backup() {
  if (!(await exists(CATALOG))) return;
  await fsp.mkdir(BACKUPS, { recursive: true });
  await fsp.copyFile(CATALOG, path.join(BACKUPS, `documents-${stamp()}-${crypto.randomBytes(2).toString("hex")}.json`));
  const all = (await fsp.readdir(BACKUPS)).sort();
  for (const old of all.slice(0, Math.max(0, all.length - 50))) await fsp.rm(path.join(BACKUPS, old), { force: true });
}
async function moveFile(from, to) {
  await fsp.mkdir(path.dirname(to), { recursive: true });
  try { await fsp.rename(from, to); }
  catch (e) { if (e.code !== "EXDEV") throw e; await fsp.copyFile(from, to); await fsp.rm(from, { force: true }); }
}
/** Deleted/replaced files are moved here instead of being destroyed. */
async function toTrash(rel) {
  const abs = path.join(SITE, rel);
  if (!(await exists(abs))) return;
  await moveFile(abs, path.join(TRASH, `${stamp()}-${path.basename(rel)}`));
}
function pagesOk(pages) {
  return Array.isArray(pages) && pages.length > 0 && pages.length <= 5000 && pages.every((p) => typeof p === "string");
}
function titleFromName(name) {
  const base = path.basename(name, path.extname(name)).replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim();
  return hasArabic(base) ? { en: "", ar: base } : { en: base.charAt(0).toUpperCase() + base.slice(1), ar: "" };
}
function uniqueId(docs, wanted) {
  const ids = new Set(docs.map((d) => d.id));
  let id = wanted, i = 2;
  while (ids.has(id)) id = `${wanted}-${i++}`;
  return id;
}
function readMeta(input) {
  const section = input.section;
  if (!SECTIONS.includes(section)) throw new AppError(400, "bad_section");
  const t = input.title || {}, d = input.description || {};
  return {
    section,
    title: { en: clean(t.en, MAX_TITLE), ar: clean(t.ar, MAX_TITLE) },
    description: { en: clean(d.en, MAX_DESC), ar: clean(d.ar, MAX_DESC) }
  };
}

// ---------- search index ----------
async function setIndex(id, pages, lang = "en") {
  const idx = await readJson(INDEX, { docs: [] });
  idx.docs = (idx.docs || []).filter((d) => !(d.id === id && (d.lang || "en") === lang));
  if (pages) idx.docs.push({ id, ...(lang === "ar" ? { lang: "ar" } : {}), pages: pages.map((p) => String(p).slice(0, 200000)) });
  idx.generated = new Date().toISOString();
  await writeAtomic(INDEX, JSON.stringify(idx));
}

// ---------- public operations ----------
export async function list() {
  return (await readJson(CATALOG, { documents: [] })).documents || [];
}

export function create(input) {
  return withLock(async () => {
    const meta = readMeta(input);
    if (!meta.description.en && !meta.description.ar) throw new AppError(400, "need_description");
    const up = {};
    for (const k of KINDS) if (input.files?.[k]) up[k] = uploads.take(input.files[k], k);
    const first = firstOf(up);
    if (!first) throw new AppError(400, "need_file");
    if (input.pages && !pagesOk(input.pages)) throw new AppError(400, "bad_pages");
    if (input.pagesAr && !pagesOk(input.pagesAr)) throw new AppError(400, "bad_pages");

    const cat = await readJson(CATALOG, { documents: [] });
    const docs = cat.documents || [];
    const title = meta.title.en || meta.title.ar ? meta.title : titleFromName(first.name);
    const base = path.basename(first.name, path.extname(first.name));
    const id = uniqueId(docs, slug(meta.title.en) || slug(base) || `doc-${Date.now().toString(36)}`);

    const entry = { id, section: meta.section, title, description: meta.description };
    const placed = [];
    try {
      for (const k of KINDS) {
        if (!up[k]) continue;
        const rel = fileRel(meta.section, id, k, up[k].name);
        await toTrash(rel); // never silently overwrite a stray file
        await moveFile(up[k].path, path.join(SITE, rel));
        placed.push(rel);
        entry[k] = rel;
      }
      entry.added = new Date().toISOString().slice(0, 10);
      await backup();
      docs.push(entry);
      await writeAtomic(CATALOG, JSON.stringify({ ...cat, documents: docs }, null, 2) + "\n");
    } catch (e) {
      for (const rel of placed) await fsp.rm(path.join(SITE, rel), { force: true });
      throw e;
    }
    for (const k of KINDS) if (input.files?.[k]) uploads.release(input.files[k]);
    let indexed = false;
    if (entry.pdf && input.pages) { await setIndex(id, input.pages); indexed = true; }
    if (entry.pdf_ar && input.pagesAr) await setIndex(id, input.pagesAr, "ar");
    return { entry, indexed };
  });
}

export function update(id, input) {
  return withLock(async () => {
    const cat = await readJson(CATALOG, { documents: [] });
    const docs = cat.documents || [];
    const i = docs.findIndex((d) => d.id === id);
    if (i === -1) throw new AppError(404, "not_found");
    const cur = docs[i];
    const meta = readMeta({ ...input, section: input.section || cur.section });
    if (!meta.description.en && !meta.description.ar) throw new AppError(400, "need_description");
    if (input.pages && !pagesOk(input.pages)) throw new AppError(400, "bad_pages");
    if (input.pagesAr && !pagesOk(input.pagesAr)) throw new AppError(400, "bad_pages");

    const next = { ...cur, section: meta.section, description: meta.description };
    const remove = new Set(Array.isArray(input.remove) ? input.remove.filter((k) => KINDS.includes(k)) : []);
    const up = {};
    for (const k of KINDS) if (input.files?.[k]) up[k] = uploads.take(input.files[k], k);
    for (const k of KINDS) if (remove.has(k) && !up[k]) delete next[k];
    if (!KINDS.some((k) => next[k] || up[k])) throw new AppError(400, "need_file");
    const nameSource = firstOf(up)?.name || path.basename(firstOf(next));
    next.title = meta.title.en || meta.title.ar ? meta.title : titleFromName(nameSource);

    await backup();
    const trashed = [];
    // 1) remove / replace files
    for (const k of KINDS) {
      if (cur[k] && (remove.has(k) || up[k])) { await toTrash(cur[k]); trashed.push(cur[k]); }
      if (remove.has(k) && !up[k]) delete next[k];
    }
    // 2) move existing files if the section changed
    if (meta.section !== cur.section) {
      for (const k of KINDS) {
        if (!next[k] || up[k]) continue;
        const rel = `documents/${meta.section}/${path.basename(next[k])}`;
        await moveFile(path.join(SITE, next[k]), path.join(SITE, rel));
        next[k] = rel;
      }
    }
    // 3) place new files
    for (const k of KINDS) {
      if (!up[k]) continue;
      const rel = fileRel(meta.section, id, k, up[k].name);
      await toTrash(rel);
      await moveFile(up[k].path, path.join(SITE, rel));
      next[k] = rel;
      uploads.release(input.files[k]);
    }
    next.updated = new Date().toISOString().slice(0, 10);
    docs[i] = next;
    await writeAtomic(CATALOG, JSON.stringify({ ...cat, documents: docs }, null, 2) + "\n");

    let indexed = false;
    if (!next.pdf) await setIndex(id, null);
    else if (up.pdf) { await setIndex(id, input.pages || null); indexed = !!input.pages; }
    else indexed = true; // PDF unchanged: keep the existing index entry
    if (!next.pdf_ar) await setIndex(id, null, "ar");
    else if (up.pdf_ar) await setIndex(id, input.pagesAr || null, "ar");
    return { entry: next, indexed };
  });
}

export function remove(id) {
  return withLock(async () => {
    const cat = await readJson(CATALOG, { documents: [] });
    const docs = cat.documents || [];
    const cur = docs.find((d) => d.id === id);
    if (!cur) throw new AppError(404, "not_found");
    await backup();
    await writeAtomic(CATALOG, JSON.stringify({ ...cat, documents: docs.filter((d) => d.id !== id) }, null, 2) + "\n");
    for (const k of KINDS) if (cur[k]) await toTrash(cur[k]);
    await setIndex(id, null); await setIndex(id, null, "ar");
    return { ok: true };
  });
}
