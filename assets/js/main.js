/* Автошкола «Магістраль» — інтерактивність сайту (без залежностей) */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");
  var DATA = window.MAGISTRAL || { groups: [], formats: {}, branches: {}, forms: {} };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var MONTHS = ["січня", "лютого", "березня", "квітня", "травня", "червня", "липня", "серпня", "вересня", "жовтня", "листопада", "грудня"];
  var WEEKDAYS = ["неділя", "понеділок", "вівторок", "середа", "четвер", "пʼятниця", "субота"];

  function parseDate(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* ---------- Шапка ---------- */
  var header = $(".site-header");
  var mobileBar = $(".mobile-bar");
  function onScroll() {
    var y = window.scrollY;
    if (header) header.classList.toggle("is-scrolled", y > 8);
    if (mobileBar) mobileBar.classList.toggle("is-visible", y > 420);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Мобільне меню ---------- */
  var burger = $(".burger");
  var menu = $("#mobile-menu");
  function setMenu(open) {
    if (!burger || !menu) return;
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрити меню" : "Відкрити меню");
    menu.classList.toggle("is-open", open);
    menu.toggleAttribute("inert", !open);
    document.body.classList.toggle("menu-open", open);
    if (open) { var first = $("a", menu); if (first) first.focus(); }
  }
  if (burger && menu) {
    menu.setAttribute("inert", "");
    burger.addEventListener("click", function () { setMenu(burger.getAttribute("aria-expanded") !== "true"); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a, [data-lead]")) setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) { setMenu(false); burger.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 960) setMenu(false); });
  }

  /* ---------- Поява блоків під час скролу ---------- */
  var reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- Розклад груп ---------- */
  function upcomingGroups() {
    var t = today();
    return (DATA.groups || [])
      .filter(function (g) { return parseDate(g.date) >= t; })
      .sort(function (a, b) { return parseDate(a.date) - parseDate(b.date); });
  }

  function formatDate(d) { return d.getDate() + " " + MONTHS[d.getMonth()]; }

  var ICON_PIN = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';

  function groupRow(g) {
    var d = parseDate(g.date);
    var f = DATA.formats[g.format] || { name: "Група", days: "", time: "" };
    var b = g.branch && DATA.branches[g.branch];
    var timeLine = [f.days, f.time].filter(Boolean).join(" · ");
    return '<article class="sched-row" data-format="' + esc(g.format) + '" data-branch="' + esc(g.branch || "") + '">' +
      '<div class="sched-row__date"><span>Старт · ' + WEEKDAYS[d.getDay()] + '</span><b>' + formatDate(d) + '</b></div>' +
      '<div class="sched-row__format"><b>Категорія ' + esc(g.category) + ' · ' + esc(f.name) + '</b><span>' + esc(timeLine) + '</span></div>' +
      '<div class="sched-row__place">' + ICON_PIN + '<span>' + (b ? esc(b.full) : "Адресу філії уточнить менеджер") + '</span></div>' +
      '<button type="button" class="btn btn--accent btn--sm" data-lead data-course="Категорія ' + esc(g.category) + '" data-group="' + esc(formatDate(d) + " · " + f.name + (b ? " · " + b.short : "")) + '"' + (b ? ' data-branch="' + esc(b.option) + '"' : "") + '>Записатися</button>' +
      '</article>';
  }

  var EMPTY = '<div class="sched-empty"><p><b>Нові групи зараз формуються.</b><br>Залиште номер — повідомимо дату старту у зручній для вас філії.</p>' +
    '<button type="button" class="btn btn--accent" data-lead data-title="Повідомити про старт групи">Повідомити мене</button></div>';

  $$("[data-schedule]").forEach(function (wrap) {
    var limit = parseInt(wrap.getAttribute("data-limit") || "0", 10);
    var filterRoot = $("[data-schedule-filters]");
    function render() {
      var list = upcomingGroups();
      if (filterRoot) {
        var fFormat = ($('input[name="f-format"]:checked', filterRoot) || {}).value || "all";
        var fBranch = ($('input[name="f-branch"]:checked', filterRoot) || {}).value || "all";
        list = list.filter(function (g) {
          return (fFormat === "all" || g.format === fFormat) && (fBranch === "all" || g.branch === fBranch);
        });
      }
      if (limit) list = list.slice(0, limit);
      wrap.innerHTML = list.length ? list.map(groupRow).join("") : EMPTY;
    }
    render();
    if (filterRoot) filterRoot.addEventListener("change", render);
  });

  /* Табло «найближчий старт» */
  $$("[data-next-start]").forEach(function (el) {
    var list = upcomingGroups();
    var dateEl = $("[data-next-date]", el);
    var metaEl = $("[data-next-meta]", el);
    if (!list.length) {
      if (dateEl) dateEl.textContent = "Скоро";
      if (metaEl) metaEl.textContent = "Набір у нові групи вже відкрито";
      return;
    }
    var d = parseDate(list[0].date);
    var days = Math.round((d - today()) / 864e5);
    if (dateEl) dateEl.textContent = formatDate(d);
    if (metaEl) metaEl.textContent = "Категорія " + list[0].category + " · " + (days === 0 ? "сьогодні" : days === 1 ? "завтра" : "через " + days + " " + plural(days, ["день", "дні", "днів"]));
  });

  function plural(n, f) { var a = n % 10, b = n % 100; return a === 1 && b !== 11 ? f[0] : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? f[1] : f[2]; }

  /* ---------- Графік роботи: «відчинено зараз» ---------- */
  var HOURS = { 1: [7.5, 20], 2: [7.5, 20], 3: [7.5, 20], 4: [7.5, 20], 5: [9, 18], 6: [9.5, 13], 0: null };
  $$("[data-hours] li[data-day]").forEach(function (li) {
    var days = li.getAttribute("data-day").split(",").map(Number);
    if (days.indexOf(new Date().getDay()) > -1) li.classList.add("is-today");
  });
  $$("[data-open-state]").forEach(function (el) {
    var now = new Date(), h = HOURS[now.getDay()], t = now.getHours() + now.getMinutes() / 60;
    var open = h && t >= h[0] && t < h[1];
    el.classList.toggle("is-closed", !open);
    $("span:last-child", el).textContent = open ? "Зараз відчинено — телефонуйте" : "Зараз зачинено — залиште заявку, передзвонимо";
  });

  /* ---------- Маска телефону ---------- */
  function digits(v) { return v.replace(/\D/g, ""); }
  function formatPhone(v) {
    var d = digits(v);
    if (d.indexOf("38") === 0) d = d.slice(2);                         // код країни
    if (d.length > 10 && d.indexOf("038") === 0) d = d.slice(3);       // вставили +380… після префікса
    if (d.length > 10 && d.indexOf("00") === 0) d = d.slice(1);        // вставили 0… після префікса
    if (d.length === 11 && d.indexOf("80") === 0) d = d.slice(1);      // формат 80XXXXXXXXX
    if (d.length && d.charAt(0) !== "0") d = "0" + d;
    d = d.slice(0, 10);
    var out = "+38 (" + d.slice(0, 3);
    if (d.length >= 3) out += ") " + d.slice(3, 6);
    if (d.length >= 6) out += "-" + d.slice(6, 8);
    if (d.length >= 8) out += "-" + d.slice(8, 10);
    return d.length ? out : "";
  }
  $$('input[type="tel"]').forEach(function (inp) {
    inp.addEventListener("input", function () {
      var pos = inp.selectionStart, before = inp.value.length;
      inp.value = formatPhone(inp.value);
      if (document.activeElement === inp && pos !== before) {
        var p = Math.max(0, pos + (inp.value.length - before));
        try { inp.setSelectionRange(p, p); } catch (e) {}
      }
    });
    inp.addEventListener("focus", function () { if (!inp.value) inp.value = "+38 (0"; });
    inp.addEventListener("blur", function () { if (digits(inp.value).length <= 3) inp.value = ""; });
  });

  /* ---------- Форми заявок ---------- */
  function validate(form) {
    var ok = true;
    $$("[data-validate]", form).forEach(function (inp) {
      var field = inp.closest(".field");
      var type = inp.getAttribute("data-validate");
      var v = inp.value.trim();
      var valid = type === "phone" ? digits(v).length === 12 : type === "name" ? v.length >= 2 : !!v;
      if (field) field.classList.toggle("is-invalid", !valid);
      inp.setAttribute("aria-invalid", String(!valid));
      if (!valid && ok) { inp.focus(); ok = false; }
    });
    return ok;
  }

  function send(payload) {
    var cfg = DATA.forms || {};
    if (!cfg.endpoint) {
      try {
        var stored = JSON.parse(localStorage.getItem("magistral-leads") || "[]");
        stored.push(payload);
        localStorage.setItem("magistral-leads", JSON.stringify(stored));
      } catch (e) {}
      if (window.console) console.info("[Магістраль] Демо-режим: заявку збережено локально. Вкажіть forms.endpoint у assets/js/data.js", payload);
      return new Promise(function (r) { setTimeout(r, 600); });
    }
    return fetch(cfg.endpoint, {
      method: cfg.method || "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r; });
  }

  $$("form[data-lead-form]").forEach(function (form) {
    $$("[data-validate]", form).forEach(function (inp) {
      inp.addEventListener("input", function () {
        var f = inp.closest(".field");
        if (f && f.classList.contains("is-invalid")) validate(form);
      });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(form)) return;
      var btn = $('[type="submit"]', form);
      var err = $(".form-error", form);
      if (err) err.hidden = true;
      btn.classList.add("is-loading");
      var payload = { page: location.pathname, source: form.getAttribute("data-lead-form") || "form", sentAt: new Date().toISOString() };
      new FormData(form).forEach(function (v, k) { payload[k] = v; });
      send(payload).then(function () {
        var wrap = form.closest("[data-form-wrap]") || form.parentElement;
        wrap.classList.add("is-sent");
        var s = $(".form-success", wrap);
        if (s) { s.setAttribute("tabindex", "-1"); s.focus({ preventScroll: true }); }
        form.reset();
      }).catch(function () {
        if (err) err.hidden = false;
      }).then(function () { btn.classList.remove("is-loading"); });
    });
  });

  /* ---------- Модальне вікно заявки ---------- */
  var modal = $("#lead-modal");
  if (modal) {
    var mTitle = $("[data-modal-title]", modal);
    var mSub = $("[data-modal-sub]", modal);
    var defaultTitle = mTitle ? mTitle.textContent : "";
    var defaultSub = mSub ? mSub.textContent : "";
    document.addEventListener("click", function (e) {
      var t = e.target.closest("[data-lead]");
      if (!t) return;
      e.preventDefault();
      var wrap = $("[data-form-wrap]", modal);
      wrap.classList.remove("is-sent");
      var form = $("form", modal);
      var course = t.getAttribute("data-course");
      var group = t.getAttribute("data-group");
      var sel = $('select[name="course"]', form);
      if (sel && course) {
        $$("option", sel).forEach(function (o) { o.selected = o.value === course; });
      }
      var branch = t.getAttribute("data-branch");
      var bSel = $('select[name="branch"]', form);
      if (bSel) $$("option", bSel).forEach(function (o) { o.selected = branch ? o.value === branch : o.index === 0; });
      $('input[name="group"]', form).value = group || "";
      if (mTitle) mTitle.textContent = t.getAttribute("data-title") || (group ? "Запис у групу" : defaultTitle);
      if (mSub) mSub.textContent = group ? "Старт: " + group + ". Менеджер підтвердить місце та відповість на запитання." : branch ? "Філія: " + branch + ". Менеджер передзвонить і підбере зручну групу." : defaultSub;
      if (typeof modal.showModal === "function") modal.showModal(); else modal.setAttribute("open", "");
      var nameInput = $('input[name="name"]', form);
      if (nameInput) nameInput.focus();
    });
    $$("[data-modal-close]", modal).forEach(function (b) { b.addEventListener("click", function () { modal.close(); }); });
    modal.addEventListener("click", function (e) { if (e.target === modal) modal.close(); });
  }

  /* ---------- Ледаче завантаження карт ---------- */
  $$("[data-map]").forEach(function (box) {
    var btn = $("button", box);
    if (!btn) return;
    btn.addEventListener("click", function () {
      var q = encodeURIComponent(box.getAttribute("data-map"));
      var f = document.createElement("iframe");
      f.src = "https://www.google.com/maps?q=" + q + "&z=16&output=embed";
      f.title = "Карта: " + box.getAttribute("data-map");
      f.loading = "lazy";
      f.referrerPolicy = "no-referrer-when-downgrade";
      box.innerHTML = "";
      box.appendChild(f);
    });
  });

  /* ---------- Активний пункт внутрішньої навігації ---------- */
  var subLinks = $$(".subnav a[href^='#']");
  if (subLinks.length && "IntersectionObserver" in window) {
    var map = {};
    subLinks.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          subLinks.forEach(function (a) { a.classList.remove("is-active"); });
          var a = map[en.target.id];
          if (a) {
            a.classList.add("is-active");
            var ul = a.closest("ul");
            if (ul) ul.scrollTo({ left: a.offsetLeft - ul.clientWidth / 2 + a.offsetWidth / 2, behavior: reduceMotion ? "auto" : "smooth" });
          }
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
  }

  /* ---------- Рік у футері ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
