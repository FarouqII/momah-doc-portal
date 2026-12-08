/* Full-text search across all documents using data/search-index.json (built by `npm run index`). */
(function () {
  var query = (new URLSearchParams(location.search).get("q") || "").trim();
  var area = document.getElementById("results-area");
  var state = "loading"; // loading | ready | unavailable
  var docs = [], index = null; // index: [{doc, pages:[{n, text, loose}]}]
  var MAX_PAGES = 5;

  function load() {
    return Promise.all([
      Portal.loadDocs(),
      fetch("data/search-index.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
    ]).then(function (res) {
      docs = res[0];
      var byId = {}; docs.forEach(function (d) { byId[d.id] = d; });
      index = (res[1].docs || []).filter(function (e) { return byId[e.id]; }).map(function (e) {
        return {
          doc: byId[e.id], lang: e.lang === "ar" ? "ar" : "en",   // an Arabic PDF is indexed separately from the English one
          pages: e.pages.map(function (text, i) { return { n: i + 1, text: text, loose: Portal.normalize(text) }; })
        };
      });
      state = "ready";
    }).catch(function () { state = "unavailable"; });
  }

  function countOccurrences(hay, needle) {
    var c = 0, i = 0;
    while ((i = hay.indexOf(needle, i)) !== -1) { c++; i += needle.length; }
    return c;
  }

  function snippet(page, terms) {
    var m = Portal.looseWithMap(page.text);
    var pos = -1, len = 0;
    for (var k = 0; k < terms.length; k++) {
      var p = m.text.indexOf(terms[k]);
      if (p !== -1 && (pos === -1 || p < pos)) { pos = p; len = terms[k].length; }
    }
    if (pos === -1) return Portal.esc(page.text.slice(0, 160));
    var start = Math.max(0, pos - 70), end = Math.min(m.text.length, pos + len + 90);
    var oStart = m.map[start] || 0, oEnd = (m.map[end] !== undefined ? m.map[end] : m.original.length);
    var out = "", cursor = oStart;
    // highlight every term occurrence inside the window
    var spans = [];
    terms.forEach(function (t) {
      var i = start;
      while ((i = m.text.indexOf(t, i)) !== -1 && i < end) { spans.push([m.map[i], (m.map[i + t.length - 1] || m.map[i]) + 1]); i += t.length; }
    });
    spans.sort(function (a, b) { return a[0] - b[0]; });
    spans.forEach(function (s) {
      if (s[0] < cursor) return;
      out += Portal.esc(m.original.slice(cursor, s[0])) + "<mark>" + Portal.esc(m.original.slice(s[0], s[1])) + "</mark>";
      cursor = s[1];
    });
    out += Portal.esc(m.original.slice(cursor, oEnd));
    return (oStart > 0 ? "… " : "") + out + (oEnd < m.original.length ? " …" : "");
  }

  function search() {
    var terms = Portal.normalize(query).split(/\s+/).filter(Boolean);
    var results = [];
    index.forEach(function (entry) {
      var hits = [];
      entry.pages.forEach(function (p) {
        var ok = terms.every(function (t) { return p.loose.indexOf(t) !== -1; });
        if (ok) hits.push({ page: p, score: terms.reduce(function (s, t) { return s + countOccurrences(p.loose, t); }, 0) });
      });
      if (hits.length) {
        hits.sort(function (a, b) { return b.score - a.score || a.page.n - b.page.n; });
        results.push({ doc: entry.doc, lang: entry.lang, hits: hits, total: hits.reduce(function (s, h) { return s + h.score; }, 0) });
      }
    });
    results.sort(function (a, b) { return b.total - a.total; });
    return { terms: terms, results: results };
  }

  function render() {
    var hs = document.getElementById("hs-q");
    if (hs && !hs.value) hs.value = query;
    if (!query) { area.innerHTML = "<p>" + Portal.esc(Portal.t("search_empty_query")) + "</p>"; return; }
    if (state === "loading") { area.innerHTML = "<p>" + Portal.esc(Portal.t("search_loading")) + "</p>"; return; }
    if (state === "unavailable") { area.innerHTML = '<div class="state"><p>' + Portal.esc(Portal.t("search_unavailable")) + "</p></div>"; return; }
    var r = search();
    if (!r.results.length) { area.innerHTML = '<div class="state"><p>' + Portal.esc(Portal.t("search_none", { q: query })) + "</p></div>"; return; }
    var html = "<p>" + Portal.esc(Portal.t("search_summary", { n: r.results.length, q: query })) + '</p><ul class="results">';
    r.results.forEach(function (res) {
      var both = !!((res.doc.pdf || res.doc.word) && (res.doc.pdf_ar || res.doc.word_ar));
      var base = "document.html?id=" + encodeURIComponent(res.doc.id) + (both ? "&dl=" + res.lang : "");   // open the version that matched
      html += '<li class="result"><h2><a href="' + base + "&q=" + encodeURIComponent(query) + '">' + Portal.esc(Portal.loc(res.doc.title)) + "</a>" +
        (both ? ' <span class="tag">' + Portal.esc(Portal.t(res.lang === "ar" ? "tag_ar" : "tag_en")) + "</span>" : "") + "</h2>";
      res.hits.slice(0, MAX_PAGES).forEach(function (h) {
        var href = base + "&page=" + h.page.n + "&q=" + encodeURIComponent(r.terms[0] || query);
        html += '<div class="hit"><a href="' + href + '">' + Portal.esc(Portal.t("search_page", { n: h.page.n })) + "</a><q>" + snippet(h.page, r.terms) + "</q></div>";
      });
      if (res.hits.length > MAX_PAGES) html += '<p class="more">' + Portal.esc(Portal.t("search_more_pages", { n: res.hits.length - MAX_PAGES })) + "</p>";
      html += "</li>";
    });
    area.innerHTML = html + "</ul>";
  }

  Portal.onRender(render);
  if (query) load().then(render);
})();
