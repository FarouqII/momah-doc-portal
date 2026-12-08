/*
 * Builds site/data/search-index.json from the PDFs listed in site/data/documents.json,
 * and checks the catalogue for common mistakes. Run:  npm run index
 * (This runs on the developer's machine only. The deployed site needs no Node.)
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.join(root, "site");
const catalogPath = path.join(site, "data/documents.json");

const catalog = JSON.parse(await fs.readFile(catalogPath, "utf8"));
const docs = catalog.documents || [];
const warnings = [];
const warn = (m) => {
  warnings.push(m);
  console.warn("  ! " + m);
};
const exists = (p) =>
  fs.access(p).then(
    () => true,
    () => false,
  );

// Catalogue checks
const seen = new Set();
for (const d of docs) {
  if (!d.id || !/^[a-z0-9-]+$/.test(d.id))
    warn(
      `Document id "${d.id}" must use only lowercase letters, digits and hyphens.`,
    );
  if (seen.has(d.id)) warn(`Duplicate id "${d.id}".`);
  seen.add(d.id);
  if (!["manuals", "drawings"].includes(d.section))
    warn(`"${d.id}": section must be "manuals" or "drawings".`);
  if (!d.title || !(d.title.en || d.title.ar))
    warn(`"${d.id}": missing title.`);
}

const out = { generated: new Date().toISOString(), docs: [] };
console.log(`Indexing ${docs.length} document(s)…`);

for (const d of docs) {
  for (const k of ["excel", "word", "word_ar", "other"])
    if (d[k] && !(await exists(path.join(site, d[k]))))
      warn(`"${d.id}": ${k} file not found (${d[k]}).`);
  for (const lang of ["en", "ar"])
    await indexPdf(d, lang === "ar" ? "pdf_ar" : "pdf", lang);
}

async function indexPdf(d, field, lang) {
  const pdfPath = path.join(site, d[field] || "");
  if (!d[field]) return; // nothing to index (e.g. spreadsheet-only entry, or no Arabic PDF)
  if (!(await exists(pdfPath))) {
    warn(`"${d.id}": PDF file not found (${d[field]}).`);
    return;
  }

  const data = new Uint8Array(await fs.readFile(pdfPath));
  const pdf = await pdfjs.getDocument({
    data,
    useSystemFonts: true,
    verbosity: 0,
  }).promise;

  const pages = [];
  let chars = 0;
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((it) => it.str + (it.hasEOL ? "\n" : " "))
      .join("")
      .replace(/\s+/g, " ")
      .trim()
      .normalize("NFKC");
    chars += text.length;
    pages.push(text);
    page.cleanup();
  }
  const outline = await pdf.getOutline();
  await pdf.destroy();

  if (chars < 20 * pdf.numPages)
    warn(
      `"${d.id}": very little text found - it may be a scanned PDF (not searchable).`,
    );
  if (!outline || !outline.length)
    warn(
      `"${d.id}": the PDF has no bookmarks, so the viewer will show no table of contents. Export it from Word with "Create bookmarks using Headings".`,
    );

  out.docs.push({ id: d.id, ...(lang === "ar" ? { lang: "ar" } : {}), pages });
  console.log(
    `  ✓ ${d.id}${lang === "ar" ? " (ar)" : ""}: ${pdf.numPages} pages, ${outline?.length ?? 0} top-level bookmarks`,
  );
}

await fs.writeFile(
  path.join(site, "data/search-index.json"),
  JSON.stringify(out),
);
const kb = Math.round(
  (await fs.stat(path.join(site, "data/search-index.json"))).size / 1024,
);
console.log(
  `\nWrote site/data/search-index.json (${kb} KB) with ${out.docs.length} document(s).`,
);
console.log(
  warnings.length
    ? `${warnings.length} warning(s) - see above.`
    : "No warnings.",
);
