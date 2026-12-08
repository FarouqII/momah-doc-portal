/*
 * Comments: storage, validation, spam controls and the API routes (public + admin).
 *
 * Privacy design
 *  - Everything lives in server/data/comments.json, which is outside site/ and can never be downloaded directly.
 *  - By default comments are PRIVATE: visitors can send them, only the admin can read them. The admin can switch
 *    "show comments publicly" on. The server enforces this: while it is off the public route returns no comments at all.
 *  - The public routes build their answer from an allow-list (publicView). Email and phone are only
 *    ever returned by the admin routes, which require a signed-in admin.
 *  - IP addresses are used for rate limiting in memory only. They are never written to disk.
 */
import fsp from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { DATA, AppError } from "./config.mjs";
import * as catalog from "./catalog.mjs";

const FILE = path.join(DATA, "comments.json");
const BACKUPS = path.join(DATA, "comment-backups");   // separate folder so catalogue backups never prune these
const MAX = { name: 100, org: 150, email: 150, section: 100, text: 2000, page: 10000, links: 2, stored: 20000, shown: 500 };
const MIN_FILL_MS = 3000;                              // a human takes longer than this to fill the form
const HOUR = 60 * 60 * 1000;
const PER_IP_POSTS = 5, PER_IP_ATTEMPTS = 20, ALL_POSTS = 100;   // per hour

// ---------- storage ----------
let chain = Promise.resolve();
function withLock(fn) {
  const run = chain.then(fn, fn);
  chain = run.catch(() => {});
  return run;
}
async function load() {
  try {
    const s = JSON.parse(await fsp.readFile(FILE, "utf8"));
    return { enabled: s.enabled !== false, showPublic: s.showPublic === true, comments: Array.isArray(s.comments) ? s.comments : [] };
  } catch (e) {
    if (e.code === "ENOENT") return { enabled: true, showPublic: false, comments: [] };
    throw e;
  }
}
async function save(state) {
  await fsp.mkdir(DATA, { recursive: true });
  const tmp = `${FILE}.tmp-${crypto.randomBytes(4).toString("hex")}`;
  await fsp.writeFile(tmp, JSON.stringify(state, null, 1), { mode: 0o600 });   // owner-only permissions
  await fsp.rename(tmp, FILE);
}
async function backup() {
  try { await fsp.access(FILE); } catch { return; }
  await fsp.mkdir(BACKUPS, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
  const dest = path.join(BACKUPS, `comments-${stamp}-${crypto.randomBytes(2).toString("hex")}.json`);
  await fsp.copyFile(FILE, dest);
  await fsp.chmod(dest, 0o600).catch(() => {});
  const all = (await fsp.readdir(BACKUPS)).sort();
  for (const old of all.slice(0, Math.max(0, all.length - 20))) await fsp.rm(path.join(BACKUPS, old), { force: true });
}

// ---------- what each audience may see ----------
/** PUBLIC: an explicit allow-list. A field added to the stored record later can never leak through here. */
const publicView = (c) => ({
  id: c.id, name: c.name, organization: c.organization, comment: c.comment,
  page: c.page ?? null, section: c.section || "", date: c.created
});
/** ADMIN ONLY: everything, including contact details. */
const adminView = (c) => ({ ...publicView(c), email: c.email, phone: c.phone });

// ---------- validation ----------
const BAD_CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g;   // control + bidi-override characters
const LINK = /https?:\/\/|www\./gi;
const oneLine = (s, max) => (typeof s === "string" ? s.normalize("NFC").replace(BAD_CONTROL, "").replace(/\s+/g, " ").trim().slice(0, max + 1) : "");
const multiLine = (s, max) => (typeof s === "string"
  ? s.normalize("NFC").replace(/\r\n?/g, "\n").replace(BAD_CONTROL, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max + 1) : "");
const hasLetter = (s) => /\p{L}/u.test(s);
const countLinks = (s) => (s.match(LINK) || []).length;
/** Arabic-Indic and Persian digits -> 0-9, then drop spaces, dashes, dots and brackets. */
function normalizePhone(s) {
  if (typeof s !== "string") return "";
  return s.replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x0660).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x06F0)
    .replace(/[\s().\-–—]/g, "").replace(/^00/, "+");
}

function validate(b) {
  const name = oneLine(b.name, MAX.name);
  const organization = oneLine(b.organization, MAX.org);
  const email = oneLine(b.email, MAX.email).toLowerCase();
  const phone = normalizePhone(b.phone);
  const comment = multiLine(b.comment, MAX.text);
  const section = oneLine(b.section, MAX.section);

  if (name.length < 2 || name.length > MAX.name || !hasLetter(name) || countLinks(name)) throw new AppError(400, "bad_name");
  if (organization.length < 2 || organization.length > MAX.org || !hasLetter(organization) || countLinks(organization)) throw new AppError(400, "bad_organization");
  if (email.length > MAX.email || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(email)) throw new AppError(400, "bad_email");
  if (!/^\+?\d{7,15}$/.test(phone)) throw new AppError(400, "bad_phone");
  if (comment.length < 2 || comment.length > MAX.text || !hasLetter(comment)) throw new AppError(400, "bad_comment");
  if (countLinks(comment) > MAX.links) throw new AppError(400, "too_many_links");
  if (section.length > MAX.section || countLinks(section)) throw new AppError(400, "bad_section");

  let page = null;
  if (b.page !== undefined && b.page !== null && String(b.page).trim() !== "") {
    page = Number(String(b.page).trim());
    if (!Number.isInteger(page) || page < 1 || page > MAX.page) throw new AppError(400, "bad_page");
  }
  return { name, organization, email, phone, comment, section, page };
}

// ---------- rate limiting (memory only) ----------
const attempts = new Map(), posts = new Map();
let allPosts = [];
function recent(map, key) {
  const now = Date.now();
  const list = (map.get(key) || []).filter((t) => now - t < HOUR);
  if (list.length) map.set(key, list); else map.delete(key);
  return list;
}
function note(map, key) { const list = recent(map, key); list.push(Date.now()); map.set(key, list); }

// ---------- public operations ----------
async function docExists(id) {
  return typeof id === "string" && /^[a-z0-9-]+$/.test(id) && (await catalog.list()).some((d) => d.id === id);
}

async function publicList(docId) {
  if (!(await docExists(docId))) throw new AppError(404, "no_doc");
  const state = await load();
  if (!state.enabled) return { body: { enabled: false, public: false, comments: [] } };
  if (!state.showPublic) return { body: { enabled: true, public: false, comments: [] } };   // private mode: nothing is listed
  const list = state.comments.filter((c) => c.doc === docId).sort((a, b) => b.created.localeCompare(a.created)).slice(0, MAX.shown);
  return { body: { enabled: true, public: true, comments: list.map(publicView) } };
}

async function submit(ip, b) {
  if (!b || typeof b !== "object" || Array.isArray(b)) throw new AppError(400, "invalid");
  if (recent(attempts, ip).length >= PER_IP_ATTEMPTS) throw new AppError(429, "rate_limited");
  note(attempts, ip);

  if (!(await load()).enabled) throw new AppError(403, "disabled");
  if (!(await docExists(b.doc))) throw new AppError(404, "no_doc");

  // Honeypot: real visitors never see or fill this field. Bots get a fake "success" and nothing is stored.
  if (typeof b.website === "string" && b.website.trim()) return { body: { ok: true, comment: null } };

  const data = validate(b);
  if (b.consent !== true) throw new AppError(400, "need_consent");
  if (!(Number(b.fillMs) >= MIN_FILL_MS)) throw new AppError(400, "too_fast");
  if (recent(posts, ip).length >= PER_IP_POSTS) throw new AppError(429, "rate_limited");
  allPosts = allPosts.filter((t) => Date.now() - t < HOUR);
  if (allPosts.length >= ALL_POSTS) throw new AppError(429, "rate_limited");

  return withLock(async () => {
    const state = await load();
    if (!state.enabled) throw new AppError(403, "disabled");
    if (state.comments.length >= MAX.stored) throw new AppError(503, "full");
    const day = Date.now() - 24 * HOUR, key = data.comment.toLowerCase();
    if (state.comments.some((c) => c.doc === b.doc && c.comment.toLowerCase() === key && Date.parse(c.created) > day)) throw new AppError(409, "duplicate");

    const record = { id: crypto.randomBytes(6).toString("hex"), doc: b.doc, ...data, created: new Date().toISOString() };
    if (record.page === null) delete record.page;
    if (!record.section) delete record.section;
    state.comments.push(record);
    await save(state);
    note(posts, ip); allPosts.push(Date.now());
    return { status: 201, body: { ok: true, comment: state.showPublic ? publicView(record) : null } };
  });
}

// ---------- admin operations ----------
async function summary() {
  const state = await load();
  const counts = {};
  for (const c of state.comments) counts[c.doc] = (counts[c.doc] || 0) + 1;
  return { body: { enabled: state.enabled, showPublic: state.showPublic, total: state.comments.length, counts } };
}

async function adminList(docId) {
  const state = await load();
  const list = state.comments.filter((c) => c.doc === docId).sort((a, b) => b.created.localeCompare(a.created));
  return { body: { doc: docId, comments: list.map(adminView) } };
}

function csvCell(value) {
  let s = value === undefined || value === null ? "" : String(value);
  // Spreadsheet formula injection: neutralise cells that start like a formula (phone numbers are validated, so exempt).
  if (/^[=+\-@\t\r]/.test(s) && !/^\+?\d{7,15}$/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}
async function exportCsv(docId) {
  const state = await load();
  const titles = new Map((await catalog.list()).map((d) => [d.id, d.title || {}]));
  const rows = state.comments.filter((c) => !docId || c.doc === docId).sort((a, b) => a.created.localeCompare(b.created));
  const head = ["Document ID", "Document title (EN)", "Document title (AR)", "Date (UTC)", "Name", "Organization", "Email", "Phone", "Page", "Section", "Comment"];
  const lines = [head, ...rows.map((c) => [c.doc, titles.get(c.doc)?.en, titles.get(c.doc)?.ar, c.created, c.name, c.organization, c.email, c.phone, c.page, c.section, c.comment])];
  const csv = "﻿" + lines.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";   // BOM so Excel reads Arabic correctly
  const file = `comments-${docId || "all"}-${new Date().toISOString().slice(0, 10)}.csv`;
  return { raw: Buffer.from(csv, "utf8"), headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${file}"` } };
}

function removeOne(id) {
  return withLock(async () => {
    const state = await load();
    if (!state.comments.some((c) => c.id === id)) throw new AppError(404, "not_found");
    await backup();
    state.comments = state.comments.filter((c) => c.id !== id);
    await save(state);
    return { body: { ok: true } };
  });
}
function setEnabled(on) {
  return withLock(async () => {
    const state = await load();
    state.enabled = Boolean(on);
    await save(state);
    return { body: { ok: true, enabled: state.enabled } };
  });
}
function setPublic(on) {
  return withLock(async () => {
    const state = await load();
    state.showPublic = Boolean(on);
    await save(state);
    return { body: { ok: true, showPublic: state.showPublic } };
  });
}
function purge() {
  return withLock(async () => {
    const state = await load();
    await backup();
    const removed = state.comments.length;
    state.comments = [];
    await save(state);
    return { body: { ok: true, removed } };
  });
}
/** Called when a document is deleted, so its commenters' personal data does not linger. */
export function removeForDoc(docId) {
  return withLock(async () => {
    const state = await load();
    const kept = state.comments.filter((c) => c.doc !== docId);
    if (kept.length === state.comments.length) return 0;
    await backup();
    const removed = state.comments.length - kept.length;
    state.comments = kept;
    await save(state);
    return removed;
  });
}

// ---------- routing (called from server.mjs) ----------
/** Returns null when the route is not a comments route; otherwise { status?, body } or { raw, headers }. */
export async function handle({ route, method, query, ip, admin, readBody }) {
  if (route === "comments" && method === "GET") return publicList(query.get("doc"));
  if (route === "comments" && method === "POST") return submit(ip, await readBody(20_000));

  if (!route.startsWith("admin/comments")) return null;
  if (!admin) throw new AppError(401, "unauthorized");

  if (route === "admin/comments/summary" && method === "GET") return summary();
  if (route === "admin/comments/export" && method === "GET") return exportCsv(query.get("doc") || "");
  if (route === "admin/comments" && method === "GET") return adminList(query.get("doc") || "");
  if (route === "admin/comments/enabled" && method === "POST") return setEnabled((await readBody(1000)).enabled === true);
  if (route === "admin/comments/public" && method === "POST") return setPublic((await readBody(1000)).public === true);
  if (route === "admin/comments/purge" && method === "POST") return purge();
  const m = route.match(/^admin\/comments\/([a-f0-9]{12})$/);
  if (m && method === "DELETE") return removeOne(m[1]);
  throw new AppError(404, "not_found");
}
