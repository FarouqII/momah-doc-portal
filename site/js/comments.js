/*
 * Comments section for the document page.
 * Self-contained: it brings its own wording (Arabic + English) and stylesheet, so the rest of the site is untouched.
 * It talks to the portal service (api/comments). On a static-only deployment that service does not exist,
 * and the section simply stays hidden.
 */
(function () {
  if (!window.Portal) return;
  var docId = new URLSearchParams(location.search).get("id");
  var main = document.getElementById("main");
  if (!docId || !main) return;

  var MAX_COMMENT = 2000;

  var S = {
    en: {
      title: "Comments and feedback",
      intro_private: "Ask a question or share feedback about this document. Your message is sent to the portal administrators only; it is not published on the site.",
      privacy_private: "Your details are sent only to the portal administrators and are never shown on the site.",
      thanks_private: "Thank you. Your message has been sent to the administrators.",
      submit_private: "Send", sending: "Sending…",
      intro: "Ask a question or share feedback about this document. Comments are published straight away and can be read by everyone who opens this page.",
      required_note: "Fields marked * are required.",
      f_name: "Full name", f_org: "Organization", f_email: "Email address", f_phone: "Phone number",
      f_comment: "Your comment", f_page: "Page", f_section: "Section", optional: "optional",
      hint_public: "Shown publicly with your comment.", hint_private: "Not shown publicly. Visible only to the portal administrators.",
      hint_page: "Lets readers jump to the page you mean.",
      privacy: "Your name and organization are shown publicly together with your comment. Your email address and phone number are never shown on the site; only the portal administrators can see them.",
      consent: "I agree that my details are collected and used as described above.",
      submit: "Post comment", posting: "Posting…",
      thanks: "Thank you. Your comment has been posted.",
      empty: "No comments yet. Be the first to comment.",
      show_more: "Show more comments", go_page: "Go to page {n} in the document", page: "Page {n}", section: "Section: {s}",
      chars: "{n} / {max}", list_label: "Comments",
      e_bad_name: "Enter your full name.", e_bad_organization: "Enter your organization.",
      e_bad_email: "Enter a valid email address.", e_bad_phone: "Enter a valid phone number, for example +966 5X XXX XXXX.",
      e_bad_comment: "Write your comment (up to {max} characters).", e_too_many_links: "Please include no more than two links.",
      e_bad_page: "Enter a page number, or leave it empty.", e_bad_section: "The section is too long.",
      e_need_consent: "Please tick the box to agree.", e_too_fast: "That was very quick. Please wait a moment and try again.",
      e_rate_limited: "Too many comments from your connection. Please try again later.", e_duplicate: "This comment has already been posted.",
      e_disabled: "Comments are closed.", e_full: "Comments cannot be accepted right now.", e_generic: "Something went wrong. Please try again."
    },
    ar: {
      title: "التعليقات والملاحظات",
      intro_private: "اطرح سؤالًا أو شارك ملاحظاتك حول هذه الوثيقة. تصل رسالتك إلى مشرفي البوابة فقط ولا تُنشر في الموقع.",
      privacy_private: "تصل بياناتك إلى مشرفي البوابة فقط ولا تظهر في الموقع أبدًا.",
      thanks_private: "شكرًا لك. تم إرسال رسالتك إلى المشرفين.",
      submit_private: "إرسال", sending: "جارٍ الإرسال…",
      intro: "اطرح سؤالًا أو شارك ملاحظاتك حول هذه الوثيقة. تُنشر التعليقات فورًا ويمكن لكل من يفتح هذه الصفحة قراءتها.",
      required_note: "الحقول المميزة بـ * مطلوبة.",
      f_name: "الاسم الكامل", f_org: "الجهة", f_email: "البريد الإلكتروني", f_phone: "رقم الهاتف",
      f_comment: "تعليقك", f_page: "الصفحة", f_section: "القسم", optional: "اختياري",
      hint_public: "يظهر للجميع مع تعليقك.", hint_private: "لا يظهر للعموم. يراه مشرفو البوابة فقط.",
      hint_page: "يتيح للقراء الانتقال إلى الصفحة التي تقصدها.",
      privacy: "يظهر اسمك وجهتك للجميع مع تعليقك. لا يظهر بريدك الإلكتروني ولا رقم هاتفك في الموقع أبدًا، ولا يراهما سوى مشرفي البوابة.",
      consent: "أوافق على جمع بياناتي واستخدامها كما هو موضح أعلاه.",
      submit: "نشر التعليق", posting: "جارٍ النشر…",
      thanks: "شكرًا لك. تم نشر تعليقك.",
      empty: "لا توجد تعليقات بعد. كن أول من يعلّق.",
      show_more: "عرض المزيد من التعليقات", go_page: "الانتقال إلى الصفحة {n} في الوثيقة", page: "صفحة {n}", section: "القسم: {s}",
      chars: "{n} / {max}", list_label: "التعليقات",
      e_bad_name: "أدخل اسمك الكامل.", e_bad_organization: "أدخل اسم الجهة.",
      e_bad_email: "أدخل بريدًا إلكترونيًا صحيحًا.", e_bad_phone: "أدخل رقم هاتف صحيحًا، مثال: ‎+966 5X XXX XXXX.",
      e_bad_comment: "اكتب تعليقك (حتى {max} حرف).", e_too_many_links: "يرجى عدم تضمين أكثر من رابطين.",
      e_bad_page: "أدخل رقم صفحة أو اتركه فارغًا.", e_bad_section: "اسم القسم طويل جدًا.",
      e_need_consent: "يرجى تحديد خانة الموافقة.", e_too_fast: "تم الإرسال بسرعة كبيرة. انتظر لحظة ثم حاول مرة أخرى.",
      e_rate_limited: "عدد كبير من التعليقات من اتصالك. حاول لاحقًا.", e_duplicate: "تم نشر هذا التعليق من قبل.",
      e_disabled: "التعليقات مغلقة.", e_full: "لا يمكن قبول التعليقات حاليًا.", e_generic: "حدث خطأ. يرجى المحاولة مرة أخرى."
    }
  };
  function t(k, v) {
    var s = (S[Portal.lang] && S[Portal.lang][k]) || S.en[k] || k;
    if (v) Object.keys(v).forEach(function (x) { s = s.split("{" + x + "}").join(v[x]); });
    return s;
  }
  var esc = Portal.esc;

  // load the stylesheet ourselves so document.html only needs one extra <script> line
  var css = document.createElement("link");
  css.rel = "stylesheet"; css.href = "css/comments.css";
  document.head.appendChild(css);

  var section = document.createElement("section");
  section.className = "container comments";
  section.id = "comments";
  section.setAttribute("aria-labelledby", "comments-h");
  section.hidden = true;
  main.appendChild(section);

  var st = {
    ready: false, pub: false, comments: [], shown: 20,
    openedAt: Date.now(),                 // when the form first appeared (a form filled in under 3 s is treated as a bot)
    busy: false, values: {}, message: null // message: { type: "ok" | "error", text }
  };

  // ---------- helpers ----------
  function fmtDate(iso) {
    try {
      return new Date(iso).toLocaleDateString(Portal.lang === "ar" ? "ar-SA-u-ca-gregory" : "en-GB", { year: "numeric", month: "short", day: "numeric" });
    } catch (e) { return String(iso).slice(0, 10); }
  }
  function field(id, label, opts) {
    opts = opts || {};
    var v = st.values[id] || "";
    var req = opts.required ? " *" : "";
    var hint = opts.hint ? '<p class="cm-hint" id="cm-' + id + '-hint">' + esc(opts.hint) + "</p>" : "";
    var attrs = ' id="cm-' + id + '" name="' + id + '"' + (opts.hint ? ' aria-describedby="cm-' + id + '-hint"' : "") +
      (opts.required ? ' aria-required="true"' : "") + (opts.attrs || "");
    var control = opts.textarea
      ? "<textarea" + attrs + ' maxlength="' + MAX_COMMENT + '" rows="5" dir="auto">' + esc(v) + "</textarea>"
      : '<input type="text"' + attrs + ' value="' + esc(v) + '">';
    return '<div class="cm-field' + (opts.wide ? " wide" : "") + '"><label for="cm-' + id + '">' + esc(label) + esc(req) +
      (opts.optional ? ' <span class="cm-opt">(' + esc(t("optional")) + ")</span>" : "") + "</label>" + control + hint + "</div>";
  }

  function commentHtml(c) {
    var chips = "";
    if (c.page) {
      chips += '<button type="button" class="cm-chip" data-page="' + Number(c.page) + '" aria-label="' + esc(t("go_page", { n: c.page })) + '">' + esc(t("page", { n: c.page })) + "</button>";
    }
    if (c.section) chips += '<span class="cm-chip plain">' + esc(t("section", { s: c.section })) + "</span>";
    return '<li class="cm-item"><article>' +
      '<header class="cm-meta"><strong class="cm-name" dir="auto">' + esc(c.name) + '</strong>' +
      '<span class="cm-org" dir="auto">' + esc(c.organization) + '</span>' +
      '<time datetime="' + esc(c.date) + '">' + esc(fmtDate(c.date)) + "</time></header>" +
      '<p class="cm-text" dir="auto">' + esc(c.comment) + "</p>" +
      (chips ? '<footer class="cm-chips">' + chips + "</footer>" : "") + "</article></li>";
  }

  // ---------- rendering ----------
  function remember() {            // keep what the visitor typed when the page re-renders (e.g. language switch)
    var form = section.querySelector("form");
    if (!form) return;
    ["name", "organization", "email", "phone", "comment", "page", "section"].forEach(function (k) {
      var el = form.elements[k]; if (el) st.values[k] = el.value;
    });
    var c = form.elements.consent; if (c) st.values.consent = c.checked;
  }

  function render() {
    if (!st.ready) return;
    remember();
    var notice = Portal.config.commentsNotice && Portal.loc(Portal.config.commentsNotice);   // optional extra text (e.g. retention policy)
    var shown = st.comments.slice(0, st.shown);

    section.innerHTML =
      '<h2 id="comments-h">' + esc(t("title")) + (st.pub ? ' <span class="cm-count">(' + st.comments.length + ")</span>" : "") + "</h2>" +
      '<p class="cm-intro">' + esc(t(st.pub ? "intro" : "intro_private")) + "</p>" +
      '<form class="cm-form" id="cm-form" novalidate>' +
        '<p class="cm-hint">' + esc(t("required_note")) + "</p>" +
        '<div class="cm-grid">' +
          field("name", t("f_name"), { required: true, hint: t("hint_public"), attrs: ' maxlength="100" autocomplete="name"' }) +
          field("organization", t("f_org"), { required: true, hint: t("hint_public"), attrs: ' maxlength="150" autocomplete="organization"' }) +
          field("email", t("f_email"), { required: true, hint: t("hint_private"), attrs: ' maxlength="150" autocomplete="email" inputmode="email" dir="ltr"' }) +
          field("phone", t("f_phone"), { required: true, hint: t("hint_private"), attrs: ' maxlength="25" autocomplete="tel" inputmode="tel" dir="ltr"' }) +
        "</div>" +
        field("comment", t("f_comment"), { required: true, textarea: true, wide: true }) +
        '<p class="cm-hint cm-counter" id="cm-counter" aria-hidden="true"></p>' +
        '<div class="cm-grid">' +
          field("page", t("f_page"), { optional: true, hint: t("hint_page"), attrs: ' maxlength="5" inputmode="numeric" dir="ltr"' }) +
          field("section", t("f_section"), { optional: true, attrs: ' maxlength="100"' }) +
        "</div>" +
        '<div class="cm-hp" aria-hidden="true"><label>Leave this field empty <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>' +
        '<p class="cm-privacy">' + esc(t(st.pub ? "privacy" : "privacy_private")) + (notice ? " " + esc(notice) : "") + "</p>" +
        '<label class="cm-consent"><input type="checkbox" id="cm-consent" name="consent"' + (st.values.consent ? " checked" : "") + ' aria-required="true"> <span>' + esc(t("consent")) + " *</span></label>" +
        '<div id="cm-msg" class="cm-msg' + (st.message ? " " + st.message.type : "") + '" role="' + (st.message && st.message.type === "error" ? "alert" : "status") + '">' + (st.message ? esc(st.message.text) : "") + "</div>" +
        '<button class="btn" type="submit" id="cm-submit"' + (st.busy ? " disabled" : "") + ">" + esc(t(st.pub ? (st.busy ? "posting" : "submit") : (st.busy ? "sending" : "submit_private"))) + "</button>" +
      "</form>" +
      (!st.pub ? "" : shown.length
        ? '<ul class="cm-list" aria-label="' + esc(t("list_label")) + '">' + shown.map(commentHtml).join("") + "</ul>" +
          (st.comments.length > shown.length ? '<p><button type="button" class="btn btn-outline" id="cm-more">' + esc(t("show_more")) + "</button></p>" : "")
        : '<p class="cm-empty">' + esc(t("empty")) + "</p>");
    section.hidden = false;
    bind();
  }

  function setMessage(type, text) {
    st.message = text ? { type: type, text: text } : null;
    var box = document.getElementById("cm-msg");
    if (!box) return;
    box.className = "cm-msg" + (text ? " " + type : "");
    box.setAttribute("role", type === "error" ? "alert" : "status");
    box.textContent = text || "";
  }

  function jumpToPage(n) {
    var frame = document.getElementById("viewer");
    if (!frame) return;
    try {
      var app = frame.contentWindow.PDFViewerApplication;
      if (app && app.pdfViewer) app.pdfViewer.currentPageNumber = n;
      else frame.contentWindow.location.hash = "page=" + n;
    } catch (e) { /* viewer not ready yet */ }
    var wrap = document.getElementById("viewer-wrap") || frame;
    var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    wrap.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }

  function bind() {
    var form = document.getElementById("cm-form");
    var area = form.elements.comment, counter = document.getElementById("cm-counter");
    function count() { counter.textContent = "\u2066" + t("chars", { n: area.value.length, max: MAX_COMMENT }) + "\u2069"; }   // isolate so "0 / 2000" never flips in Arabic
    area.addEventListener("input", count); count();
    form.addEventListener("submit", submit);
    var more = document.getElementById("cm-more");
    if (more) more.addEventListener("click", function () { remember(); st.shown += 20; render(); });
    section.querySelectorAll("[data-page]").forEach(function (b) {
      b.addEventListener("click", function () { jumpToPage(Number(b.getAttribute("data-page"))); });
    });
  }

  // ---------- submit ----------
  var FIELD_FOR = { bad_name: "name", bad_organization: "organization", bad_email: "email", bad_phone: "phone", bad_comment: "comment",
    too_many_links: "comment", bad_page: "page", bad_section: "section", need_consent: "consent" };

  function fail(code) {
    var key = "e_" + code;
    setMessage("error", S.en[key] ? t(key, { max: MAX_COMMENT }) : t("e_generic"));
    var el = FIELD_FOR[code] && document.getElementById("cm-" + FIELD_FOR[code]);
    if (el) { el.setAttribute("aria-invalid", "true"); el.focus(); }
  }

  function submit(e) {
    e.preventDefault();
    if (st.busy) return;
    var f = e.target;
    section.querySelectorAll("[aria-invalid]").forEach(function (x) { x.removeAttribute("aria-invalid"); });
    var v = function (k) { return (f.elements[k].value || "").trim(); };

    // quick checks so people get instant feedback; the server checks everything again
    if (v("name").length < 2) return fail("bad_name");
    if (v("organization").length < 2) return fail("bad_organization");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("email"))) return fail("bad_email");
    if (v("phone").replace(/[^\d٠-٩۰-۹]/g, "").length < 7) return fail("bad_phone");
    if (v("comment").length < 2) return fail("bad_comment");
    if (v("page") && !/^\d{1,5}$/.test(v("page"))) return fail("bad_page");
    if (!f.elements.consent.checked) return fail("need_consent");

    var body = {
      doc: docId, name: v("name"), organization: v("organization"), email: v("email"), phone: v("phone"),
      comment: f.elements.comment.value, page: v("page"), section: v("section"),
      consent: true, website: f.elements.website.value, fillMs: Date.now() - st.openedAt
    };
    remember();
    st.busy = true; setMessage("", "");
    var btn = document.getElementById("cm-submit"); btn.disabled = true; btn.textContent = t(st.pub ? "posting" : "sending");

    fetch("api/comments", { method: "POST", headers: { "Content-Type": "application/json", "X-Admin": "1" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, json: j }; }); })
      .then(function (res) {
        st.busy = false;
        if (!res.ok) { st.message = null; render(); return fail(res.json.error || "generic"); }
        if (res.json.comment) st.comments.unshift(res.json.comment);
        // clear the comment fields in the form itself (render() re-reads the form); keep name/contact for a second comment, in memory only
        f.elements.comment.value = ""; f.elements.page.value = ""; f.elements.section.value = "";
        st.openedAt = Date.now();
        st.message = { type: "ok", text: t(st.pub ? "thanks" : "thanks_private") };
        render();
      })
      .catch(function () { st.busy = false; render(); fail("generic"); });
  }

  // ---------- start ----------
  Portal.onRender(render);
  fetch("api/comments?doc=" + encodeURIComponent(docId), { headers: { Accept: "application/json" } })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (j) {
      if (!j || j.enabled !== true || !Array.isArray(j.comments)) return;   // comments switched off by the admin
      st.pub = j.public === true;            // false (default): the form is shown, nothing is listed
      st.comments = st.pub ? j.comments : []; st.ready = true; render();
    })
    .catch(function () { /* no portal service (static hosting) or unknown document: no comments section */ });
})();
