/* Admin screens: sign in, list documents, add / edit / delete. Plain JavaScript, no build step. */
import { initComments } from "./admin-comments.js";

const STR = {
  en: {
    title: "Documents admin", lang: "العربية", logout: "Sign out",
    login_title: "Admin sign in", password: "Password", sign_in: "Sign in",
    docs_title: "Documents", add: "Add document", none: "No documents yet.",
    col_title: "Title", col_section: "Section", col_files: "Files", col_actions: "Actions",
    view: "View on site", edit: "Edit", del: "Delete",
    confirm_delete: "Delete “{t}”? Its files are moved to a recovery folder on the server.",
    form_add: "Add a document", form_edit: "Edit document",
    section: "Section", manuals: "Manuals", drawings: "Drawings",
    files: "Files", files_hint: "Add the PDF (readers open it on the site) and any original files you have. At least one file is required.",
    pdf: "PDF file", word: "Word file", excel: "Excel file", other: "CAD / other file",
    pdf_ar: "Arabic PDF", word_ar: "Arabic Word file",
    ar_group: "Arabic version (optional)",
    ar_hint: "Add the Arabic PDF, the Arabic Word file, or both. The files above are treated as the English version. Readers can switch the document language on the document page.",
    other_hint: "For drawings and originals: DWG, DXF, DWF, RVT, IFC, ZIP, PNG, JPG or TIFF. Readers can download it (it is not shown in the browser). Several files? Put them in one ZIP.",
    current: "Current file:", replace: "Choose a new file to replace it", remove: "Remove this file",
    title_en: "Title (English)", title_ar: "Title (Arabic)", title_hint: "Optional. If you leave both empty, the file name is used.",
    desc_en: "Description (English)", desc_ar: "Description (Arabic)", desc_hint: "Write at least one language: a short summary of what the document contains.",
    save: "Save", cancel: "Cancel", back: "Back to the list",
    reading: "Reading the PDF so search can find its text… page {n} of {total}",
    pdf_ok: "PDF ready: {pages} pages with searchable text.",
    no_outline: "This PDF has no bookmarks, so readers will not get a table of contents. In Word, export with “Create bookmarks using Headings”.",
    scanned: "Very little text was found. This may be a scanned PDF, so search will not find its content.",
    pdf_failed: "The PDF text could not be read here. The document will still be added, but search will not find its content.",
    uploading: "Uploading file {n} of {total}…", saving: "Saving…",
    saved: "Saved. The document is live on the site.", open_site: "Open on the site",
    e_bad_login: "Incorrect password.", e_too_many: "Too many attempts. Try again in 15 minutes.",
    e_need_file: "Add at least one file.", e_need_description: "Write a description in English or Arabic.",
    e_bad_file: "This file type is not allowed, or the file is damaged.", e_too_large: "The file is too large.",
    e_not_found: "Document not found.", e_bad_section: "Choose a section.", e_unauthorized: "Your session has expired. Please sign in again.",
    e_generic: "Something went wrong. Please try again."
  },
  ar: {
    title: "إدارة الوثائق", lang: "English", logout: "تسجيل الخروج",
    login_title: "تسجيل دخول المشرف", password: "كلمة المرور", sign_in: "دخول",
    docs_title: "الوثائق", add: "إضافة وثيقة", none: "لا توجد وثائق بعد.",
    col_title: "العنوان", col_section: "القسم", col_files: "الملفات", col_actions: "إجراءات",
    view: "عرض في الموقع", edit: "تعديل", del: "حذف",
    confirm_delete: "حذف «{t}»؟ سيتم نقل ملفاتها إلى مجلد استرجاع على الخادم.",
    form_add: "إضافة وثيقة", form_edit: "تعديل الوثيقة",
    section: "القسم", manuals: "الأدلة", drawings: "المخططات",
    files: "الملفات", files_hint: "أضف ملف PDF (يقرأه الزوار عبر الموقع) وأي ملفات أصلية لديك. ملف واحد على الأقل مطلوب.",
    pdf: "ملف PDF", word: "ملف Word", excel: "ملف Excel", other: "ملف CAD / ملف آخر",
    pdf_ar: "PDF عربي", word_ar: "ملف Word عربي",
    ar_group: "النسخة العربية (اختياري)",
    ar_hint: "أضف ملف PDF العربي أو ملف Word العربي أو كليهما. تُعتبر الملفات أعلاه النسخة الإنجليزية. يستطيع القراء تبديل لغة الوثيقة من صفحة الوثيقة.",
    other_hint: "للمخططات والملفات الأصلية: DWG أو DXF أو DWF أو RVT أو IFC أو ZIP أو PNG أو JPG أو TIFF. يمكن للقراء تنزيله (لا يُعرض في المتصفح). لديك عدة ملفات؟ ضعها في ملف ZIP واحد.",
    current: "الملف الحالي:", replace: "اختر ملفًا جديدًا لاستبداله", remove: "إزالة هذا الملف",
    title_en: "العنوان (بالإنجليزية)", title_ar: "العنوان (بالعربية)", title_hint: "اختياري. إذا تركت الحقلين فارغين يُستخدم اسم الملف.",
    desc_en: "الوصف (بالإنجليزية)", desc_ar: "الوصف (بالعربية)", desc_hint: "اكتب بإحدى اللغتين على الأقل ملخصًا قصيرًا لمحتوى الوثيقة.",
    save: "حفظ", cancel: "إلغاء", back: "العودة إلى القائمة",
    reading: "جارٍ قراءة ملف PDF ليتمكن البحث من إيجاد نصه… صفحة {n} من {total}",
    pdf_ok: "ملف PDF جاهز: {pages} صفحة بنص قابل للبحث.",
    no_outline: "لا يحتوي ملف PDF هذا على إشارات مرجعية، لذلك لن يحصل القراء على فهرس للمحتويات. في Word اختر التصدير مع «إنشاء إشارات مرجعية باستخدام العناوين».",
    scanned: "تم العثور على نص قليل جدًا. قد يكون الملف ممسوحًا ضوئيًا، لذلك لن يجد البحث محتواه.",
    pdf_failed: "تعذرت قراءة نص ملف PDF هنا. ستتم إضافة الوثيقة، لكن البحث لن يجد محتواها.",
    uploading: "جارٍ رفع الملف {n} من {total}…", saving: "جارٍ الحفظ…",
    saved: "تم الحفظ. الوثيقة منشورة الآن في الموقع.", open_site: "فتح في الموقع",
    e_bad_login: "كلمة المرور غير صحيحة.", e_too_many: "محاولات كثيرة. حاول بعد 15 دقيقة.",
    e_need_file: "أضف ملفًا واحدًا على الأقل.", e_need_description: "اكتب وصفًا بالإنجليزية أو بالعربية.",
    e_bad_file: "نوع الملف غير مسموح به أو أن الملف تالف.", e_too_large: "حجم الملف كبير جدًا.",
    e_not_found: "الوثيقة غير موجودة.", e_bad_section: "اختر القسم.", e_unauthorized: "انتهت الجلسة. يرجى تسجيل الدخول من جديد.",
    e_generic: "حدث خطأ. يرجى المحاولة مرة أخرى."
  }
};
const KINDS = ["pdf", "word", "excel", "other", "pdf_ar", "word_ar"];
const ACCEPT = { pdf: ".pdf,application/pdf", word: ".docx,.doc", excel: ".xlsx,.xls", other: ".dwg,.dxf,.dwf,.rvt,.ifc,.zip,.png,.jpg,.jpeg,.tif,.tiff", pdf_ar: ".pdf,application/pdf", word_ar: ".docx,.doc" };
const SLOTS = { manuals: ["pdf", "word", "excel", "pdf_ar", "word_ar"], drawings: ["pdf", "other", "pdf_ar"] };   // upload slots shown per section

let lang = (() => { try { const l = localStorage.getItem("portal-lang"); return l === "en" || l === "ar" ? l : "ar"; } catch { return "ar"; } })();
let view = "login", docs = [];
const app = document.getElementById("app");
const t = (k, v) => { let s = STR[lang][k] || STR.en[k] || k; for (const x in v || {}) s = s.split(`{${x}}`).join(v[x]); return s; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const loc = (o) => (o && (o[lang] || o.en || o.ar)) || "";

// ---------- API ----------
class ApiError extends Error { constructor(code, status) { super(code); this.code = code; this.status = status; } }
async function api(method, url, body, raw) {
  const res = await fetch(url, {
    method,
    headers: { "X-Admin": "1", ...(body && !raw ? { "Content-Type": "application/json" } : {}) },
    body: raw ? body : body ? JSON.stringify(body) : undefined
  });
  let data = {};
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    if (res.status === 401 && data.error === "unauthorized") { show("login", t("e_unauthorized")); }
    throw new ApiError(data.error || "generic", res.status);
  }
  return data;
}
const errText = (e) => (STR.en["e_" + e.code] ? t("e_" + e.code) : t("e_generic"));
// Comments screens live in admin-comments.js
const comments = initComments({
  app, api, esc, loc, lang: () => lang,
  enter: () => { view = "form"; chrome(); },
  leave: () => show("list")
});

// ---------- chrome ----------
/** Floating pill with the document's name, shown while editing once the heading has scrolled out of view. */
let stickyPill = null, stickyWatch = null;
function clearSticky() {
  if (stickyWatch) { stickyWatch.disconnect(); stickyWatch = null; }
  if (stickyPill) { stickyPill.remove(); stickyPill = null; }
}
function watchHeading(h1, text) {
  clearSticky();
  if (!h1 || !text || !("IntersectionObserver" in window)) return;
  stickyPill = document.createElement("div");
  stickyPill.className = "sticky-title"; stickyPill.setAttribute("aria-hidden", "true"); stickyPill.textContent = text;
  document.body.appendChild(stickyPill);
  stickyWatch = new IntersectionObserver((entries) => {
    const e = entries[0];
    stickyPill.classList.toggle("show", !e.isIntersecting && e.boundingClientRect.bottom < 0);
  });
  stickyWatch.observe(h1);
}
function chrome() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.title = t("title");
  clearSticky();
  const lb = document.getElementById("lang-btn"); lb.textContent = t("lang"); lb.hidden = view === "form";
  const ob = document.getElementById("logout-btn"); ob.textContent = t("logout"); ob.hidden = view === "login";
}
document.getElementById("lang-btn").addEventListener("click", () => {
  lang = lang === "ar" ? "en" : "ar";
  try { localStorage.setItem("portal-lang", lang); } catch { /* ignore */ }
  show(view);
});
document.getElementById("logout-btn").addEventListener("click", async () => { try { await api("POST", "/api/logout"); } catch { /* ignore */ } show("login"); });

async function show(name, message) {
  view = name; chrome();
  if (name === "login") return renderLogin(message);
  if (name === "list") { try { docs = (await api("GET", "/api/documents")).documents; } catch { return; } return renderList(message); }
}

// ---------- login ----------
function renderLogin(message) {
  app.innerHTML = `<form class="panel narrow" id="login" novalidate>
    <h1>${esc(t("login_title"))}</h1>
    ${message ? `<div class="notice warn" role="alert">${esc(message)}</div>` : ""}
    <div class="field"><label for="pw">${esc(t("password"))}</label><input id="pw" type="password" autocomplete="current-password" required></div>
    <div id="login-err"></div>
    <button class="btn" type="submit">${esc(t("sign_in"))}</button></form>`;
  const pw = document.getElementById("pw"); pw.focus();
  document.getElementById("login").addEventListener("submit", async (e) => {
    e.preventDefault();
    try { await api("POST", "/api/login", { password: pw.value }); show("list"); }
    catch (err) { document.getElementById("login-err").innerHTML = `<div class="notice error" role="alert">${esc(errText(err))}</div>`; pw.select(); }
  });
}

// ---------- list ----------
const FORMAT = { pdf: "PDF", word: "Word", excel: "Excel", pdf_ar: "PDF-AR", word_ar: "Word-AR" };
function formats(d) { return KINDS.filter((k) => d[k]).map((k) => FORMAT[k] || d[k].split(".").pop().toUpperCase()).join(" · "); }

function renderList(message) {
  const rows = docs.map((d) => `<tr>
      <td><strong>${esc(loc(d.title))}</strong></td>
      <td>${esc(t(d.section))}</td><td>${esc(formats(d))}</td>
      <td class="row-actions">
        <a class="btn btn-outline" href="/document.html?id=${encodeURIComponent(d.id)}" target="_blank" rel="noopener">${esc(t("view"))}</a>
        <button class="btn btn-outline" data-edit="${esc(d.id)}">${esc(t("edit"))}</button>
        <button class="btn btn-danger" data-del="${esc(d.id)}">${esc(t("del"))}</button></td></tr>`).join("");
  app.innerHTML = `<div class="bar"><h1>${esc(t("docs_title"))}</h1><button class="btn" id="add">${esc(t("add"))}</button></div>
    ${message ? `<div class="notice ok" role="status">${message}</div>` : ""}
    <div class="panel">${docs.length
      ? `<div class="table-wrap"><table class="docs"><thead><tr><th>${esc(t("col_title"))}</th><th>${esc(t("col_section"))}</th><th>${esc(t("col_files"))}</th><th>${esc(t("col_actions"))}</th></tr></thead><tbody>${rows}</tbody></table></div>`
      : `<p class="empty">${esc(t("none"))}</p>`}</div>`;
  document.getElementById("add").addEventListener("click", () => renderForm(null));
  app.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => renderForm(docs.find((d) => d.id === b.dataset.edit))));
  app.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", async () => {
    const d = docs.find((x) => x.id === b.dataset.del);
    if (!confirm(t("confirm_delete", { t: loc(d.title) }))) return;
    try { await api("DELETE", "/api/documents/" + encodeURIComponent(d.id)); show("list"); }
    catch (err) { renderList(); app.insertAdjacentHTML("afterbegin", `<div class="notice error" role="alert">${esc(errText(err))}</div>`); }
  }));

  comments.enhance(docs);
}

// ---------- PDF text extraction (runs in the admin's browser using the site's own PDF.js) ----------
async function extractPdf(file, onProgress) {
  const pdfjs = await import("/vendor/pdfjs/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/vendor/pdfjs/build/pdf.worker.mjs";
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const pdf = await task.promise;
  const pages = []; let chars = 0;
  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress(i, pdf.numPages);
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items.map((it) => it.str + (it.hasEOL ? "\n" : " ")).join("").replace(/\s+/g, " ").trim().normalize("NFKC");
    chars += text.length; pages.push(text); page.cleanup();
  }
  const outline = await pdf.getOutline();
  await task.destroy();
  return { pages, chars, hasOutline: Boolean(outline && outline.length) };
}

// ---------- add / edit form ----------
function renderForm(doc) {
  view = "form"; chrome();
  window.scrollTo(0, 0);   // the form opens at the top, not wherever the list was scrolled to
  const editing = Boolean(doc);
  const st = { files: {}, remove: new Set(), pages: null, pagesAr: null, busy: false };

  const fileRows = KINDS.map((k) => `${k === "pdf_ar" ? `<div class="ar-group" data-kind="ar_group"><h3>${esc(t("ar_group"))}</h3><p class="hint">${esc(t("ar_hint"))}</p></div>` : ""}<div class="filerow" data-kind="${k}">
      <label for="f-${k}"><strong>${esc(t(k))}</strong></label>
      ${editing && doc[k] ? `<div class="current">${esc(t("current"))} <a href="/${esc(doc[k])}" target="_blank" rel="noopener">${esc(doc[k].split("/").pop())}</a>
        <label><input type="checkbox" data-remove="${k}"> ${esc(t("remove"))}</label></div>` : ""}
      <input id="f-${k}" type="file" accept="${ACCEPT[k]}" ${editing && doc[k] ? `aria-describedby="rep-${k}"` : ""}>
      ${editing && doc[k] ? `<p class="hint" id="rep-${k}">${esc(t("replace"))}</p>` : ""}
      ${k === "other" ? `<p class="hint">${esc(t("other_hint"))}</p>` : ""}
      ${k === "pdf" || k === "pdf_ar" ? `<div id="${k}-notes"></div>` : ""}</div>`).join("");

  const v = doc || { section: "manuals", title: {}, description: {} };
  app.innerHTML = `<div class="bar"><h1>${esc(t(editing ? "form_edit" : "form_add"))}</h1><button class="btn btn-outline" id="back">${esc(t("back"))}</button></div>
    <form class="panel" id="doc-form" novalidate>
      <fieldset class="field"><legend>${esc(t("section"))}</legend><div class="radios">
        ${["manuals", "drawings"].map((s) => `<label><input type="radio" name="section" value="${s}" ${v.section === s ? "checked" : ""}> ${esc(t(s))}</label>`).join("")}
      </div></fieldset>
      <fieldset><legend>${esc(t("files"))}</legend><p class="hint">${esc(t("files_hint"))}</p>${fileRows}</fieldset>
      <div class="cols">
        <div class="field"><label for="title-en">${esc(t("title_en"))}</label><input id="title-en" type="text" lang="en" dir="ltr" maxlength="200" value="${esc(v.title.en || "")}"></div>
        <div class="field"><label for="title-ar">${esc(t("title_ar"))}</label><input id="title-ar" type="text" lang="ar" dir="rtl" maxlength="200" value="${esc(v.title.ar || "")}"></div>
      </div>
      <p class="hint" style="margin-top:-.5rem;margin-bottom:1rem">${esc(t("title_hint"))}</p>
      <div class="cols">
        <div class="field"><label for="desc-en">${esc(t("desc_en"))}</label><textarea id="desc-en" lang="en" dir="ltr" maxlength="2000">${esc(v.description.en || "")}</textarea></div>
        <div class="field"><label for="desc-ar">${esc(t("desc_ar"))}</label><textarea id="desc-ar" lang="ar" dir="rtl" maxlength="2000">${esc(v.description.ar || "")}</textarea></div>
      </div>
      <p class="hint">${esc(t("desc_hint"))}</p>
      <div id="form-msg" role="status" aria-live="polite"></div>
      <div class="actions"><button class="btn" type="submit" id="save">${esc(t("save"))}</button>
        <button class="btn btn-outline" type="button" id="cancel">${esc(t("cancel"))}</button></div>
    </form>`;

  const $ = (id) => document.getElementById(id);
  const msg = (cls, html) => { $("form-msg").innerHTML = html ? `<div class="notice ${cls}">${html}</div>` : ""; };
  const back = () => show("list");
  $("back").addEventListener("click", back); $("cancel").addEventListener("click", back);
  if (editing) watchHeading(app.querySelector(".bar h1"), (lang === "ar" ? doc.title.ar || doc.title.en : doc.title.en || doc.title.ar) || doc.id);

  app.querySelectorAll("[data-remove]").forEach((c) => c.addEventListener("change", () => { c.checked ? st.remove.add(c.dataset.remove) : st.remove.delete(c.dataset.remove); }));
    KINDS.forEach((k) => $("f-" + k).addEventListener("change", (e) => { st.files[k] = e.target.files[0] || null; syncSlots(); }));

  const syncSlots = () => {
    const sec = app.querySelector('input[name="section"]:checked')?.value || "manuals";
    KINDS.forEach((k) => {
      const keep = SLOTS[sec].includes(k) || st.files[k] || (editing && doc[k] && !st.remove.has(k));
      app.querySelector(`[data-kind="${k}"]`).hidden = !keep;
    });
    app.querySelector('[data-kind="ar_group"]').hidden = app.querySelector('[data-kind="pdf_ar"]').hidden && app.querySelector('[data-kind="word_ar"]').hidden;
  };
  app.querySelectorAll('input[name="section"]').forEach((r) => r.addEventListener("change", syncSlots));
  app.querySelectorAll("[data-remove]").forEach((c) => c.addEventListener("change", syncSlots));
  syncSlots();

  ["pdf", "pdf_ar"].forEach((kind) => $("f-" + kind).addEventListener("change", async (e) => {
    const key = kind === "pdf" ? "pages" : "pagesAr";
    const file = e.target.files[0]; st[key] = null;
    const notes = $(kind + "-notes"); notes.innerHTML = "";
    if (!file) return;
    st.busy = true; $("save").disabled = true;
    try {
      const r = await extractPdf(file, (n, total) => { notes.innerHTML = `<div class="notice info">${esc(t("reading", { n, total }))}</div>`; });
      st[key] = r.pages;
      let html = `<div class="notice ok">${esc(t("pdf_ok", { pages: r.pages.length }))}</div>`;
      if (r.chars < 20 * r.pages.length) html += `<div class="notice warn">${esc(t("scanned"))}</div>`;
      if (!r.hasOutline) html += `<div class="notice warn">${esc(t("no_outline"))}</div>`;
      notes.innerHTML = html;
    } catch (err) {
      console.error(err);
      notes.innerHTML = `<div class="notice warn">${esc(t("pdf_failed"))}</div>`;
    }
    st.busy = false; $("save").disabled = false;
  }));

  $("doc-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (st.busy) return;
    const body = {
      section: app.querySelector('input[name="section"]:checked')?.value,
      title: { en: $("title-en").value, ar: $("title-ar").value },
      description: { en: $("desc-en").value, ar: $("desc-ar").value },
      files: {}, remove: [...st.remove]
    };
    const remaining = KINDS.filter((k) => st.files[k] || (editing && doc[k] && !st.remove.has(k)));
    if (!remaining.length) return msg("error", esc(t("e_need_file")));
    if (!body.description.en.trim() && !body.description.ar.trim()) { $("desc-en").focus(); return msg("error", esc(t("e_need_description"))); }

    $("save").disabled = true;
    try {
      const todo = KINDS.filter((k) => st.files[k]);
      for (let i = 0; i < todo.length; i++) {
        msg("info", esc(t("uploading", { n: i + 1, total: todo.length })));
        const f = st.files[todo[i]];
        body.files[todo[i]] = (await api("PUT", `/api/upload?kind=${todo[i]}&name=${encodeURIComponent(f.name)}`, f, true)).token;
      }
      if (st.pages && st.files.pdf) body.pages = st.pages;
      if (st.pagesAr && st.files.pdf_ar) body.pagesAr = st.pagesAr;
      msg("info", esc(t("saving")));
      const res = editing ? await api("PUT", "/api/documents/" + encodeURIComponent(doc.id), body) : await api("POST", "/api/documents", body);
      const link = `<a href="/document.html?id=${encodeURIComponent(res.entry.id)}" target="_blank" rel="noopener">${esc(t("open_site"))}</a>`;
      show("list", `${esc(t("saved"))} ${link}`);
    } catch (err) {
      $("save").disabled = false;
      if (err.code !== "unauthorized") msg("error", esc(errText(err)));
    }
  });
  $(editing ? "title-en" : "f-pdf").focus({ preventScroll: true });
}

// ---------- start ----------
(async () => {
  chrome();
  try { const s = await (await fetch("/api/session")).json(); show(s.authenticated ? "list" : "login"); }
  catch { show("login"); }
})();
