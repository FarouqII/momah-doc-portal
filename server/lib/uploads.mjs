import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { DATA, MAX_UPLOAD, AppError } from "./config.mjs";

const TMP = path.join(DATA, "tmp");
const EXT = {
  pdf: [".pdf"],
  word: [".docx", ".doc"],
  excel: [".xlsx", ".xls"],
  pdf_ar: [".pdf"], word_ar: [".docx", ".doc"],
  other: [
    ".dwg",
    ".dxf",
    ".dwf",
    ".rvt",
    ".ifc",
    ".zip",
    ".png",
    ".jpg",
    ".jpeg",
    ".tif",
    ".tiff",
  ],
};
const tokens = new Map(); // token -> { path, name, kind, size }

export const KINDS = Object.keys(EXT);

/** Checks the first bytes of the file so a renamed .exe cannot pass as a document. */
async function looksValid(file, ext) {
  const fh = await fsp.open(file, "r");
  try {
    const buf = Buffer.alloc(1024);
    const { bytesRead } = await fh.read(buf, 0, 1024, 0);
    const head = buf.subarray(0, bytesRead);
    if (ext === ".pdf") return head.includes("%PDF-");
    if (ext === ".docx" || ext === ".xlsx")
      return (
        head.length > 4 &&
        head[0] === 0x50 &&
        head[1] === 0x4b &&
        head[2] === 0x03 &&
        head[3] === 0x04
      );
    const ole =
      head.length > 8 &&
      head
        .subarray(0, 8)
        .equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
    if (ext === ".doc" || ext === ".xls" || ext === ".rvt") return ole;
    if (ext === ".dwg")
      return head.subarray(0, 4).toString("latin1") === "AC10";
    if (ext === ".dxf")
      return /SECTION|AutoCAD Binary DXF/.test(head.toString("latin1"));
    if (ext === ".dwf")
      return head.subarray(0, 6).toString("latin1") === "(DWF V";
    if (ext === ".ifc") return head.toString("latin1").includes("ISO-10303-21");
    if (ext === ".zip")
      return (
        head.length > 4 &&
        head[0] === 0x50 &&
        head[1] === 0x4b &&
        head[2] === 0x03 &&
        head[3] === 0x04
      );
    if (ext === ".png")
      return (
        head.length > 8 &&
        head[0] === 0x89 &&
        head.subarray(1, 4).toString("latin1") === "PNG"
      );
    if (ext === ".jpg" || ext === ".jpeg")
      return (
        head.length > 3 &&
        head[0] === 0xff &&
        head[1] === 0xd8 &&
        head[2] === 0xff
      );
    if (ext === ".tif" || ext === ".tiff") {
      const h = head.subarray(0, 4).toString("latin1");
      return h === "II*\0" || h === "MM\0*";
    }
    return false;
  } finally {
    await fh.close();
  }
}

/** Streams one file from the request body into a temp file and returns a token for it. */
export async function receive(req, kind, name) {
  const ext = path.extname(name).toLowerCase();
  if (!EXT[kind] || !EXT[kind].includes(ext))
    throw new AppError(400, "bad_file");
  const declared = Number(req.headers["content-length"]);
  if (declared > MAX_UPLOAD) throw new AppError(413, "too_large");

  await fsp.mkdir(TMP, { recursive: true });
  const token = crypto.randomBytes(16).toString("hex");
  const file = path.join(TMP, token);
  let size = 0,
    tooBig = false;
  const out = fs.createWriteStream(file);

  await new Promise((resolve, reject) => {
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_UPLOAD && !tooBig) {
        tooBig = true;
        req.unpipe(out);
        out.destroy();
        resolve();
      }
    });
    req.on("error", reject);
    out.on("error", reject);
    out.on("finish", resolve);
    req.pipe(out);
  });

  if (tooBig) {
    await fsp.rm(file, { force: true });
    throw new AppError(413, "too_large");
  }
  if (size === 0 || !(await looksValid(file, ext))) {
    await fsp.rm(file, { force: true });
    throw new AppError(400, "bad_file");
  }

  tokens.set(token, { path: file, name, kind, size });
  return { token, name, size };
}

/** Looks up an uploaded file by token (it stays valid until used or cleaned up). */
export function take(token, kind) {
  const t = tokens.get(token);
  if (!t || t.kind !== kind) throw new AppError(400, "bad_file");
  return t;
}
export function release(token) {
  tokens.delete(token);
}

/** Deletes leftover temp files from earlier runs. */
export async function cleanup() {
  try {
    for (const f of await fsp.readdir(TMP))
      await fsp.rm(path.join(TMP, f), { force: true });
  } catch {
    /* no temp folder yet */
  }
}
