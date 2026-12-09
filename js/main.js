/* Поведение страницы: меню на телефоне, пауза бегущей строки, запуск роликов на месте,
   лента роликов, окно просмотра фото, плавающая кнопка, подсветка текущего раздела.
   Без библиотек. Правила: project-docs/04_Руководство_по_оформлению.md. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var INSTAGRAM = "https://instagram.com/lilcreatorr";

  /* ---------- Меню на телефоне ---------- */
  var toggle = document.querySelector(".topbar__toggle");
  var nav = document.getElementById("menu");

  function setMenu(open) {
    if (!toggle || !nav) return;
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        toggle.focus();
      }
    });

    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });

    window.matchMedia("(min-width: 720px)").addEventListener("change", function (e) {
      if (e.matches) setMenu(false);
    });
  }

  /* ---------- Бегущая строка: скорость ~50 px/с. Кнопки паузы нет (решение автора), пауза при наведении мышью ---------- */
  var track = document.getElementById("marquee-track");

  function setMarqueeSpeed() {
    if (!track) return;
    var half = track.scrollWidth / 2;
    if (half > 0) track.style.setProperty("--marquee-duration", Math.round(half / 50) + "s");
  }

  /* Строка без пустоты на широком экране: копий столько, чтобы половина ленты была шире экрана */
  function fillMarquee() {
    if (!track) return;
    var copies = track.querySelectorAll(".marquee__copy");
    var one = copies[0];
    for (var i = 1; i < copies.length; i++) copies[i].remove();
    var need = Math.max(1, Math.ceil(window.innerWidth / Math.max(one.offsetWidth, 1)));
    for (var k = 1; k < need * 2; k++) { var c = one.cloneNode(true); c.setAttribute("aria-hidden", "true"); track.appendChild(c); }
    setMarqueeSpeed();
  }

  if (track) {
    fillMarquee();
    window.addEventListener("load", fillMarquee);
    window.addEventListener("resize", fillMarquee);
    setMarqueeSpeed();
    window.addEventListener("load", setMarqueeSpeed);
    window.addEventListener("resize", setMarqueeSpeed);
  }

  /* ---------- Ролики: запуск на месте (первый экран и лента) ---------- */
  // Играет только один ролик: при запуске нового остальные ставятся на паузу
  document.addEventListener("play", function (e) {
    var all = document.querySelectorAll("video");
    for (var i = 0; i < all.length; i++) {
      if (all[i] !== e.target) all[i].pause();
    }
  }, true);

  /* ---------- Ролики: просмотр «в телефоне» (почти на весь экран) ---------- */
  var phoneDlg = null, phoneVideo = null, phoneMsg = null, phoneTitle = null, phoneOpener = null;

  function buildPhone() {
    phoneDlg = document.createElement("dialog");
    phoneDlg.className = "phone-view";
    phoneDlg.setAttribute("aria-label", "Просмотр ролика");
    phoneDlg.innerHTML =
      '<button class="lightbox__btn phone-view__close" type="button">Закрыть</button>' +
      '<div class="phone">' +
        '<span class="phone__key phone__key--action" aria-hidden="true"></span>' +
        '<span class="phone__key phone__key--vol1" aria-hidden="true"></span>' +
        '<span class="phone__key phone__key--vol2" aria-hidden="true"></span>' +
        '<span class="phone__key phone__key--power" aria-hidden="true"></span>' +
        '<div class="phone__screen">' +
          '<video class="phone__video" controls playsinline preload="auto"></video>' +
          '<span class="phone__island" aria-hidden="true"></span>' +
          '<p class="phone__msg" hidden></p>' +
        '</div>' +
      '</div>' +
      '<p class="phone-view__title"></p>';
    document.body.appendChild(phoneDlg);
    phoneVideo = phoneDlg.querySelector(".phone__video");
    phoneMsg = phoneDlg.querySelector(".phone__msg");
    phoneTitle = phoneDlg.querySelector(".phone-view__title");

    phoneDlg.querySelector(".phone-view__close").addEventListener("click", function () { phoneDlg.close(); });
    // Нажатие на тёмный фон вокруг телефона закрывает окно
    phoneDlg.addEventListener("click", function (e) { if (e.target === phoneDlg) phoneDlg.close(); });
    phoneDlg.addEventListener("close", function () {
      phoneVideo.pause();
      phoneVideo.removeAttribute("src");
      phoneVideo.load();
      if (phoneOpener) phoneOpener.focus();
    });
  }

  function openPhone(btn, root) {
    if (!phoneDlg) buildPhone();
    // Ориентация телефона: по пропорциям обложки, затем уточняем по самому видео
    var img = btn.querySelector("img");
    var r = (btn.style.aspectRatio || (img ? img.getAttribute("width") + " / " + img.getAttribute("height") : "9 / 16")).split("/");
    phoneDlg.classList.toggle("is-landscape", parseFloat(r[0]) > parseFloat(r[1]));
    phoneVideo.onloadedmetadata = function () {
      if (phoneVideo.videoWidth) phoneDlg.classList.toggle("is-landscape", phoneVideo.videoWidth > phoneVideo.videoHeight);
    };
    phoneOpener = btn;

    var title = root.querySelector(".work-title");
    var t = title ? title.textContent : (btn.getAttribute("aria-label") || "").replace("Смотреть ролик:", "").trim();
    phoneTitle.textContent = t.charAt(0).toUpperCase() + t.slice(1);
    phoneVideo.setAttribute("aria-label", (btn.getAttribute("aria-label") || "").replace("Смотреть ролик:", "Ролик:"));

    phoneMsg.hidden = true;
    phoneMsg.textContent = "";
    phoneVideo.hidden = false;
    phoneVideo.onerror = function () {
      phoneVideo.hidden = true;
      phoneMsg.textContent = "Ролик не загрузился. Попробуйте ещё раз чуть позже.";
      // Ролики для клиентов в Instagram не выложены: ссылку не показываем
      if (root.getAttribute("data-kind") !== "client") {
        var a = document.createElement("a");
        a.href = INSTAGRAM; a.target = "_blank"; a.rel = "noopener";
        a.textContent = "Смотреть в Instagram";
        phoneMsg.appendChild(document.createTextNode(" "));
        phoneMsg.appendChild(a);
      }
      phoneMsg.hidden = false;
    };
    phoneVideo.poster = btn.getAttribute("data-poster") || "";
    phoneVideo.src = btn.getAttribute("data-video");
    phoneVideo.muted = false;   // человек сам нажал ▶: звук сразу включён

    if (typeof phoneDlg.showModal === "function") phoneDlg.showModal();
    else phoneDlg.setAttribute("open", "");

    var p = phoneVideo.play();
    if (p && typeof p.catch === "function") {
      p.catch(function () {
        // Браузер не разрешил звук: запускаем без звука, звук включается кнопкой плеера
        phoneVideo.muted = true;
        var p2 = phoneVideo.play();
        if (p2 && typeof p2.catch === "function") p2.catch(function () {});
      });
    }
    phoneVideo.focus();
  }

  var workRoots = document.querySelectorAll("[data-work]");
  [].forEach.call(workRoots, function (root) {
    var btn = root.querySelector("button.work");
    if (!btn || !btn.getAttribute("data-video")) return;
    btn.addEventListener("click", function () { openPhone(btn, root); });
  });

  /* ---------- Лента роликов: стрелки и счётчик ---------- */
  var ribbon = document.querySelector("[data-ribbon]");
  if (ribbon) {
    var rTrack = ribbon.querySelector(".ribbon__track");
    var prev = ribbon.querySelector('.ribbon__btn[data-dir="-1"]');
    var next = ribbon.querySelector('.ribbon__btn[data-dir="1"]');
    var current = ribbon.querySelector("[data-ribbon-current]");
    var ticking = false;

    var stepWidth = function () {
      var card = rTrack.querySelector(".card-work:not([hidden])");
      if (!card) return 300;
      var gap = parseFloat(getComputedStyle(rTrack).columnGap) || 0;
      return card.getBoundingClientRect().width + gap;
    };

    var update = function () {
      ticking = false;
      var s = stepWidth();
      var index = Math.round(rTrack.scrollLeft / s) + 1;
      var count = rTrack.querySelectorAll(".card-work:not([hidden])").length;
      if (current) current.textContent = String(Math.min(index, count));
      if (prev) prev.disabled = rTrack.scrollLeft <= 1;
      if (next) next.disabled = rTrack.scrollLeft + rTrack.clientWidth >= rTrack.scrollWidth - 1;
    };

    var scrollByCards = function (dir) {
      rTrack.scrollBy({ left: dir * stepWidth(), behavior: reduceMotion.matches ? "auto" : "smooth" });
    };

    if (prev) prev.addEventListener("click", function () { scrollByCards(-1); });
    if (next) next.addEventListener("click", function () { scrollByCards(1); });

    rTrack.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });

    // Стрелки клавиатуры листают ленту, когда фокус внутри неё
    rTrack.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { scrollByCards(1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { scrollByCards(-1); e.preventDefault(); }
    });

    window.addEventListener("resize", update);
    update();
  }

  /* ---------- Окно просмотра фото ---------- */
  var dlg = document.getElementById("lightbox");
  if (dlg && typeof dlg.showModal === "function") {
    var lbImg = dlg.querySelector(".lightbox__img");
    var lbCount = dlg.querySelector(".lightbox__count");
    var closeBtn = dlg.querySelector(".lightbox__close");
    var list = [];
    var idx = 0;
    var opener = null;
    var touchX = null;

    var showPhoto = function () {
      var b = list[idx];
      lbImg.src = b.getAttribute("data-full");
      lbImg.alt = b.getAttribute("data-alt") || "";
      lbCount.textContent = (idx + 1) + " / " + list.length;
    };

    var go = function (dir) {
      if (!list.length) return;
      idx = (idx + dir + list.length) % list.length;
      showPhoto();
    };

    document.addEventListener("click", function (e) {
      var b = e.target.closest(".photo");
      if (!b) return;
      var series = b.getAttribute("data-series");
      list = Array.prototype.slice.call(document.querySelectorAll('.photo[data-series="' + series + '"]'));
      idx = list.indexOf(b);
      opener = b;
      showPhoto();
      dlg.showModal();
    });

    var navBtns = dlg.querySelectorAll(".lightbox__nav");
    for (var n = 0; n < navBtns.length; n++) {
      navBtns[n].addEventListener("click", function (e) {
        go(parseInt(e.currentTarget.getAttribute("data-dir"), 10));
      });
    }

    closeBtn.addEventListener("click", function () { dlg.close(); });

    // Нажатие вне кадра и кнопок закрывает окно
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg) dlg.close();
    });

    dlg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    });

    // Свайп на телефоне
    dlg.addEventListener("touchstart", function (e) {
      touchX = e.changedTouches[0].clientX;
    }, { passive: true });
    dlg.addEventListener("touchend", function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    }, { passive: true });

    // Esc закрывает окно сам (встроенное поведение); фокус возвращается на тот же кадр
    dlg.addEventListener("close", function () {
      lbImg.removeAttribute("src");
      if (opener) opener.focus();
    });
  }


  /* ---------- Серии фото: «Показать все N кадров» ---------- */
  var moreBtns = document.querySelectorAll("[data-more]");
  for (var m = 0; m < moreBtns.length; m++) {
    moreBtns[m].addEventListener("click", function (e) {
      var b = e.currentTarget;
      var ladder = document.getElementById(b.getAttribute("aria-controls"));
      if (!ladder) return;
      var open = b.getAttribute("aria-expanded") !== "true";
      var extras = ladder.querySelectorAll("[data-extra]");
      for (var k = 0; k < extras.length; k++) extras[k].hidden = !open;
      b.setAttribute("aria-expanded", String(open));
      b.querySelector("span").textContent = b.getAttribute(open ? "data-label-close" : "data-label-open");
      // при сворачивании возвращаем к началу серии, чтобы не потерять место на странице
      if (!open) {
        var head = ladder.parentNode.querySelector(".series__title");
        if (head) head.scrollIntoView({ block: "start", behavior: reduceMotion.matches ? "auto" : "smooth" });
      }
    });
  }

  /* ---------- Плавающая «Написать» и подсветка текущего раздела ---------- */
  var fab = document.getElementById("fab");
  var hero = document.querySelector(".hero");

  /* Плавающая кнопка прячется на первом экране, в ценах и в контактах: там свои кнопки «Заказать», и она закрывала бы цену */
  if (fab && hero && "IntersectionObserver" in window) {
    var hiders = [hero, document.getElementById("prices"), document.getElementById("contacts")].filter(Boolean);
    var onScreen = new Set();
    var fabObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) onScreen.add(e.target); else onScreen.delete(e.target); });
      fab.classList.toggle("is-visible", onScreen.size === 0);
    }, { rootMargin: "-64px 0px 0px 0px", threshold: 0 });
    hiders.forEach(function (el) { fabObs.observe(el); });
  }

  var sectionToLink = {
    works: "#works", photos: "#works",
    prices: "#prices", conditions: "#prices",
    process: "#process", about: "#about"
  };
  var navLinks = document.querySelectorAll(".topbar__nav a");

  if (navLinks.length && "IntersectionObserver" in window) {
    var visible = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      var hash = null;
      // Берём самый нижний видимый раздел из списка (порядок в странице)
      Object.keys(sectionToLink).forEach(function (id) {
        if (visible[id]) hash = sectionToLink[id];
      });
      for (var i = 0; i < navLinks.length; i++) {
        if (navLinks[i].getAttribute("href") === hash) navLinks[i].setAttribute("aria-current", "true");
        else navLinks[i].removeAttribute("aria-current");
      }
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });

    Object.keys(sectionToLink).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) spy.observe(el);
    });
  }
})();

/* ---------- Билеты с ценами: наклон за курсором и блик ---------- */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(hover: hover)").matches) return;
  document.querySelectorAll(".tk").forEach(function (t) {
    t.addEventListener("pointermove", function (e) {
      var r = t.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      t.style.setProperty("--ry", ((px - .5) * 14).toFixed(2) + "deg");
      t.style.setProperty("--rx", ((.5 - py) * 10).toFixed(2) + "deg");
      t.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
      t.style.setProperty("--my", (py * 100).toFixed(1) + "%");
    });
    t.addEventListener("pointerleave", function () { t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); });
  });
})();

/* ---------- Вкладки, папки с ценами (правки 04.12.2026) ---------- */
(function () {
  "use strict";

  function selectTab(list, btn) {
    [].forEach.call(list.querySelectorAll('[role="tab"]'), function (b) {
      var on = b === btn;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
    });
  }
  // Стрелки влево/вправо переключают вкладки
  function arrowKeys(list) {
    list.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var tabs = [].slice.call(list.querySelectorAll('[role="tab"]'));
      var i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      var next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      next.focus(); next.click(); e.preventDefault();
    });
  }

  /* Ролики: «Для клиентов» / «Личные истории» */
  var ribbon = document.querySelector("[data-ribbon]");
  var filterTabs = ribbon && ribbon.querySelector(".tabs");
  if (filterTabs) {
    var track = ribbon.querySelector(".ribbon__track");
    var current = ribbon.querySelector("[data-ribbon-current]");
    arrowKeys(filterTabs);
    [].forEach.call(filterTabs.querySelectorAll("[data-filter]"), function (btn) {
      btn.addEventListener("click", function () {
        selectTab(filterTabs, btn);
        var kind = btn.getAttribute("data-filter"), shown = 0;
        [].forEach.call(track.querySelectorAll(".card-work"), function (li) {
          var on = li.getAttribute("data-kind") === kind;
          li.hidden = !on;
          if (on) shown++;
          if (!on) { var v = li.querySelector("video"); if (v) v.pause(); }
        });
        track.scrollLeft = 0;
        if (current) { current.textContent = "1"; current.parentNode.lastChild.textContent = " / " + shown; }
        track.dispatchEvent(new Event("scroll"));
      });
    });
  }

  /* Фотосессии: одна серия на экране */
  var photoTabs = document.querySelector(".tabs--photos");
  if (photoTabs) {
    arrowKeys(photoTabs);
    [].forEach.call(photoTabs.querySelectorAll("[data-series-tab]"), function (btn) {
      btn.addEventListener("click", function () {
        selectTab(photoTabs, btn);
        var id = btn.getAttribute("aria-controls");
        [].forEach.call(document.querySelectorAll("#photos .series"), function (s) { s.hidden = s.id !== id; });
      });
    });
  }

  /* Цены: ссылка на папку (#prices-dev и др.) открывает её; открыта одна папка за раз */
  var folders = document.querySelectorAll("details.folder");
  function openFolder(hash) {
    var f = hash && document.querySelector("details.folder" + hash);
    if (!f) return;
    f.open = true;
    setTimeout(function () { f.scrollIntoView({ block: "start" }); }, 0);
  }
  [].forEach.call(folders, function (f) {
    f.addEventListener("toggle", function () {
      if (!f.open) return;
      [].forEach.call(folders, function (o) { if (o !== f) o.open = false; });
    });
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#prices-"]');
    if (a) openFolder(a.getAttribute("href"));
  });
  window.addEventListener("hashchange", function () { openFolder(location.hash); });
  if (/^#prices-/.test(location.hash)) openFolder(location.hash);
})();

/* ---------- Живые детали: голова за мышкой и следы лапок (04.12.2026) ---------- */
(function () {
  "use strict";
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!canHover || calm) return;

  /* Голова: включается, только когда оба слоя загрузились, иначе остаётся обычное фото */
  var head = document.querySelector(".hero__head");
  var photo = document.querySelector(".hero__portrait");
  if (head && photo) {
    var panel = head.parentNode;
    var base = new Image();
    var ready = 0;
    var go = function () {
      if (++ready < 2) return;
      photo.src = base.src;
      panel.classList.add("is-live");
      var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
      var tick = function () {
        cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
        head.style.transform = "perspective(700px) rotateY(" + (cx * 9).toFixed(2) + "deg) rotateX(" + (-cy * 6).toFixed(2) + "deg) rotate(" + (cx * 2.5).toFixed(2) + "deg)";
        raf = (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001) ? requestAnimationFrame(tick) : 0;
      };
      document.addEventListener("pointermove", function (e) {
        var r = head.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        var hx = r.left + r.width * 0.45, hy = r.top + r.height * 0.45;
        tx = Math.max(-1, Math.min(1, (e.clientX - hx) / (innerWidth * 0.5)));
        ty = Math.max(-1, Math.min(1, (e.clientY - hy) / (innerHeight * 0.6)));
        if (!raf) raf = requestAnimationFrame(tick);
      }, { passive: true });
    };
    base.onload = go;
    if (head.complete && head.naturalWidth) go(); else head.addEventListener("load", go);
    base.src = head.getAttribute("data-base");
  }

  /* Следы лапок: каждые ~70 px пути левая и правая лапка по очереди, по направлению движения */
  var box = document.createElement("div");
  box.className = "paws"; box.setAttribute("aria-hidden", "true");
  document.body.appendChild(box);
  var PAW = '<svg viewBox="0 0 24 24" width="18" height="18"><g fill="currentColor"><ellipse cx="12" cy="15.5" rx="5" ry="4.2"/><ellipse cx="6" cy="9.5" rx="2" ry="2.6"/><ellipse cx="10" cy="6.5" rx="2" ry="2.7"/><ellipse cx="14" cy="6.5" rx="2" ry="2.7"/><ellipse cx="18" cy="9.5" rx="2" ry="2.6"/></g></svg>';
  var lx = null, ly = null, side = 1, heroEl = document.querySelector(".hero");
  document.addEventListener("pointermove", function (e) {
    if (lx === null) { lx = e.clientX; ly = e.clientY; return; }
    var dx = e.clientX - lx, dy = e.clientY - ly;
    if (dx * dx + dy * dy < 70 * 70) return;
    var ang = Math.atan2(dy, dx) * 180 / Math.PI + 90;
    var nx = -dy, ny = dx, len = Math.sqrt(nx * nx + ny * ny) || 1;
    side = -side;
    var p = document.createElement("span");
    p.className = "paw";
    var hr = heroEl && heroEl.getBoundingClientRect();
    if (hr && e.clientY > hr.top && e.clientY < hr.bottom) p.classList.add("on-dark");
    p.style.left = (e.clientX + nx / len * 9 * side) + "px";
    p.style.top = (e.clientY + ny / len * 9 * side) + "px";
    p.style.setProperty("--t", "rotate(" + ang.toFixed(0) + "deg)");
    p.innerHTML = PAW;
    box.appendChild(p);
    setTimeout(function () { p.remove(); }, 1300);
    if (box.childNodes.length > 24) box.firstChild.remove();
    lx = e.clientX; ly = e.clientY;
  }, { passive: true });
})();

/* ---------- Мини-подбор «Не знаете, что выбрать?» (решение автора 07.12.2026) ----------
   Цены и сроки взяты из билетов раздела «Цены» (project-docs/01_Основа_проекта.md). */
(function () {
  "use strict";
  var box = document.querySelector("[data-quiz]");
  if (!box) return;

  var TG = "https://t.me/anastasioses";
  var NOT_SURE = "Пока не знаю";
  var SERVICES = [
    { id: "mult", label: "Мультролик", q: "Какой длины ролик?", what: "мультролик", options: [
      { label: "30 секунд", name: "мультролик 30 секунд", price: "7 000 ₽", time: "1–2 дня" },
      { label: "До 1 минуты", name: "мультролик до 1 минуты", price: "от 8 000 ₽", time: "1–2 дня" },
      { label: "До 2 минут", name: "мультролик до 2 минут", price: "от 10 000 ₽", time: "1–3 дня" },
      { label: "До 3 минут", name: "мультролик до 3 минут", price: "от 13 000 ₽", time: "1–3 дня" },
      { label: NOT_SURE, name: "мультролик", price: "от 7 000 ₽", time: "1–3 дня" }
    ] },
    { id: "photo", label: "Фотосессия", q: "Сколько нужно фото?", what: "фотосессию", options: [
      { label: "5 фото", name: "фотосессия, 5 фото", price: "3 500 ₽", time: "1–3 дня" },
      { label: "10 фото", name: "фотосессия, 10 фото", price: "6 000 ₽", time: "1–3 дня" },
      { label: "15 фото", name: "фотосессия, 15 фото", price: "8 000 ₽", time: "1–4 дня" },
      { label: "20 фото", name: "фотосессия, 20 фото", price: "10 000 ₽", time: "1–4 дня" },
      { label: NOT_SURE, name: "фотосессия", price: "от 3 500 ₽", time: "1–4 дня" }
    ] },
    { id: "site", label: "Сайт", q: "Какой сайт нужен?", what: "", options: [
      { label: "Простой лендинг", name: "простой лендинг", price: "от 30 000 ₽", time: "до 7 дней" },
      { label: "Сайт-визитка", name: "сайт-визитка", price: "от 40 000 ₽", time: "до 7 дней" },
      { label: "Многостраничный сайт", name: "многостраничный сайт", price: "от 60 000 ₽", time: "до 7 дней" },
      { label: "Корпоративный сайт", name: "корпоративный сайт", price: "от 100 000 ₽", time: "до 7 дней" },
      { label: "Интернет-магазин", name: "интернет-магазин", price: "от 120 000 ₽", time: "до 7 дней" },
      { label: NOT_SURE, name: "сайт", price: "от 30 000 ₽", time: "до 7 дней" }
    ] },
    { id: "bot", label: "Бот или AI", q: "Что именно нужно?", what: "", options: [
      { label: "Telegram-бот", name: "Telegram-бот", price: "от 10 000 ₽", time: "до 7 дней" },
      { label: "AI-агент", name: "AI-агент", price: "от 10 000 ₽", time: "до 7 дней" },
      { label: "AI-консультант", name: "AI-консультант", price: "от 10 000 ₽", time: "до 7 дней" },
      { label: "Telegram-приложение", name: "Telegram-приложение", price: "от 15 000 ₽", time: "до 7 дней" },
      { label: NOT_SURE, name: "бот или AI-помощник", price: "от 10 000 ₽", time: "до 7 дней" }
    ] },
    { id: "design", label: "Дизайн для соцсетей", q: "Что нужно сделать?", what: "", options: [
      { label: "Сторис", name: "дизайн сторис" },
      { label: "Карусели", name: "дизайн каруселей" },
      { label: "Логотип", name: "логотип" },
      { label: "Баннеры", name: "баннеры" },
      { label: "Обложки", name: "обложки" },
      { label: NOT_SURE, name: "дизайн для соцсетей" }
    ] }
  ];
  var WHEN = [
    { label: "Как можно скорее", text: "как можно скорее", urgent: true },
    { label: "В течение недели", text: "в течение недели" },
    { label: "Срок не важен", text: "срок не важен" }
  ];

  var state = {};

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function step(num, question, items, onPick, back) {
    box.innerHTML = "";
    var head = el("div", "quiz__head");
    head.appendChild(el("span", "quiz__step", "Вопрос " + num + " из 3"));
    var dots = el("span", "quiz__dots");
    for (var i = 1; i <= 3; i++) dots.appendChild(el("i", i <= num ? "is-on" : ""));
    head.appendChild(dots);
    box.appendChild(head);
    var q = el("p", "quiz__q", question);
    q.id = "quiz-q" + num;
    box.appendChild(q);
    var list = el("div", "quiz__options");
    list.setAttribute("role", "group");
    list.setAttribute("aria-labelledby", q.id);
    items.forEach(function (it) {
      var b = el("button", "quiz__opt", it.label);
      b.type = "button";
      b.addEventListener("click", function () { onPick(it); });
      list.appendChild(b);
    });
    box.appendChild(list);
    if (back) {
      var bk = el("button", "quiz__link", "← Назад");
      bk.type = "button";
      bk.addEventListener("click", back);
      box.appendChild(bk);
    }
    var first = list.querySelector("button");
    if (first && state.started) first.focus({ preventScroll: true });
  }

  function start() {
    state = { started: state.started };
    step(1, "Что вам нужно?", SERVICES, function (s) { state.started = true; state.service = s; second(); });
  }
  function second() {
    var s = state.service;
    step(2, s.q, s.options, function (o) { state.option = o; third(); }, start);
  }
  function third() {
    step(3, "Когда нужно?", WHEN, function (w) { state.when = w; result(); }, second);
  }

  function result() {
    var o = state.option, w = state.when;
    box.innerHTML = "";
    box.appendChild(el("p", "quiz__step", "Вам подойдёт"));
    var name = o.name.charAt(0).toUpperCase() + o.name.slice(1);
    box.appendChild(el("p", "quiz__answer", name));
    var facts = el("dl", "quiz__facts");
    function fact(k, v) { var d = el("div"); d.appendChild(el("dt", "", k)); d.appendChild(el("dd", "", v)); facts.appendChild(d); }
    fact("Цена", o.price || "по запросу");
    if (o.time) fact("Обычно готово за", o.time);
    box.appendChild(facts);
    var note = "Точную цену назову, когда узнаю вашу задачу.";
    if (w.urgent) note += " Если нужно срочно, напишите: обсудим, как успеть.";
    box.appendChild(el("p", "quiz__note", note));

    var msg = "Здравствуйте! Хочу заказать: " + o.name + ". Желаемый срок: " + w.text + ". Для чего: ___.";
    var actions = el("div", "quiz__actions");
    var a = el("a", "btn btn--primary quiz__cta");
    a.href = TG + "?text=" + encodeURIComponent(msg);
    a.target = "_blank";
    a.rel = "noopener";
    a.appendChild(el("span", "", "Написать в Telegram"));
    var sr = el("span", "sr-only", " (откроется в новой вкладке)");
    a.firstChild.appendChild(sr);
    a.insertAdjacentHTML("beforeend", '<svg class="btn__arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 7l10 10M17 8v9H8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    actions.appendChild(a);
    var again = el("button", "quiz__link", "Пройти заново");
    again.type = "button";
    again.addEventListener("click", start);
    actions.appendChild(again);
    box.appendChild(actions);
    box.appendChild(el("p", "quiz__hint", "Откроется чат с готовым сообщением, его можно поправить перед отправкой."));
    a.focus({ preventScroll: true });
  }

  start();
})();
