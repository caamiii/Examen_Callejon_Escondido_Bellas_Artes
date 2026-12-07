/* ==========================================================================
   Callejón Escondido · interacciones
   - Idioma automático según el teléfono (es / en / pt / fr)
   - Variantes de Figma (hover) adaptadas a pantallas táctiles
   - Vistas previas de locales, formulario y agradecimiento (<dialog>)
   - Mapa interactivo, galería, menú, transiciones entre páginas
   ========================================================================== */
(function () {
  "use strict";

  var cfg = window.CALLEJON_CONFIG || {};
  var DICT = window.CALLEJON_I18N || {};
  var doc = document;
  var html = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    sget: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    sset: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
    sdel: function (k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  };

  /* ------------------------------------------------------------------ 1. Idioma */
  var LANGS = cfg.languages || ["es", "en", "pt", "fr"];
  var lang = "es";

  function detectLang() {
    var saved = store.get("ce-lang");
    if (saved && LANGS.indexOf(saved) > -1) return saved;
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "es"];
    for (var i = 0; i < list.length; i++) {
      var base = String(list[i]).toLowerCase().split("-")[0];
      if (LANGS.indexOf(base) > -1) return base;
    }
    return cfg.fallbackLanguage || "en";
  }

  function t(key) {
    var d = DICT[lang] || DICT.es || {};
    return d[key] != null ? d[key] : (DICT.es && DICT.es[key]) || "";
  }

  function applyLang(next) {
    lang = next;
    html.lang = next;
    $$("[data-i18n]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n"));
      if (v) el.textContent = v;
    });
    $$("[data-i18n-html]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n-html"));
      if (v) el.innerHTML = v; // contenido propio del sitio (solo <br>)
    });
    $$("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var p = pair.split(":");
        if (p.length === 2) { var v = t(p[1].trim()); if (v) el.setAttribute(p[0].trim(), v); }
      });
    });
    $$(".lang-switch__btn").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-lang") === next ? "true" : "false");
    });
  }

  applyLang(detectLang());
  doc.addEventListener("click", function (e) {
    var b = e.target.closest(".lang-switch__btn");
    if (!b) return;
    store.set("ce-lang", b.getAttribute("data-lang"));
    applyLang(b.getAttribute("data-lang"));
  });

  /* ------------------------------------------------------------------ 2. Toast */
  var toastTimer;
  function toast(msg) {
    var el = $(".toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }

  /* ------------------------------------------------------------------ 3. Variantes en táctil
     En Figma, los componentes cambian de variante con el cursor (ON_HOVER).
     En el teléfono: al tocar, el elemento muestra su variante, la sostiene
     ~0,4 s para que se note y recién entonces ejecuta su acción. */
  var TAP_HOLD = reduceMotion ? 120 : 420;
  var lastPointer = "mouse";

  function hostOf(el) { return el.closest("[data-card]") || el; }
  function setVariant(el, on) {
    el.classList.toggle("is-variant", on);
    var h = hostOf(el);
    if (h !== el) h.classList.toggle("is-variant", on);
  }

  doc.addEventListener("pointerdown", function (e) {
    lastPointer = e.pointerType || "mouse";
    if (lastPointer === "mouse") return;
    var el = e.target.closest("[data-variant]");
    if (el) setVariant(el, true);
  }, true);

  doc.addEventListener("pointercancel", function (e) {
    var el = e.target.closest && e.target.closest("[data-variant]");
    if (el && !el._holding) setVariant(el, false);
  }, true);

  doc.addEventListener("pointerup", function (e) {
    if (e.pointerType === "mouse") return;
    var el = e.target.closest("[data-variant]");
    if (!el) return;
    // si el dedo se fue sin "click" (p. ej. arrastre), quitamos la variante
    setTimeout(function () { if (!el._holding) setVariant(el, false); }, 650);
  }, true);

  doc.addEventListener("click", function (e) {
    var el = e.target.closest("[data-variant]");
    if (!el) return;
    if (el._released) return;                         // segundo click (ya sostenido)
    var keyboard = e.detail === 0;
    if (keyboard || lastPointer === "mouse") return;  // escritorio y teclado: inmediato
    var external = el.target === "_blank" || el.hasAttribute("download") || el.hasAttribute("data-maps");
    if (external) {                                   // los enlaces externos deben abrirse en el mismo gesto
      el._holding = true;
      setVariant(el, true);
      setTimeout(function () { el._holding = false; setVariant(el, false); }, 900);
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    if (el._holding) return;
    el._holding = true;
    setVariant(el, true);
    setTimeout(function () {
      el._released = true;
      el.click();
      el._released = false;
      el._holding = false;
      setTimeout(function () { setVariant(el, false); }, 350);
    }, TAP_HOLD);
  }, true);

  /* ------------------------------------------------------------------ 4. Transiciones entre páginas */
  (function () {
    var enter = store.sget("ce-nav");
    if (enter && !reduceMotion) doc.body.classList.add("page-enter-" + enter);
    store.sdel("ce-nav");
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) doc.body.className = doc.body.className.replace(/\bis-leaving-\S+/g, "").trim();
    });
    doc.addEventListener("click", function (e) {
      var a = e.target.closest("a[data-transition]");
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
      var type = a.getAttribute("data-transition");
      store.sset("ce-nav", type);
      if (reduceMotion) return;
      e.preventDefault();
      doc.body.classList.add("is-leaving-" + type);
      setTimeout(function () { window.location.href = a.href; }, 260);
    });
  })();

  /* ------------------------------------------------------------------ 5. Diálogos */
  var lastOpener = null;
  function openDialog(dlg, opener) {
    if (!dlg) return;
    lastOpener = opener || doc.activeElement;
    if (typeof dlg.showModal === "function") { if (!dlg.open) dlg.showModal(); }
    else dlg.setAttribute("open", "");
    html.classList.add("has-modal");
    if (dlg.id === "dlg-form") prepareForm(dlg);
  }
  function closeDialog(dlg) {
    if (!dlg || !dlg.open || dlg.classList.contains("is-closing")) return;
    dlg.classList.add("is-closing");
    setTimeout(function () {
      dlg.classList.remove("is-closing");
      if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open");
    }, reduceMotion ? 0 : 190);
  }
  $$("dialog").forEach(function (dlg) {
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); closeDialog(dlg); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) closeDialog(dlg); });
    dlg.addEventListener("close", function () {
      if (!$("dialog[open]")) html.classList.remove("has-modal");
      if (dlg.id === "dlg-form") resetFormPanels(dlg);
      if (lastOpener && lastOpener.focus) { try { lastOpener.focus({ preventScroll: true }); } catch (e) {} }
    });
  });
  doc.addEventListener("click", function (e) {
    var opener = e.target.closest("[data-dialog]");
    if (opener) { openDialog(doc.getElementById(opener.getAttribute("data-dialog")), opener); return; }
    var formOpener = e.target.closest("[data-open-form]");
    if (formOpener) { openDialog(doc.getElementById("dlg-form"), formOpener); return; }
    var closer = e.target.closest("[data-close]");
    if (closer) closeDialog(closer.closest("dialog"));
  });

  // Volver desde un local del Callejón Nueva Rosal reabre su vista previa
  (function () {
    var m = /[?&]callejon=([a-z-]+)/.exec(window.location.search);
    if (!m) return;
    var map = { "ayacucho": "preview-1", "almirante-montt": "preview-2", "nueva-rosal": "preview-3", "kulczewski": "preview-4" };
    var dlg = doc.getElementById(map[m[1]]);
    if (!dlg) return;
    if (history.replaceState) history.replaceState(null, "", window.location.pathname + window.location.hash);
    setTimeout(function () { openDialog(dlg, $('[data-dialog="' + dlg.id + '"]')); }, reduceMotion ? 0 : 380);
  })();

  /* ------------------------------------------------------------------ 6. Aparición al recorrer */
  if ("IntersectionObserver" in window) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); revealIO.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    $$("[data-reveal], .alley-card").forEach(function (el) { revealIO.observe(el); });

  } else {
    $$("[data-reveal], .alley-card").forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ------------------------------------------------------------------ 6b. Tarjetas que se encienden con el scroll
     Las tarjetas parten apagadas (20 %). Al recorrer la página, hacia abajo o
     hacia arriba, se enciende la que pasa por el centro de la pantalla y se
     apaga al salir de esa franja: como una linterna que acompaña la lectura. */
  (function () {
    var cards = $$("[data-card]");
    if (!cards.length) return;
    var raf = 0;
    function update() {
      raf = 0;
      var vh = window.innerHeight, mid = vh * 0.5, band = Math.max(110, vh * 0.2);
      cards.forEach(function (c) {
        var r = c.getBoundingClientRect();
        var center = r.top + r.height / 2;
        c.classList.toggle("is-lit", Math.abs(center - mid) < band);
      });
    }
    function req() { if (!raf) raf = requestAnimationFrame(update); }
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    update();
  })();

  /* ------------------------------------------------------------------ 7. Velo de entrada (linterna) */
  (function () {
    var veil = $("[data-intro]");
    if (!veil) return;
    if (reduceMotion || html.classList.contains("intro-seen")) { veil.remove(); return; }
    store.sset("ce-intro", "1");
    veil.style.pointerEvents = "auto";
    var done = function () { if (veil.parentNode) veil.remove(); };
    veil.addEventListener("click", done);
    setTimeout(function () { veil.style.pointerEvents = "none"; }, 1700);
    setTimeout(done, 2900);
  })();

  /* ------------------------------------------------------------------ 8. Linterna del héroe */
  (function () {
    var hero = $("[data-flashlight]");
    if (!hero || reduceMotion) return;
    var raf;
    function move(e) {
      var r = hero.getBoundingClientRect();
      var x = ((e.clientX - r.left) / r.width) * 100;
      var y = ((e.clientY - r.top) / r.height) * 100;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        hero.style.setProperty("--fx", x + "%");
        hero.style.setProperty("--fy", y + "%");
        hero.style.setProperty("--fo", "1");
      });
    }
    hero.addEventListener("pointermove", move, { passive: true });
    hero.addEventListener("pointerdown", move, { passive: true });
    hero.addEventListener("pointerleave", function () { hero.style.setProperty("--fo", "0"); });
    hero.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") setTimeout(function () { hero.style.setProperty("--fo", "0"); }, 900); });
  })();

  /* ------------------------------------------------------------------ 9. Mapa interactivo */
  (function () {
    var stage = $("[data-map]");
    if (!stage) return;
    if ("IntersectionObserver" in window && !reduceMotion) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { stage.classList.add("is-revealed"); io.disconnect(); }
        });
      }, { threshold: 0.22 });
      io.observe(stage);
    } else stage.classList.add("is-revealed");

    function activate(n) { if (n) stage.setAttribute("data-active", n); else stage.removeAttribute("data-active"); }
    // Recorrido automático y lento por las 4 lupas: zoom, cambio de color y aviso "Abrir en Google Maps"
    var links = $$(".lens__link"), cycleN = 0, cycleT = null, userUntil = 0;
    function cycle() {
      clearTimeout(cycleT);
      if (reduceMotion) return;
      if (Date.now() < userUntil || doc.hidden || !stage.classList.contains("is-revealed")) { cycleT = setTimeout(cycle, 1500); return; }
      links.forEach(function (l) { l.classList.remove("is-variant", "is-auto"); });
      cycleN = cycleN % links.length + 1;
      links[cycleN - 1].classList.add("is-variant", "is-auto");
      activate(String(cycleN));
      cycleT = setTimeout(function () {
        links[cycleN - 1].classList.remove("is-variant", "is-auto");
        activate(null);
        cycleT = setTimeout(cycle, 900);
      }, 2800);
    }
    function userTouch() {
      userUntil = Date.now() + 6000;
      links.forEach(function (l) { if (l.classList.contains("is-auto")) l.classList.remove("is-variant", "is-auto"); });
    }
    stage.addEventListener("pointerdown", userTouch, true);
    stage.addEventListener("pointerenter", userTouch);
    setTimeout(cycle, 2600);
    $$(".lens").forEach(function (li) {
      var n = getComputedStyle(li).getPropertyValue("--n").trim();
      var a = $("a", li);
      ["pointerenter", "focus", "pointerdown"].forEach(function (ev) { a.addEventListener(ev, function () { activate(n); }); });
      ["pointerleave", "blur"].forEach(function (ev) { a.addEventListener(ev, function () { activate(null); }); });
    });
    $$("[data-lens]").forEach(function (a) {
      var n = a.getAttribute("data-lens");
      var lens = $$(".lens__link")[Number(n) - 1];
      ["pointerenter", "focus", "pointerdown"].forEach(function (ev) {
        a.addEventListener(ev, function () { activate(n); if (lens) lens.classList.add("is-variant"); });
      });
      ["pointerleave", "blur"].forEach(function (ev) {
        a.addEventListener(ev, function () { activate(null); if (lens) setTimeout(function () { lens.classList.remove("is-variant"); }, 200); });
      });
    });
  })();

  /* ------------------------------------------------------------------ 10. Descarga del mapa
     - En un sitio normal: enlace directo con atributo download (Android,
       iPhone y computador). El servidor además envía el PDF como adjunto
       (ver _headers y .htaccess).
     - Dentro del visor de Claude (vista previa): usa su permiso de descargas. */
  var claudeDownloads = null;
  if (window.claude && typeof window.claude.use === "function") {
    window.claude.use("downloads").then(function (d) { claudeDownloads = d; }).catch(function () {});
  }
  doc.addEventListener("click", function (e) {
    var a = e.target.closest("[data-download]");
    if (!a) return;
    if (claudeDownloads) {
      e.preventDefault();
      toast(t("download.started"));
      fetch(a.href).then(function (r) { return r.blob(); }).then(function (blob) {
        return claudeDownloads.save({ filename: a.getAttribute("download") || "mapa.pdf", data: blob });
      }).catch(function (err) { if (!err || err.code !== "declined") window.open(a.href, "_blank"); });
      return;
    }
    if (!("download" in doc.createElement("a"))) { e.preventDefault(); window.location.href = a.href; }
    toast(t("download.started"));
  });

  /* ------------------------------------------------------------------ 11. Galería (3 fotos) */
  $$("[data-gallery]").forEach(function (g) {
    var win = $(".gallery__window", g);
    var track = $(".gallery__track", g);
    var slides = $$(".gallery__slide", g);
    var num = $("[data-gal-num]", g);
    var n = slides.length, view = 0, timer = null, visible = false, paused = false;
    var DELAY = 4500; // AFTER_TIMEOUT 4,5 s en Figma

    function show(v) {
      view = (v + n) % n;
      track.style.setProperty("--g", view);
      slides.forEach(function (s, i) { s.classList.toggle("is-current", i === view); s.setAttribute("aria-hidden", i === view ? "false" : "true"); });
      num.textContent = "0" + (view + 1);
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      g.classList.remove("is-playing");
      if (reduceMotion || paused || !visible || doc.hidden) return;
      void g.offsetWidth; // reinicia la barra de progreso
      g.classList.add("is-playing");
      timer = setTimeout(function () { show(view + 1); }, DELAY);
    }
    $$("[data-gal]", g).forEach(function (b) {
      b.addEventListener("click", function () { show(view + (b.getAttribute("data-gal") === "next" ? 1 : -1)); });
    });
    var x0 = null, y0 = null;
    win.addEventListener("pointerdown", function (e) { x0 = e.clientX; y0 = e.clientY; paused = true; schedule(); });
    win.addEventListener("pointerup", function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null; paused = false;
      if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) show(view + (dx < 0 ? 1 : -1));
      else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) show(view + 1);
      else schedule();
    });
    win.addEventListener("pointercancel", function () { x0 = null; paused = false; schedule(); });
    g.addEventListener("focusin", function () { paused = true; schedule(); });
    g.addEventListener("focusout", function () { paused = false; schedule(); });
    doc.addEventListener("visibilitychange", schedule);
    show(0);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; schedule(); }, { threshold: 0.5 }).observe(g);
    } else { visible = true; schedule(); }
  });

  /* ------------------------------------------------------------------ 12. Menú hamburguesa */
  (function () {
    var btn = $(".menu-btn");
    var menu = $("#site-menu");
    if (!btn || !menu) return;
    function open() {
      menu.hidden = false;
      menu.classList.remove("is-closing");
      menu.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
      btn.setAttribute("aria-label", t("nav.menuClose"));
      html.classList.add("has-modal");
      var first = $(".menu-link", menu);
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 60);
    }
    function close() {
      if (menu.hidden) return;
      menu.classList.add("is-closing");
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-label", t("nav.menu"));
      setTimeout(function () {
        menu.hidden = true; menu.classList.remove("is-open", "is-closing");
        if (!$("dialog[open]")) html.classList.remove("has-modal");
      }, reduceMotion ? 0 : 240);
      if (!$("dialog[open]")) btn.focus({ preventScroll: true });
    }
    btn.addEventListener("click", function () { menu.hidden ? open() : close(); });
    $("[data-menu-close]", menu).addEventListener("click", close);
    menu.addEventListener("click", function (e) { if (e.target === menu) close(); });
    menu.addEventListener("click", function (e) {
      var nav = e.target.closest("[data-menu-nav]");
      if (!nav) return;
      var href = nav.getAttribute("href");
      if (href && href.charAt(0) === "#") {
        e.preventDefault(); close();
        var target = doc.querySelector(href);
        if (target) setTimeout(function () { target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); }, 120);
      } else { close(); }
    });
    doc.addEventListener("keydown", function (e) {
      if (menu.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") { // mantiene el foco dentro del menú
        var f = $$("a, button", menu);
        if (e.shiftKey && doc.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && doc.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  })();

  /* ------------------------------------------------------------------ 13. Cabecera con sombra al recorrer */
  (function () {
    var h = $(".place-header");
    if (!h) return;
    var on = false;
    window.addEventListener("scroll", function () {
      var s = window.scrollY > 8;
      if (s !== on) { on = s; h.classList.toggle("is-scrolled", s); }
    }, { passive: true });
  })();

  /* ------------------------------------------------------------------ 14. Formulario "Cuéntanos tu experiencia"
     Envía cada relato a una Planilla de Google mediante Google Apps Script
     (ver LEEME-formulario.md). Si no hay conexión, lo guarda en el teléfono
     y lo reenvía solo cuando vuelve la señal. */
  var QUEUE_KEY = "ce-relatos-pendientes";

  function prepareForm(dlg) {
    var pre = dlg.getAttribute("data-prefill");
    var input = $("#f-lugar", dlg);
    if (pre && input && !input.value) input.value = pre;
  }
  function resetFormPanels(dlg) {
    var f = $('[data-panel="form"]', dlg), th = $('[data-panel="thanks"]', dlg);
    if (th && !th.hidden) { th.hidden = true; f.hidden = false; }
  }
  function readQueue() { try { return JSON.parse(store.get(QUEUE_KEY) || "[]"); } catch (e) { return []; } }
  function writeQueue(q) { store.set(QUEUE_KEY, JSON.stringify(q.slice(-20))); }

  function send(payload) {
    if (!cfg.formEndpoint) {
      return Promise.reject(new Error("Falta configurar formEndpoint en js/config.js"));
    }
    return fetch(cfg.formEndpoint, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: new URLSearchParams(payload).toString(),
      keepalive: true
    });
  }
  function flushQueue() {
    if (!cfg.formEndpoint || !navigator.onLine) return;
    var q = readQueue();
    if (!q.length) return;
    writeQueue([]);
    q.forEach(function (p) { send(p).catch(function () { writeQueue(readQueue().concat([p])); }); });
  }
  window.addEventListener("online", flushQueue);
  setTimeout(flushQueue, 1500);

  (function () {
    var form = $("#share-form");
    if (!form) return;
    var dlg = form.closest("dialog");
    var status = $(".form-status", form);
    var required = $$("[required]", form);

    required.forEach(function (el) {
      el.addEventListener("input", function () { if (el.value.trim()) el.removeAttribute("aria-invalid"); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      status.textContent = "";
      var invalid = required.filter(function (el) { return !el.value.trim(); });
      required.forEach(function (el) { el.toggleAttribute("aria-invalid", invalid.indexOf(el) > -1); if (invalid.indexOf(el) > -1) el.setAttribute("aria-invalid", "true"); });
      if (invalid.length) { status.textContent = t("form.invalid"); invalid[0].focus(); return; }

      var data = new FormData(form);
      var payload = {
        fecha: new Date().toISOString(),
        lugar: String(data.get("lugar") || "").trim(),
        experiencia: String(data.get("experiencia") || "").trim(),
        nombre: String(data.get("nombre") || "").trim() || "Anónimo",
        otro_lugar: String(data.get("otro_lugar") || "").trim(),
        otro_donde: String(data.get("otro_donde") || "").trim(),
        otro_porque: String(data.get("otro_porque") || "").trim(),
        pagina: doc.title,
        idioma: lang
      };
      var isBot = String(data.get("sitio_web") || "").length > 0;

      form.classList.add("is-sending");
      var btnLabel = $(".btn-pill__label", form);
      var prev = btnLabel.textContent;
      btnLabel.textContent = t("form.sending");

      var done = function (ok) {
        form.classList.remove("is-sending");
        btnLabel.textContent = prev;
        if (!ok) { status.textContent = t("form.error"); return; }
        form.reset();
        var fp = $('[data-panel="form"]', dlg), tp = $('[data-panel="thanks"]', dlg);
        fp.hidden = true; tp.hidden = false;
        var title = $(".sheet__title--thanks", tp);
        if (title) title.focus({ preventScroll: true });
      };

      if (isBot) { done(true); return; }
      send(payload).then(function () { done(true); }).catch(function (err) {
        writeQueue(readQueue().concat([payload]));
        if (!cfg.formEndpoint) {
          console.warn("[Callejón Escondido] " + err.message + ". El relato quedó guardado solo en este navegador.");
          done(true);
        } else done(false);
      });
    });
  })();
})();
