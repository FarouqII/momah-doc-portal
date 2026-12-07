/* Section pages (Manuals / Drawings): list documents, filter by title, show empty state. */
(function () {
  var section = document.body.dataset.section;
  var area = document.getElementById("doc-area");
  var box = document.getElementById("filter-box");
  var input = document.getElementById("doc-filter");
  var docs = null, failed = false, first = true;

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>';

  function stateBlock(title, text) {
    return '<div class="state">' + ICON + '<h2>' + Portal.esc(title) + '</h2><p>' + Portal.esc(text) + '</p></div>';
  }

    function item(d) {
    var t = Portal.esc(Portal.loc(d.title));
    var desc = Portal.loc(d.description);
    var href = "document.html?id=" + encodeURIComponent(d.id);
    var html = '<li class="doc"><span class="doc-icon" aria-hidden="true">' + ICON + '</span><h2><a href="' + href + '">' + t + '</a></h2>';
    if (desc) html += '<p class="doc-desc">' + Portal.esc(desc) + '</p>';
    var tags = [];
    if (d.pdf) tags.push("PDF");
    if (d.word) tags.push("Word");
    if (d.excel) tags.push("Excel");
    if (d.other) tags.push(d.other.split(".").pop().toUpperCase());
    html += '<div class="tags">' + tags.map(function (x) { return '<span class="tag">' + x + '</span>'; }).join("") + '</div>';
    html += '<div class="btn-row">';
    if (d.pdf) html += '<a class="btn" href="' + href + '">' + Portal.t("read_online") + '</a>';
    if (d.pdf) html += '<a class="btn btn-outline" href="' + Portal.esc(d.pdf) + '" download>' + Portal.t("download_pdf") + '</a>';
    if (d.word) html += '<a class="btn btn-outline" href="' + Portal.esc(d.word) + '" download>' + Portal.t("download_word") + '</a>';
    if (d.excel) html += '<a class="btn' + (d.pdf ? ' btn-outline' : '') + '" href="' + Portal.esc(d.excel) + '" download>' + Portal.t("download_excel") + '</a>';
    if (d.other) html += '<a class="btn' + (d.pdf || d.word || d.excel ? ' btn-outline' : '') + '" href="' + Portal.esc(d.other) + '" download>' + Portal.t("download_other", { type: d.other.split(".").pop().toUpperCase() }) + '</a>';
    return html + '</div></li>';
  }

  function render() {
    if (failed) { area.innerHTML = stateBlock("", Portal.t("load_error")); return; }
    if (!docs) return;
    var mine = docs.filter(function (d) { return d.section === section; });
    if (!mine.length) {
      box.hidden = true;
      area.innerHTML = stateBlock(Portal.t("empty_" + section + "_title"), Portal.t("empty_" + section + "_text"));
      return;
    }
    box.hidden = false;
    var q = Portal.normalize(input.value || "");
    var shown = mine.filter(function (d) {
      return !q || Portal.normalize(Portal.loc(d.title) + " " + Portal.loc(d.description)).indexOf(q) !== -1;
    });
    area.classList.toggle("enter", first); first = false;
    area.innerHTML = shown.length
      ? '<ul class="doc-list">' + shown.map(item).join("") + "</ul>"
      : stateBlock("", Portal.t("no_match"));
  }

  input.addEventListener("input", render);
  Portal.onRender(render);
  Portal.loadDocs().then(function (l) { docs = l; render(); }).catch(function () { failed = true; render(); });
})();
