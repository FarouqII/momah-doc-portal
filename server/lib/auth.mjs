import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { DATA } from "./config.mjs";

const FILE = path.join(DATA, "admin.json");
const SESSION_MS = 8 * 60 * 60 * 1000;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;

const scrypt = (pw, salt) =>
  new Promise((resolve, reject) => crypto.scrypt(pw, salt, 64, (e, k) => (e ? reject(e) : resolve(k))));
const sha = (s) => crypto.createHash("sha256").update(String(s)).digest();

export async function setPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(pw, salt);
  await fs.mkdir(DATA, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify({ salt: salt.toString("hex"), hash: hash.toString("hex") }), { mode: 0o600 });
}

/** On first start, creates a random password and returns it (to print once). Returns null if one exists. */
export async function ensurePassword() {
  if (process.env.ADMIN_PASSWORD) return null;
  try { await fs.access(FILE); return null; } catch { /* first run */ }
  const pw = crypto.randomBytes(9).toString("base64url");
  await setPassword(pw);
  return pw;
}

export async function checkPassword(pw) {
  if (typeof pw !== "string" || !pw || pw.length > 200) return false;
  if (process.env.ADMIN_PASSWORD) return crypto.timingSafeEqual(sha(pw), sha(process.env.ADMIN_PASSWORD));
  let saved;
  try { saved = JSON.parse(await fs.readFile(FILE, "utf8")); } catch { return false; }
  const hash = await scrypt(pw, Buffer.from(saved.salt, "hex"));
  return crypto.timingSafeEqual(hash, Buffer.from(saved.hash, "hex"));
}

// ---- sessions (in memory: a restart signs everyone out) ----
const sessions = new Map();
export function newSession() {
  const token = crypto.randomBytes(24).toString("hex");
  sessions.set(token, Date.now() + SESSION_MS);
  return token;
}
export function validSession(token) {
  const exp = token && sessions.get(token);
  if (!exp) return false;
  if (exp < Date.now()) { sessions.delete(token); return false; }
  return true;
}
export function endSession(token) { sessions.delete(token); }
export const SESSION_SECONDS = SESSION_MS / 1000;

// ---- login attempt limiting, per IP ----
const fails = new Map();
export function tooManyAttempts(ip) {
  const f = fails.get(ip);
  if (!f) return false;
  if (Date.now() - f.first > WINDOW_MS) { fails.delete(ip); return false; }
  return f.count >= MAX_FAILS;
}
export function recordFail(ip) {
  const f = fails.get(ip);
  if (!f || Date.now() - f.first > WINDOW_MS) fails.set(ip, { count: 1, first: Date.now() });
  else f.count++;
}
export function clearFails(ip) { fails.delete(ip); }
