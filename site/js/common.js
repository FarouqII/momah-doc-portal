/* Shared helpers: language, header/footer, text normalisation, document catalogue. */
(function () {
  var C = window.PORTAL_CONFIG || {};
  var S = window.PORTAL_STRINGS;
  var renderers = [];
  var docsPromise = null;
  var lang = "en";

  function store(key, val) {
    try {
      if (val === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, val);
    } catch (e) {
      return null;
    }
  }
  function pickLang() {
    var q = new URLSearchParams(location.search).get("lang");
    if (q === "ar" || q === "en") return q;
    var saved = store("portal-lang");
    if (saved === "ar" || saved === "en") return saved;
    return C.defaultLang === "en" ? "en" : "ar";
  }

  function t(key, vars) {
    var s = (S[lang] && S[lang][key]) || S.en[key] || key;
    if (vars)
      Object.keys(vars).forEach(function (k) {
        s = s.split("{" + k + "}").join(vars[k]);
      });
    return s;
  }
  function loc(v) {
    if (!v) return "";
    if (typeof v === "string") return v;
    return v[lang] || v.en || v.ar || "";
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c];
    });
  }

  /* Loose normalisation so Arabic/English search ignores diacritics, hamza forms, case, etc. */
  function normalize(s) {
    return looseWithMap(s).text;
  }
  function looseWithMap(src) {
    var s = String(src).normalize("NFKC");
    var out = [],
      map = [];
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (/[ً-ٰٟـ]/.test(ch)) continue; // diacritics, tatweel
      if (/[أإآٱ]/.test(ch))
        ch = "ا"; // alef forms -> alef
      else if (ch === "ى")
        ch = "ي"; // alef maqsura -> ya
      else if (ch === "ة")
        ch = "ه"; // ta marbuta -> ha
      else if (/[٠-٩]/.test(ch))
        ch = String(ch.charCodeAt(0) - 0x0660); // Arabic-Indic digits
      else if (/[۰-۹]/.test(ch)) ch = String(ch.charCodeAt(0) - 0x06f0);
      else ch = ch.toLowerCase();
      out.push(ch);
      map.push(i);
    }
    return { text: out.join(""), map: map, original: s };
  }

  function loadDocs() {
    if (!docsPromise) {
      docsPromise = fetch("data/documents.json", { cache: "no-cache" })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        })
        .then(function (j) {
          return j.documents || [];
        });
    }
    return docsPromise;
  }

  function applyStatic() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      el.setAttribute(
        "placeholder",
        t(el.getAttribute("data-i18n-placeholder")),
      );
    });
    document.querySelectorAll("[data-i18n-label]").forEach(function (el) {
      el.setAttribute("aria-label", t(el.getAttribute("data-i18n-label")));
    });
    var page = document.body.dataset.titleKey;
  }

  var ICONS = {
    search:
      '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    lang: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
    a11y: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" clip-rule="evenodd" d="M12.1258 6.45755C12.7404 5.88688 13.125 5.07185 13.125 4.16699C13.125 2.4411 11.7259 1.04199 10 1.04199C8.27411 1.04199 6.875 2.4411 6.875 4.16699C6.875 5.07185 7.25958 5.88688 7.8742 6.45755C5.82146 7.29607 4.375 9.31261 4.375 11.667V13.9587H6.59535L7.84535 18.9587H12.1547L13.4047 13.9587H15.625V11.667C15.625 9.31261 14.1785 7.29607 12.1258 6.45755ZM8.125 4.16699C8.125 3.13146 8.96447 2.29199 10 2.29199C11.0355 2.29199 11.875 3.13146 11.875 4.16699C11.875 5.20253 11.0355 6.04199 10 6.04199C8.96447 6.04199 8.125 5.20253 8.125 4.16699ZM10 7.29199C7.58375 7.29199 5.625 9.25075 5.625 11.667V12.7087H7.57132L8.82132 17.7087H11.1787L12.4287 12.7087H14.375V11.667C14.375 9.25075 12.4162 7.29199 10 7.29199Z" fill="currentColor"></path></svg>',
    drop: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></svg>',
  };
  var FONT_SIZES = [100, 112.5, 125, 150];

  function buildChrome() {
    var current = document.body.dataset.page;
    if (C.heroImage) {
      document.documentElement.style.setProperty(
        "--hero-image",
        'url("' + C.heroImage + '")',
      );
      document.documentElement.classList.add("has-hero-image");
    }
    var header = document.getElementById("site-header");
    if (header) {
      var brand = C.logo
        ? '<img src="' + esc(C.logo) + '" alt="" class="brand-logo">'
        : '<span class="brand-mark">' + ICONS.drop + "</span>";
      header.innerHTML =
        '<div class="topbar"><div class="container topbar-inner">' +
        '<span data-i18n="footer_text"></span>' +
        '<button type="button" class="topbar-btn" data-a11y-toggle aria-expanded="false" aria-controls="a11y-panel">' +
        ICONS.a11y +
        '<span data-i18n="a11y_tools"></span></button>' +
        "</div></div>" +
        '<header class="site-header"><div class="container header-inner">' +
        '<a class="brand" href="index.html">' +
        brand +
        '<span class="brand-name" id="brand-name"></span></a>' +
        '<nav class="main-nav" data-i18n-label="nav_label"><ul>' +
        navItem("index.html", "nav_home", "home", current) +
        navItem("manuals.html", "nav_manuals", "manuals", current) +
        navItem("drawings.html", "nav_drawings", "drawings", current) +
        "</ul></nav>" +
        '<div class="header-tools">' +
        '<button type="button" class="tool-btn" id="search-toggle" aria-expanded="false" aria-controls="search-panel">' +
        ICONS.search +
        '<span data-i18n="search_button"></span></button>' +
        '<button type="button" class="tool-btn lang-toggle" id="lang-toggle"></button>' +
        "</div></div>" +
        '<div class="search-panel" id="search-panel"><div class="container">' +
        '<form class="search-form" role="search" action="search.html" method="get">' +
        '<label class="sr-only" for="hs-q" data-i18n="search_label"></label>' +
        '<input id="hs-q" name="q" type="search" data-i18n-placeholder="search_placeholder" autocomplete="off">' +
        '<button type="submit" class="btn" data-i18n="search_button"></button></form></div></div>' +
        "</header>";
      document
        .getElementById("lang-toggle")
        .addEventListener("click", function () {
          setLang(lang === "ar" ? "en" : "ar");
        });
      var sBtn = document.getElementById("search-toggle"),
        sPanel = document.getElementById("search-panel");
      function showSearch(open) {
        sPanel.classList.toggle("open", open);
        sBtn.setAttribute("aria-expanded", String(open));
        if (open)
          document.getElementById("hs-q").focus({ preventScroll: true });
      }
      sBtn.addEventListener("click", function () {
        showSearch(!sPanel.classList.contains("open"));
      });
      sPanel.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
          showSearch(false);
          sBtn.focus();
        }
      });
      if (current === "search") {
        sPanel.classList.add("open");
        sBtn.setAttribute("aria-expanded", "true");
      }
    }
    var footer = document.getElementById("site-footer");
    if (footer) {
      footer.innerHTML =
        '<footer class="site-footer"><div class="container footer-grid">' +
        '<div><strong class="footer-brand" id="brand-footer"></strong><p data-i18n="footer_text"></p></div>' +
        '<nav data-i18n-label="footer_links"><h2 data-i18n="footer_links"></h2><ul>' +
        '<li><a href="index.html" data-i18n="nav_home"></a></li>' +
        '<li><a href="manuals.html" data-i18n="nav_manuals"></a></li>' +
        '<li><a href="drawings.html" data-i18n="nav_drawings"></a></li>' +
        "</ul></nav></div></footer>";
    }
    buildA11y();
  }
  function navItem(href, key, id, current) {
    var cur = id === current ? ' aria-current="page"' : "";
    return (
      '<li><a href="' + href + '"' + cur + ' data-i18n="' + key + '"></a></li>'
    );
  }

  /* Floating accessibility button: text size + high contrast, remembered between visits. */
  function buildA11y() {
    var wrap = document.createElement("div");
    wrap.innerHTML =
      '<button type="button" class="a11y-fab" data-a11y-toggle aria-expanded="false" aria-controls="a11y-panel">' +
      ICONS.a11y +
      '<span class="sr-only" data-i18n="a11y_tools"></span></button>' +
      '<div class="a11y-panel" id="a11y-panel" role="group" aria-labelledby="a11y-title" hidden>' +
      '<h2 id="a11y-title" data-i18n="a11y_tools"></h2>' +
      '<div class="a11y-row"><button type="button" data-a11y="up" data-i18n="a11y_larger"></button><button type="button" data-a11y="down" data-i18n="a11y_smaller"></button></div>' +
      '<button type="button" data-a11y="contrast" aria-pressed="false" data-i18n="a11y_contrast"></button>' +
      '<button type="button" data-a11y="reset" data-i18n="a11y_reset"></button></div>';
    document.body.appendChild(wrap);

    var panel = document.getElementById("a11y-panel");
    var toggles = document.querySelectorAll("[data-a11y-toggle]");
    var contrastBtn = panel.querySelector('[data-a11y="contrast"]');
    var size = parseInt(store("portal-size"), 10);
    if (!(size >= 0 && size < FONT_SIZES.length)) size = 0;
    var contrast = store("portal-contrast") === "1";

    function apply() {
      document.documentElement.style.fontSize = FONT_SIZES[size] + "%";
      document.documentElement.classList.toggle("hc", contrast);
      contrastBtn.setAttribute("aria-pressed", String(contrast));
      store("portal-size", String(size));
      store("portal-contrast", contrast ? "1" : "0");
    }
    toggles.forEach(function (b) {
      b.addEventListener("click", function () {
        panel.hidden = !panel.hidden;
        toggles.forEach(function (x) {
          x.setAttribute("aria-expanded", String(!panel.hidden));
        });
        if (!panel.hidden) panel.querySelector("button").focus();
      });
    });
    panel.addEventListener("click", function (e) {
      var a = e.target.getAttribute && e.target.getAttribute("data-a11y");
      if (a === "up") size = Math.min(FONT_SIZES.length - 1, size + 1);
      else if (a === "down") size = Math.max(0, size - 1);
      else if (a === "contrast") contrast = !contrast;
      else if (a === "reset") {
        size = 0;
        contrast = false;
      } else return;
      apply();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) {
        panel.hidden = true;
        toggles.forEach(function (x) {
          x.setAttribute("aria-expanded", "false");
        });
        toggles[0].focus();
      }
    });
    apply();
  }

  function applyChrome() {
    var b = document.getElementById("lang-toggle");
    if (b) {
      b.innerHTML = ICONS.lang + "<span></span>";
      b.lastChild.textContent = t("lang_switch");
      b.setAttribute("aria-label", t("lang_switch_label"));
      b.setAttribute("lang", lang === "ar" ? "en" : "ar");
    }
  }

  function renderAll() {
    applyStatic();
    applyChrome();
    renderers.forEach(function (fn) {
      fn();
    });
  }
  function setLang(l) {
    lang = l;
    store("portal-lang", l);
    renderAll();
  }
  function onRender(fn) {
    renderers.push(fn);
  }

  window.Portal = {
    t: t,
    loc: loc,
    esc: esc,
    normalize: normalize,
    looseWithMap: looseWithMap,
    loadDocs: loadDocs,
    onRender: onRender,
    get lang() {
      return lang;
    },
    config: C,
  };

  document.addEventListener("DOMContentLoaded", function () {
    lang = pickLang();
    buildChrome();
    // Page scripts have already registered their renderers (they run before DOMContentLoaded).
    renderAll();
  });
})();
