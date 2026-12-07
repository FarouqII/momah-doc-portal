/* Home page: show how many documents each section holds. */
(function () {
  var docs = [];
  function label(n) {
    if (n === 1) return Portal.t("docs_count_one");
    if (n === 2 && Portal.lang === "ar") return "وثيقتان";
    if (n > 10 && Portal.lang === "ar") return n + " وثيقة";
    return Portal.t("docs_count_many", { n: n });
  }
  function render() {
    var m = docs.filter(function (d) {
      return d.section === "manuals";
    }).length;
    var d = docs.filter(function (x) {
      return x.section === "drawings";
    }).length;
    document.getElementById("count-manuals").textContent = label(m);
    document.getElementById("count-drawings").textContent = label(d);
  }
  Portal.onRender(render);
  Portal.loadDocs()
    .then(function (list) {
      docs = list;
      render();
    })
    .catch(function () {
      /* counts stay empty */
    });
})();
