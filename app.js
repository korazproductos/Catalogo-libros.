/*
 * Koräz · catálogo de mandalas
 * ----------------------------
 * JavaScript sin dependencias. Construye el catálogo desde data/catalog.js
 * y los textos desde data/i18n.js.
 *
 * Reglas de seguridad que sigue este archivo:
 *  - Nunca usa innerHTML, outerHTML, insertAdjacentHTML ni document.write:
 *    todo el texto entra con textContent y los nodos se crean con createElement.
 *  - Los enlaces de tienda solo se aceptan si son https:// y de un dominio de Amazon.
 *  - Las rutas de imágenes solo pueden apuntar a la carpeta assets/ de este sitio.
 *  - Los enlaces que abren pestaña nueva llevan rel="noopener noreferrer".
 *  - No hay claves, tokens ni llamadas a servicios externos.
 */
(function () {
  "use strict";

  /* ------------------------------------------------------------------
   * Configuración de seguridad
   * ------------------------------------------------------------------ */
  // Dominios aceptados para los botones de compra. Para añadir otro, amplía esta lista.
  var STORE_HOST_PATTERNS = [
    /^(?:www\.)?amazon\.(?:com|es|de|fr|it|nl|pl|se|ca|in|sg|ae|sa|eg|com\.mx|com\.br|com\.au|com\.tr|com\.be|co\.uk|co\.jp)$/,
    /^amzn\.(?:to|eu)$/
  ];
  // Nombre visible de cada tienda regional (clave usada en "stores" del catálogo).
  var MARKETS = {
    "es": "Amazon.es", "com": "Amazon.com", "com.mx": "Amazon.com.mx", "co.uk": "Amazon.co.uk",
    "de": "Amazon.de", "fr": "Amazon.fr", "it": "Amazon.it", "nl": "Amazon.nl", "pl": "Amazon.pl",
    "se": "Amazon.se", "ca": "Amazon.ca", "com.au": "Amazon.com.au", "co.jp": "Amazon.co.jp",
    "com.br": "Amazon.com.br", "in": "Amazon.in"
  };
  var ASSET_PATH = /^assets\/[a-z0-9][a-z0-9_\/-]*$/;
  var ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,40}$/;
  var EMAIL_PATTERN = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;
  var STORAGE_KEY = "koraz.lang";
  var ALLOWED_ATTRS = {
    "id": 1, "type": 1, "role": 1, "alt": 1, "width": 1, "height": 1, "loading": 1, "decoding": 1,
    "sizes": 1, "hidden": 1, "tabindex": 1, "lang": 1, "title": 1, "href": 1, "src": 1, "srcset": 1,
    "target": 1, "rel": 1
  };

  /* ------------------------------------------------------------------
   * Utilidades seguras
   * ------------------------------------------------------------------ */
  function safeStoreUrl(raw) {
    if (typeof raw !== "string" || raw.length === 0 || raw.length > 2048) return null;
    var url;
    try { url = new URL(raw); } catch (e) { return null; }
    if (url.protocol !== "https:") return null;           // nunca javascript:, data:, http:...
    if (url.username || url.password || url.port) return null;
    var host = url.hostname.toLowerCase();
    var ok = STORE_HOST_PATTERNS.some(function (re) { return re.test(host); });
    return ok ? url.href : null;
  }

  function safeAssetBase(raw) {
    return typeof raw === "string" && ASSET_PATH.test(raw) ? raw : null;
  }

  function safeEmail(raw) {
    return typeof raw === "string" && EMAIL_PATTERN.test(raw) ? raw : null;
  }

  function isSafeHref(value) {
    return /^https:\/\//.test(value) || /^#[A-Za-z0-9_-]*$/.test(value) || /^mailto:[^\s<>"']+$/.test(value);
  }

  // Crea un elemento con atributos permitidos y texto plano. Nunca interpreta HTML.
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var value = attrs[key];
        if (value === null || value === undefined || value === false) return;
        if (key === "class") { node.className = String(value); return; }
        if (key === "text") { node.textContent = String(value); return; }
        var isAria = key.indexOf("aria-") === 0, isData = key.indexOf("data-") === 0;
        if (!isAria && !isData && !ALLOWED_ATTRS[key]) throw new Error("Atributo no permitido: " + key);
        var str = value === true ? "" : String(value);
        if (key === "href" && !isSafeHref(str)) throw new Error("Enlace no permitido");
        if ((key === "src" || key === "srcset") && str.indexOf("assets/") !== 0) throw new Error("Imagen no permitida");
        node.setAttribute(key, str);
      });
    }
    (children || []).forEach(function (child) {
      if (child === null || child === undefined) return;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
    return node;
  }

  function deepFreeze(obj) {
    if (obj && typeof obj === "object" && !Object.isFrozen(obj)) {
      Object.freeze(obj);
      Object.keys(obj).forEach(function (k) { deepFreeze(obj[k]); });
    }
    return obj;
  }

  var storage = {
    get: function (key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } },
    set: function (key, value) { try { window.localStorage.setItem(key, value); } catch (e) { /* modo privado o bloqueado */ } }
  };

  /* ------------------------------------------------------------------
   * Datos
   * ------------------------------------------------------------------ */
  var I18N = window.KORAZ_I18N;
  var CATALOG = window.KORAZ_CATALOG;

  function showFatal() {
    var status = document.getElementById("status");
    if (status) status.textContent = "No se pudo cargar el catálogo. Recarga la página. / The catalog couldn't load. Reload the page.";
  }

  if (!I18N || !CATALOG || !Array.isArray(CATALOG.collections)) { showFatal(); return; }
  deepFreeze(I18N);
  deepFreeze(CATALOG);

  var LANGS = Object.keys(I18N.languages || {}).filter(function (code) {
    return /^[a-z]{2}(?:-[A-Z]{2})?$/.test(code) && I18N.strings && I18N.strings[code];
  });
  var DEFAULT_LANG = LANGS.indexOf(I18N.defaultLanguage) >= 0 ? I18N.defaultLanguage : LANGS[0];

  // Colecciones válidas (ids seguros y libros con datos mínimos)
  var COLLECTIONS = CATALOG.collections.filter(function (c) {
    return c && ID_PATTERN.test(c.id) && Array.isArray(c.books);
  });
  var COLLECTION_IDS = COLLECTIONS.map(function (c) { return c.id; });

  var state = { lang: DEFAULT_LANG, filter: "all", lastTrigger: null };

  /* ------------------------------------------------------------------
   * Idioma
   * ------------------------------------------------------------------ */
  function pickLanguage() {
    var fromUrl = new URLSearchParams(window.location.search).get("lang");
    if (fromUrl && LANGS.indexOf(fromUrl) >= 0) return fromUrl;
    var stored = storage.get(STORAGE_KEY);
    if (stored && LANGS.indexOf(stored) >= 0) return stored;
    var prefs = navigator.languages || [navigator.language || ""];
    for (var i = 0; i < prefs.length; i++) {
      var base = String(prefs[i] || "").slice(0, 2).toLowerCase();
      if (LANGS.indexOf(base) >= 0) return base;
    }
    return DEFAULT_LANG;
  }

  // Traduce una clave y sustituye {variables}. El resultado se usa siempre como texto plano.
  function t(key, vars) {
    var table = I18N.strings[state.lang] || {};
    var fallback = I18N.strings[DEFAULT_LANG] || {};
    var text = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : fallback[key];
    if (typeof text !== "string") return key;
    return text.replace(/\{([a-z]+)\}/g, function (match, name) {
      return vars && Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match;
    });
  }

  // Lee un campo traducible { es: "...", en: "..." } con respaldo al idioma por defecto.
  function local(field) {
    if (typeof field === "string") return field;
    if (!field || typeof field !== "object") return "";
    if (typeof field[state.lang] === "string") return field[state.lang];
    if (typeof field[DEFAULT_LANG] === "string") return field[DEFAULT_LANG];
    return "";
  }

  function staticVars() {
    var year = Number(CATALOG.site && CATALOG.site.copyrightYear) || new Date().getFullYear();
    return { year: year };
  }

  function applyStaticTexts() {
    var vars = staticVars();
    document.documentElement.setAttribute("lang", state.lang);
    document.title = t("meta.title");
    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      node.textContent = t(node.getAttribute("data-i18n"), vars);
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach(function (node) {
      node.setAttribute("aria-label", t(node.getAttribute("data-i18n-aria-label"), vars));
    });
    document.querySelectorAll("[data-i18n-content]").forEach(function (node) {
      node.setAttribute("content", t(node.getAttribute("data-i18n-content"), vars));
    });
  }

  function renderLanguageSwitch() {
    var box = document.getElementById("lang-switch");
    if (!box) return;
    box.replaceChildren();
    LANGS.forEach(function (code) {
      var info = I18N.languages[code] || {};
      var btn = el("button", {
        "type": "button",
        "lang": code,
        "aria-pressed": code === state.lang ? "true" : "false",
        "aria-label": info.label || code,
        "data-lang": code,
        "text": info.short || code.toUpperCase()
      });
      btn.addEventListener("click", function () { setLanguage(code, true); });
      box.appendChild(btn);
    });
  }

  function setLanguage(code, remember) {
    if (LANGS.indexOf(code) < 0) return;
    state.lang = code;
    if (remember) storage.set(STORAGE_KEY, code);
    applyStaticTexts();
    renderLanguageSwitch();
    renderContact();
    renderCatalog();
    var dialog = document.getElementById("book-dialog");
    if (dialog && dialog.open && dialog.dataset.book) openDialog(dialog.dataset.book, false);
  }

  /* ------------------------------------------------------------------
   * Catálogo
   * ------------------------------------------------------------------ */
  function levelDots(level) {
    var n = Math.max(1, Math.min(3, Number(level) || 1));
    var box = el("span", { "class": "level", "aria-hidden": "true" });
    for (var i = 1; i <= 3; i++) box.appendChild(el("span", { "class": i <= n ? "on" : "" }));
    return box;
  }

  function storeLinks(book) {
    var prefs = (I18N.languages[state.lang] && I18N.languages[state.lang].amazon) || [];
    var keys = Object.keys(book.stores || {}).filter(function (k) { return MARKETS[k]; });
    keys.sort(function (a, b) {
      var ia = prefs.indexOf(a), ib = prefs.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    var out = [];
    keys.forEach(function (k) {
      var url = safeStoreUrl(book.stores[k]);
      if (url) out.push({ market: k, label: MARKETS[k], url: url });
      else if (book.stores[k]) console.warn("Enlace de tienda ignorado (no es https de Amazon):", book.id, k);
    });
    return out;
  }

  function coverImage(book, collection, className, sizes, eager) {
    var base = safeAssetBase(local(book.cover));
    var alt = t("book.coverAlt", { title: local(book.title), n: book.volume, collection: local(collection.name) });
    if (!base) return el("span", { "class": className, "role": "img", "aria-label": alt });
    return el("img", {
      "class": className,
      "src": base + "-360.webp",
      "srcset": base + "-360.webp 360w, " + base + "-720.webp 720w",
      "sizes": sizes,
      "width": 360, "height": 466,
      "alt": alt,
      "loading": eager ? "eager" : "lazy",
      "decoding": "async"
    });
  }

  function renderFilters() {
    var box = document.getElementById("filters");
    if (!box) return;
    box.replaceChildren();
    var options = [{ id: "all", label: t("catalog.all"), level: null }].concat(COLLECTIONS.map(function (c) {
      return { id: c.id, label: local(c.shortName) || local(c.name), level: c.level, levelLabel: local(c.levelLabel) };
    }));
    options.forEach(function (opt) {
      var btn = el("button", {
        "type": "button",
        "class": "filter",
        "aria-pressed": state.filter === opt.id ? "true" : "false",
        "data-filter": opt.id
      }, [opt.label]);
      if (opt.level) {
        btn.appendChild(levelDots(opt.level));
        btn.appendChild(el("span", { "class": "visually-hidden", "text": ". " + t("level.aria", { label: opt.levelLabel }) }));
      }
      btn.addEventListener("click", function () { setFilter(opt.id, true); });
      box.appendChild(btn);
    });
  }

  function renderBook(book, collection) {
    var title = local(book.title);
    var links = storeLinks(book);
    var coverBtn = el("button", {
      "type": "button",
      "class": "cover-btn",
      "aria-label": t("book.openDetails", { title: title }),
      "data-book": book.id
    }, [el("span", { "class": "cover-frame" }, [
      coverImage(book, collection, "cover", "(min-width: 1100px) 340px, (min-width: 760px) 30vw, 46vw", false)
    ])]);
    coverBtn.addEventListener("click", function () { state.lastTrigger = coverBtn; openDialog(book.id, true); });

    var actions = el("div", { "class": "book-actions" });
    if (links.length) {
      actions.appendChild(el("a", {
        "class": "btn btn-primary",
        "href": links[0].url,
        "target": "_blank",
        "rel": "noopener noreferrer"
      }, [t("book.buy", { store: links[0].label })]));
    } else {
      actions.appendChild(el("span", { "class": "btn btn-soon" }, [t("book.soon")]));
    }
    var detailsBtn = el("button", { "type": "button", "class": "btn btn-secondary", "data-book": book.id }, [t("book.details")]);
    detailsBtn.addEventListener("click", function () { state.lastTrigger = detailsBtn; openDialog(book.id, true); });
    actions.appendChild(detailsBtn);

    return el("li", { "class": "book" }, [
      coverBtn,
      el("div", { "class": "book-body" }, [
        el("p", { "class": "book-vol", "text": t("book.volume", { n: book.volume }) }),
        el("h4", { "class": "book-title", "text": title }),
        el("p", { "class": "book-desc", "text": local(book.description) }),
        el("p", { "class": "book-meta", "text": t("book.designs", { n: book.designs || 90 }) })
      ]),
      actions
    ]);
  }

  function renderCatalog() {
    var root = document.getElementById("collections");
    if (!root) return;
    renderFilters();
    root.replaceChildren();
    COLLECTIONS.forEach(function (collection) {
      var books = collection.books.filter(function (b) { return b && ID_PATTERN.test(String(b.id)); });
      var level = el("span", { "class": "collection-level" }, [levelDots(collection.level), local(collection.levelLabel)]);
      var section = el("section", {
        "class": "collection",
        "data-collection": collection.id,
        "aria-labelledby": "col-" + collection.id,
        "hidden": state.filter !== "all" && state.filter !== collection.id
      }, [
        el("div", { "class": "collection-head" }, [
          el("div", { "class": "collection-title-row" }, [
            el("h3", { "id": "col-" + collection.id, "text": local(collection.name) }),
            level
          ]),
          el("p", { "text": local(collection.description) })
        ]),
        el("ul", { "class": "books" }, books.map(function (b) { return renderBook(b, collection); }))
      ]);
      root.appendChild(section);
    });
    updateStatus();
  }

  function updateStatus() {
    var status = document.getElementById("status");
    if (!status) return;
    var n = 0;
    COLLECTIONS.forEach(function (c) {
      if (state.filter === "all" || state.filter === c.id) n += c.books.length;
    });
    status.textContent = n === 1 ? t("catalog.showing.one") : t("catalog.showing.other", { n: n });
  }

  function setFilter(id, updateUrl) {
    if (id !== "all" && COLLECTION_IDS.indexOf(id) < 0) id = "all";
    state.filter = id;
    document.querySelectorAll(".filter").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-filter") === id ? "true" : "false");
    });
    document.querySelectorAll(".collection").forEach(function (sec) {
      sec.hidden = !(id === "all" || sec.getAttribute("data-collection") === id);
    });
    updateStatus();
    if (updateUrl && window.history && window.history.replaceState) {
      var url = new URL(window.location.href);
      if (id === "all") url.searchParams.delete("c"); else url.searchParams.set("c", id);
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  }

  /* ------------------------------------------------------------------
   * Ficha del libro (diálogo)
   * ------------------------------------------------------------------ */
  function findBook(id) {
    for (var i = 0; i < COLLECTIONS.length; i++) {
      var c = COLLECTIONS[i];
      for (var j = 0; j < c.books.length; j++) {
        if (c.books[j].id === id) return { book: c.books[j], collection: c };
      }
    }
    return null;
  }

  function openDialog(id, show) {
    var found = findBook(id);
    var dialog = document.getElementById("book-dialog");
    if (!found || !dialog) return;
    var book = found.book, collection = found.collection;
    dialog.dataset.book = book.id;

    var img = document.getElementById("dlg-img");
    var base = safeAssetBase(local(book.cover));
    if (img && base) {
      img.setAttribute("src", base + "-720.webp");
      img.setAttribute("srcset", base + "-360.webp 360w, " + base + "-720.webp 720w");
      img.setAttribute("sizes", "(min-width: 700px) 360px, 60vw");
      img.setAttribute("alt", t("book.coverAlt", { title: local(book.title), n: book.volume, collection: local(collection.name) }));
    }
    document.getElementById("dlg-collection").textContent = local(collection.name) + ". " + local(collection.levelLabel);
    document.getElementById("dlg-title").textContent = local(book.title);
    document.getElementById("dlg-vol").textContent = t("book.volume", { n: book.volume });
    document.getElementById("dlg-desc").textContent = local(book.description);

    var list = document.getElementById("dlg-stores");
    list.replaceChildren();
    var links = storeLinks(book);
    links.forEach(function (link, index) {
      list.appendChild(el("li", null, [el("a", {
        "class": "btn " + (index === 0 ? "btn-primary" : "btn-secondary"),
        "href": link.url,
        "target": "_blank",
        "rel": "noopener noreferrer"
      }, [link.label])]));
    });
    document.getElementById("dlg-notyet").hidden = links.length > 0;

    if (show && !dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      var close = document.getElementById("dlg-close");
      if (close) close.focus();
    }
  }

  function setupDialog() {
    var dialog = document.getElementById("book-dialog");
    if (!dialog) return;
    var close = document.getElementById("dlg-close");
    function shut() {
      if (typeof dialog.close === "function") dialog.close(); else dialog.removeAttribute("open");
    }
    if (close) close.addEventListener("click", shut);
    // Clic en el fondo oscuro: cierra
    dialog.addEventListener("click", function (event) { if (event.target === dialog) shut(); });
    dialog.addEventListener("close", function () {
      delete dialog.dataset.book;
      if (state.lastTrigger && document.contains(state.lastTrigger)) state.lastTrigger.focus();
    });
  }

  /* ------------------------------------------------------------------
   * Contacto para negocios (solo si hay un correo válido en el catálogo)
   * ------------------------------------------------------------------ */
  function renderContact() {
    var box = document.getElementById("contact");
    if (!box) return;
    box.replaceChildren();
    var email = safeEmail(CATALOG.site && CATALOG.site.contactEmail);
    if (!email) return;
    box.appendChild(el("a", { "class": "btn btn-primary", "href": "mailto:" + email }, [t("business.cta", { email: email })]));
  }

  /* ------------------------------------------------------------------
   * Inicio
   * ------------------------------------------------------------------ */
  function init() {
    state.lang = pickLanguage();
    var fromUrl = new URLSearchParams(window.location.search).get("c");
    state.filter = fromUrl && COLLECTION_IDS.indexOf(fromUrl) >= 0 ? fromUrl : "all";
    applyStaticTexts();
    renderLanguageSwitch();
    renderContact();
    renderCatalog();
    setupDialog();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
