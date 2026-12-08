/*
 * Admin: comments. Adds to the documents list:
 *   - a "Comments (n)" button on every document (next to Edit and Delete),
 *   - a small panel with the public on/off switch, "export all" and "delete all".
 * Clicking the button opens that document's comments with the commenters' contact details.
 */
const STR = {
  en: {
    comments: "Comments", comments_of: "Comments on “{t}”", back: "Back to the list",
    export: "Export CSV", export_all: "Export all comments (CSV)",
    none: "No comments on this document yet.", email: "Email", phone: "Phone", page: "Page {n}", section: "Section: {s}",
    private_note: "Email and phone number are visible only here, to administrators.",
    del: "Delete", confirm_del: "Delete the comment by {n}? A backup copy is kept on the server.",
    public_on: "Comment form is ON", public_off: "Comment form is OFF",
    hint_on: "Visitors can send comments on every document. Only you can read them here.",
    hint_off: "The comment form is hidden and no new comments are accepted. Existing comments are kept.",
    show_on: "Comments are shown publicly", show_off: "Comments are private (admins only)",
    show_hint_on: "Every visitor can read names, organizations and comments under each document. Email and phone stay private.",
    show_hint_off: "Visitors cannot read any comments. This is the default.",
    show_btn_on: "Make private", show_btn_off: "Show publicly",
    turn_off: "Turn off", turn_on: "Turn on", total: "{n} comment(s) in total.",
    purge: "Delete all comments",
    purge_confirm: "Delete ALL comments on ALL documents, including the contact details? A backup copy is kept on the server. Export them first if you need the records.",
    purge_confirm2: "Are you sure? This empties the comments list completely.",
    purged: "All comments were deleted ({n}).", failed: "Something went wrong. Please try again."
  },
  ar: {
    comments: "التعليقات", comments_of: "التعليقات على «{t}»", back: "العودة إلى القائمة",
    export: "تصدير CSV", export_all: "تصدير كل التعليقات (CSV)",
    none: "لا توجد تعليقات على هذه الوثيقة بعد.", email: "البريد الإلكتروني", phone: "الهاتف", page: "صفحة {n}", section: "القسم: {s}",
    private_note: "البريد الإلكتروني ورقم الهاتف يظهران هنا فقط للمشرفين.",
    del: "حذف", confirm_del: "حذف تعليق {n}؟ تُحفظ نسخة احتياطية على الخادم.",
    public_on: "نموذج التعليقات مفعّل", public_off: "نموذج التعليقات متوقف",
    hint_on: "يمكن للزوار إرسال تعليقات على كل وثيقة، ولا يقرؤها سواك هنا.",
    hint_off: "نموذج التعليقات مخفي ولا تُقبل تعليقات جديدة. التعليقات الحالية محفوظة.",
    show_on: "التعليقات معروضة للعموم", show_off: "التعليقات خاصة (للمشرفين فقط)",
    show_hint_on: "يستطيع كل زائر قراءة الأسماء والجهات والتعليقات أسفل كل وثيقة. يبقى البريد والهاتف خاصَّين.",
    show_hint_off: "لا يستطيع الزوار قراءة أي تعليق. هذا هو الوضع الافتراضي.",
    show_btn_on: "جعلها خاصة", show_btn_off: "عرضها للعموم",
    turn_off: "إيقاف", turn_on: "تفعيل", total: "إجمالي التعليقات: {n}.",
    purge: "حذف كل التعليقات",
    purge_confirm: "حذف كل التعليقات على كل الوثائق بما فيها بيانات التواصل؟ تُحفظ نسخة احتياطية على الخادم. صدّرها أولًا إن كنت تحتاج السجلات.",
    purge_confirm2: "هل أنت متأكد؟ سيتم إفراغ قائمة التعليقات بالكامل.",
    purged: "تم حذف كل التعليقات ({n}).", failed: "حدث خطأ. يرجى المحاولة مرة أخرى."
  }
};

const css = document.createElement("link");
css.rel = "stylesheet"; css.href = "/admin/admin-comments.css";
document.head.appendChild(css);

/** ctx: { app, api, esc, loc, lang(), enter(), leave() } - supplied by admin.js */
export function initComments(ctx) {
  const { app, api, esc, loc } = ctx;
  const t = (k, v) => {
    let s = STR[ctx.lang()][k] || STR.en[k] || k;
    for (const x in v || {}) s = s.split(`{${x}}`).join(v[x]);
    return s;
  };
  const when = (iso) => {
    try { return new Date(iso).toLocaleString(ctx.lang() === "ar" ? "ar-SA-u-ca-gregory" : "en-GB", { dateStyle: "medium", timeStyle: "short" }); }
    catch { return String(iso); }
  };
  let summary = null;

  async function loadSummary() {
    try { summary = await api("GET", "/api/admin/comments/summary"); } catch { summary = null; }
    return summary;
  }
  const label = (n) => (n ? `${t("comments")} (${n})` : t("comments"));
  function refreshLabels() {
    app.querySelectorAll("[data-cm]").forEach((b) => { b.textContent = label(summary?.counts?.[b.dataset.cm] || 0); });
  }

  // ---------- panel on the documents list ----------
  function mountTools(anchor, note) {
    const on = summary.enabled, pub = summary.showPublic === true;
    const box = document.createElement("div");
    box.className = "panel cm-tools";
    box.innerHTML = `<div><strong>${esc(t(on ? "public_on" : "public_off"))}</strong>
        <p class="hint">${esc(t(on ? "hint_on" : "hint_off"))} ${esc(t("total", { n: summary.total }))}</p>
        ${on ? `<p style="margin-top:.6rem"><strong>${esc(t(pub ? "show_on" : "show_off"))}</strong></p>
        <p class="hint">${esc(t(pub ? "show_hint_on" : "show_hint_off"))}</p>` : ""}
        ${note ? `<div class="notice ok" role="status">${esc(note)}</div>` : ""}</div>
      <div class="cm-tool-btns">
        <button class="btn btn-outline" id="cm-toggle">${esc(t(on ? "turn_off" : "turn_on"))}</button>
        ${on ? `<button class="btn btn-outline" id="cm-public">${esc(t(pub ? "show_btn_on" : "show_btn_off"))}</button>` : ""}
        <a class="btn btn-outline" href="/api/admin/comments/export" download>${esc(t("export_all"))}</a>
        <button class="btn btn-danger" id="cm-purge"${summary.total ? "" : " disabled"}>${esc(t("purge"))}</button></div>`;
    if (anchor) anchor.replaceWith(box);
    box.querySelector("#cm-toggle").addEventListener("click", async () => {
      try { await api("POST", "/api/admin/comments/enabled", { enabled: !summary.enabled }); await loadSummary(); mountTools(box); }
      catch { box.insertAdjacentHTML("afterbegin", `<div class="notice error" role="alert">${esc(t("failed"))}</div>`); }
    });
    const pb = box.querySelector("#cm-public");
    if (pb) pb.addEventListener("click", async () => {
      try { await api("POST", "/api/admin/comments/public", { public: !pub }); await loadSummary(); mountTools(box); }
      catch { box.insertAdjacentHTML("afterbegin", `<div class="notice error" role="alert">${esc(t("failed"))}</div>`); }
    });
    box.querySelector("#cm-purge").addEventListener("click", async () => {
      if (!confirm(t("purge_confirm")) || !confirm(t("purge_confirm2"))) return;
      try {
        const r = await api("POST", "/api/admin/comments/purge", {});
        await loadSummary(); refreshLabels(); mountTools(box, t("purged", { n: r.removed }));
      } catch { box.insertAdjacentHTML("afterbegin", `<div class="notice error" role="alert">${esc(t("failed"))}</div>`); }
    });
    return box;
  }

  /** Call right after the documents list has been drawn. */
  async function enhance(docs) {
    app.querySelectorAll("[data-del]").forEach((del) => {
      const id = del.dataset.del;
      const b = document.createElement("button");
      b.className = "btn btn-outline"; b.dataset.cm = id; b.textContent = t("comments");
      b.addEventListener("click", () => openDoc(docs.find((d) => d.id === id)));
      del.before(b);
    });
    if (!(await loadSummary())) return;
    const list = app.querySelector(".panel");
    if (!list || !list.isConnected) return;               // the admin already moved to another screen
    const holder = document.createElement("div");
    list.before(holder);
    mountTools(holder);
    refreshLabels();
  }

  // ---------- one document's comments ----------
  function cardHtml(c) {
    const chips = [c.page ? t("page", { n: c.page }) : "", c.section ? t("section", { s: c.section }) : ""].filter(Boolean);
    return `<article class="cm-card" data-id="${esc(c.id)}">
      <header class="cm-head"><strong dir="auto">${esc(c.name)}</strong><span class="cm-org" dir="auto">${esc(c.organization)}</span><time datetime="${esc(c.date)}">${esc(when(c.date))}</time></header>
      <dl class="cm-contact">
        <div><dt>${esc(t("email"))}</dt><dd dir="ltr"><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></dd></div>
        <div><dt>${esc(t("phone"))}</dt><dd dir="ltr"><a href="tel:${esc(c.phone)}">${esc(c.phone)}</a></dd></div>
        ${chips.map((x) => `<div><dd class="cm-chip">${esc(x)}</dd></div>`).join("")}
      </dl>
      <p class="cm-body" dir="auto">${esc(c.comment)}</p>
      <button class="btn btn-danger" data-rm="${esc(c.id)}">${esc(t("del"))}</button></article>`;
  }

  async function openDoc(doc) {
    ctx.enter();
    const exportUrl = `/api/admin/comments/export?doc=${encodeURIComponent(doc.id)}`;
    app.innerHTML = `<div class="bar"><h1>${esc(t("comments_of", { t: loc(doc.title) }))}</h1>
        <div class="cm-tool-btns"><a class="btn btn-outline" href="${exportUrl}" download>${esc(t("export"))}</a>
        <button class="btn btn-outline" id="cm-back">${esc(t("back"))}</button></div></div>
      <p class="hint cm-private">${esc(t("private_note"))}</p>
      <div id="cm-list" class="cm-cards"></div>`;
    document.getElementById("cm-back").addEventListener("click", () => ctx.leave());
    const holder = document.getElementById("cm-list");
    let comments;
    try { comments = (await api("GET", `/api/admin/comments?doc=${encodeURIComponent(doc.id)}`)).comments; }
    catch { holder.innerHTML = `<div class="notice error" role="alert">${esc(t("failed"))}</div>`; return; }

    const paint = () => {
      holder.innerHTML = comments.length ? comments.map(cardHtml).join("") : `<div class="panel"><p class="empty">${esc(t("none"))}</p></div>`;
      holder.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", async () => {
        const c = comments.find((x) => x.id === b.dataset.rm);
        if (!confirm(t("confirm_del", { n: c.name }))) return;
        try { await api("DELETE", "/api/admin/comments/" + encodeURIComponent(c.id)); comments = comments.filter((x) => x.id !== c.id); paint(); }
        catch { holder.insertAdjacentHTML("afterbegin", `<div class="notice error" role="alert">${esc(t("failed"))}</div>`); }
      }));
    };
    paint();
  }

  return { enhance };
}
