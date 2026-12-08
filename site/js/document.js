/* Document page: details, downloads, and the embedded PDF.js viewer (outline sidebar = table of contents). */
(function () {
  var params = new URLSearchParams(location.search);
  var id = params.get("id");
  var area = document.getElementById("doc-area");
  var doc = null,
    all = [],
    status = "loading";
  var viewerSrc = null,
    viewerFile = null; // kept so switching the page language does not reload the viewer

  // ---------- document language (independent from the page language) ----------
  // The Arabic version lives in pdf_ar / word_ar. Files in pdf / word are the English version.
  var docLang = null,
    explicit = false; // explicit = the reader chose a language with the switch (or ?dl=)
  function hasLang(d, l) {
    return l === "ar" ? !!(d.pdf_ar || d.word_ar) : !!(d.pdf || d.word);
  }
  function filesFor(d, l) {
    return l === "ar"
      ? { pdf: d.pdf_ar, word: d.word_ar }
      : { pdf: d.pdf, word: d.word };
  }
  function pickLang(d) {
    var langs = ["en", "ar"].filter(function (l) {
      return hasLang(d, l);
    });
    if (explicit && docLang && langs.indexOf(docLang) !== -1) return docLang;
    if (langs.indexOf(Portal.lang) !== -1) return Portal.lang; // follow the page language when possible
    return langs[0] || Portal.lang;
  }
  function setDocLang(l) {
    explicit = true;
    docLang = l;
    try {
      var u = new URL(location.href);
      u.searchParams.set("dl", l);
      history.replaceState(null, "", u);
    } catch (e) {}
    render();
  }

  function viewerUrl(pdf) {
    var file = new URL(pdf, location.href).href;
    var hash = [];
    var page = parseInt(params.get("page"), 10);
    if (page > 0) hash.push("page=" + page);
    var q = params.get("q");
    if (q) hash.push("search=" + encodeURIComponent(q));
    hash.push("pagemode=" + (window.innerWidth >= 900 ? "outline" : "none"));
    hash.push("locale=" + Portal.lang);
    return (
      "vendor/pdfjs/web/viewer.html?file=" +
      encodeURIComponent(file) +
      "#" +
      hash.join("&")
    );
  }

  function render() {
    if (status === "loading") return;
    if (status === "error") {
      document.title = Portal.t("load_error");
      area.innerHTML =
        '<div class="state"><p>' +
        Portal.esc(Portal.t("load_error")) +
        "</p></div>";
      return;
    }
    if (!doc) {
      document.title = Portal.t("document_not_found");
      area.innerHTML =
        '<div class="state"><h2>' +
        Portal.t("document_not_found") +
        "</h2><p>" +
        Portal.t("document_not_found_text") +
        '</p><p><a class="btn" href="manuals.html">' +
        Portal.t("nav_manuals") +
        "</a></p></div>";
      return;
    }
    var title = Portal.loc(doc.title);
    var desc = Portal.loc(doc.description);
    var secKey =
      doc.section === "drawings" ? "drawings_title" : "manuals_title";

    var lang = pickLang(doc),
      files = filesFor(doc, lang);
    var both = hasLang(doc, "en") && hasLang(doc, "ar");
    var pdf = files.pdf,
      word = files.word;
    var any = pdf || word;

    var switcher = "";
    if (both) {
      switcher =
        '<div class="doc-lang" role="group" aria-label="' +
        Portal.esc(Portal.t("doc_language")) +
        '"><span class="doc-lang-label">' +
        Portal.t("doc_language") +
        "</span>" +
        ["en", "ar"]
          .map(function (l) {
            return (
              '<button type="button" class="doc-lang-btn" data-dl="' +
              l +
              '" lang="' +
              l +
              '" aria-pressed="' +
              (l === lang) +
              '">' +
              Portal.esc(l === "ar" ? "العربية" : "English") +
              "</button>"
            );
          })
          .join("") +
        "</div>";
    } else if (any && lang !== Portal.lang) {
      switcher =
        '<p class="doc-lang-note">' +
        Portal.t(lang === "ar" ? "only_ar" : "only_en") +
        "</p>";
    }
    // previous / next document of the same section, in the order of the list page
    var same = all.filter(function (d) {
      return d.section === doc.section;
    });
    var pos = same.indexOf(doc),
      prev = same[pos - 1],
      next = same[pos + 1];
    var CH_L =
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
    var CH_R =
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
    function pagerLink(d, cls, label, icon) {
      if (!d) return '<span class="pager-gap"></span>';
      var inner =
        '<span class="pager-text"><small>' +
        Portal.t(label) +
        "</small><strong>" +
        Portal.esc(Portal.loc(d.title)) +
        "</strong></span>";
      return (
        '<a class="pager-link ' + cls + '" rel="' + cls + '" href="document.html?id=' +
        encodeURIComponent(d.id) + '">' +
        (cls === "prev" ? icon + inner : inner + icon) +
        "</a>"
      );
    }
    var pager =
      same.length > 1
        ? '<nav class="doc-pager" aria-label="' +
          Portal.esc(Portal.t("pager_label")) +
          '">' +
          pagerLink(prev, "prev", "pager_prev", CH_L) +
          '<span class="pager-count">' +
          Portal.esc(Portal.t("pager_pos", { n: pos + 1, total: same.length })) +
          "</span>" +
          pagerLink(next, "next", "pager_next", CH_R) +
          "</nav>"
        : "";

    var head =
      '<nav class="crumbs" aria-label="breadcrumb"><a href="' +
      doc.section +
      '.html">' +
      Portal.t("back_to", { section: Portal.t(secKey) }) +
      "</a></nav>" +
      pager +
      '<div class="doc-head"><h1>' +
      Portal.esc(title) +
      "</h1>" +
      (desc ? "<p>" + Portal.esc(desc) + "</p>" : "") +
      switcher +
      '<div class="btn-row">' +
      (pdf
        ? '<a class="btn" href="' +
          Portal.esc(pdf) +
          '" download>' +
          Portal.t("download_pdf") +
          "</a>"
        : "") +
      (word
        ? '<a class="btn btn-outline" href="' +
          Portal.esc(word) +
          '" download>' +
          Portal.t("download_word") +
          "</a>"
        : "") +
      (doc.excel
        ? '<a class="btn' +
          (any ? " btn-outline" : "") +
          '" href="' +
          Portal.esc(doc.excel) +
          '" download>' +
          Portal.t("download_excel") +
          "</a>"
        : "") +
      (doc.other
        ? '<a class="btn' +
          (any || doc.excel ? " btn-outline" : "") +
          '" href="' +
          Portal.esc(doc.other) +
          '" download>' +
          Portal.t("download_other", {
            type: doc.other.split(".").pop().toUpperCase(),
          }) +
          "</a>"
        : "") +
      "</div></div>";
    function bindSwitch() {
      watchTitle(title);
      area.querySelectorAll("[data-dl]").forEach(function (b) {
        b.addEventListener("click", function () {
          if (b.getAttribute("data-dl") !== lang)
            setDocLang(b.getAttribute("data-dl"));
        });
      });
    }

    var existing = area.querySelector("iframe");
    if (!pdf) {
      // nothing to preview in this language (Word only, or no PDF)
      viewerSrc = null;
      viewerFile = null;
      area.innerHTML =
        head + '<p class="viewer-note">' + Portal.t("no_preview") + "</p>";
      bindSwitch();
      return;
    }
    // The iframe is kept alive across page-language switches, and replaced only when the document file changes.
    if (existing && viewerFile !== pdf) {
      existing.parentNode.remove();
      existing = null;
    }
    var src = existing ? viewerSrc : viewerUrl(pdf);
    var foot =
      '<p class="viewer-note">' +
      Portal.t("viewer_hint") +
      ' <a href="' +
      Portal.esc(src) +
      '">' +
      Portal.t("open_viewer_full") +
      "</a></p>";

    if (!existing) {
      viewerSrc = src;
      viewerFile = pdf;
      area.innerHTML =
        head +
        '<div class="viewer-wrap" id="viewer-wrap"><iframe id="viewer" title="' +
        Portal.esc(Portal.t("viewer_title") + ": " + title) +
        '" src="' +
        Portal.esc(viewerSrc) +
        '"></iframe></div><div id="viewer-foot">' +
        foot +
        "</div>";
    } else {
      var wrap = document.getElementById("viewer-wrap");
      area.innerHTML = head;
      area.appendChild(wrap);
      existing.setAttribute("title", Portal.t("viewer_title") + ": " + title);
      var f = document.createElement("div");
      f.id = "viewer-foot";
      f.innerHTML = foot;
      area.appendChild(f);
    }
    bindSwitch();
  }

  // Small pill at the top of the window with the document name, shown once the real heading has scrolled out of view.
  var pill = null,
    watcher = null;
  function watchTitle(text) {
    if (!pill) {
      pill = document.createElement("div");
      pill.className = "sticky-title";
      pill.setAttribute("aria-hidden", "true");
      document.body.appendChild(pill);
    }
    pill.textContent = text;
    if (watcher) watcher.disconnect();
    var h1 = area.querySelector(".doc-head h1");
    if (!h1 || !("IntersectionObserver" in window)) return;
    watcher = new IntersectionObserver(function (entries) {
      var e = entries[0];
      pill.classList.toggle("show", !e.isIntersecting && e.boundingClientRect.bottom < 0);
    });
    watcher.observe(h1);
  }

  Portal.onRender(render);
  Portal.loadDocs()
    .then(function (list) {
      all = list;
      doc =
        list.filter(function (d) {
          return d.id === id;
        })[0] || null;
      var dl = params.get("dl");
      if (doc && (dl === "ar" || dl === "en") && hasLang(doc, dl)) {
        explicit = true;
        docLang = dl;
      }
      status = "ok";
      render();
    })
    .catch(function () {
      status = "error";
      render();
    });
})();
