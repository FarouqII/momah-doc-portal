/* Document page: details, downloads, and the embedded PDF.js viewer (outline sidebar = table of contents). */
(function () {
  var params = new URLSearchParams(location.search);
  var id = params.get("id");
  var area = document.getElementById("doc-area");
  var doc = null, status = "loading";
  var viewerSrc = null; // set once so switching language does not reload the viewer

  function viewerUrl(d) {
    var file = new URL(d.pdf, location.href).href;
    var hash = [];
    var page = parseInt(params.get("page"), 10);
    if (page > 0) hash.push("page=" + page);
    var q = params.get("q");
    if (q) hash.push("search=" + encodeURIComponent(q));
    hash.push("pagemode=" + (window.innerWidth >= 900 ? "outline" : "none"));
    hash.push("locale=" + Portal.lang);
    return "vendor/pdfjs/web/viewer.html?file=" + encodeURIComponent(file) + "#" + hash.join("&");
  }

  function render() {
    if (status === "loading") return;
    if (status === "error") {
      document.title = Portal.t("load_error");
      area.innerHTML = '<div class="state"><p>' + Portal.esc(Portal.t("load_error")) + "</p></div>";
      return;
    }
    if (!doc) {
      document.title = Portal.t("document_not_found");
      area.innerHTML = '<div class="state"><h2>' + Portal.t("document_not_found") + "</h2><p>" +
        Portal.t("document_not_found_text") + '</p><p><a class="btn" href="manuals.html">' + Portal.t("nav_manuals") + "</a></p></div>";
      return;
    }
    var title = Portal.loc(doc.title);
    var desc = Portal.loc(doc.description);
    var secKey = doc.section === "drawings" ? "drawings_title" : "manuals_title";

    // Rebuild everything except the iframe, which is kept alive across language switches.
    var existing = area.querySelector("iframe");
    var head =
      '<nav class="crumbs" aria-label="breadcrumb"><a href="' + doc.section + '.html">' +
      Portal.t("back_to", { section: Portal.t(secKey) }) + "</a></nav>" +
      '<div class="doc-head"><h1>' + Portal.esc(title) + "</h1>" +
      (desc ? "<p>" + Portal.esc(desc) + "</p>" : "") +
      '<div class="btn-row">' +
            (doc.pdf ? '<a class="btn" href="' + Portal.esc(doc.pdf) + '" download>' + Portal.t("download_pdf") + "</a>" : "") +
      (doc.word ? '<a class="btn btn-outline" href="' + Portal.esc(doc.word) + '" download>' + Portal.t("download_word") + "</a>" : "") +
      (doc.excel ? '<a class="btn' + (doc.pdf ? " btn-outline" : "") + '" href="' + Portal.esc(doc.excel) + '" download>' + Portal.t("download_excel") + "</a>" : "") +
      (doc.other ? '<a class="btn' + (doc.pdf || doc.word || doc.excel ? " btn-outline" : "") + '" href="' + Portal.esc(doc.other) + '" download>' + Portal.t("download_other", { type: doc.other.split(".").pop().toUpperCase() }) + "</a>" : "") +
      "</div></div>";
    if (!doc.pdf) { area.innerHTML = head + '<p class="viewer-note">' + Portal.t("no_preview") + "</p>"; return; }
    var foot = '<p class="viewer-note">' + Portal.t("viewer_hint") + ' <a href="' + Portal.esc(viewerSrc || viewerUrl(doc)) + '">' + Portal.t("open_viewer_full") + "</a></p>";

    if (!existing) {
      viewerSrc = viewerUrl(doc);
      area.innerHTML = head +
        '<div class="viewer-wrap" id="viewer-wrap"><iframe id="viewer" title="' + Portal.esc(Portal.t("viewer_title") + ": " + title) +
        '" src="' + Portal.esc(viewerSrc) + '"></iframe></div><div id="viewer-foot">' + foot + "</div>";
    } else {
      var wrap = document.getElementById("viewer-wrap");
      area.innerHTML = head;
      area.appendChild(wrap);
      existing.setAttribute("title", Portal.t("viewer_title") + ": " + title);
      var f = document.createElement("div"); f.id = "viewer-foot"; f.innerHTML = foot; area.appendChild(f);
    }
  }

  Portal.onRender(render);
  Portal.loadDocs().then(function (list) {
    doc = list.filter(function (d) { return d.id === id; })[0] || null;
    status = "ok"; render();
  }).catch(function () { status = "error"; render(); });
})();
