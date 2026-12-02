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

  if (track) {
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

  function setupWork(root) {
    var btn = root.querySelector("button.work");
    var status = root.querySelector(".work-status");
    var caption = root.querySelector(".work-caption");
    if (!btn || !status || !caption) return;

    var videoSrc = btn.getAttribute("data-video");
    var posterSrc = btn.getAttribute("data-poster");
    var label = (btn.getAttribute("aria-label") || "").replace("Смотреть ролик:", "Ролик:");
    var igLink = null;

    function setStatus(text, isError) {
      status.textContent = text;
      status.classList.toggle("bracket--error", Boolean(isError));
    }

    function bind() {
      btn.addEventListener("click", start, { once: true });
    }

    function showError(holder) {
      setStatus("ролик не загрузился", true);
      if (!igLink) {
        igLink = document.createElement("a");
        igLink.href = INSTAGRAM;
        igLink.target = "_blank";
        igLink.rel = "noopener";
        igLink.textContent = "Смотреть в Instagram";
        caption.appendChild(document.createTextNode(" "));
        caption.appendChild(igLink);
      }
      // Возвращаем кадр с ▶: повторное нажатие повторяет попытку
      if (holder.parentNode) holder.parentNode.replaceChild(btn, holder);
      bind();
      btn.focus();
    }

    function start() {
      setStatus("загружается", false);

      var holder = document.createElement("div");
      holder.className = btn.className + " work--playing";
      if (btn.style.aspectRatio) holder.style.aspectRatio = btn.style.aspectRatio;   // пропорции берём у обложки

      var video = document.createElement("video");
      video.src = videoSrc;
      video.poster = posterSrc;
      video.muted = false;           // человек сам нажал ▶: звук сразу включён
      video.controls = true;
      video.playsInline = true;
      video.preload = "auto";
      video.setAttribute("aria-label", label);
      holder.appendChild(video);

      btn.parentNode.replaceChild(holder, btn);

      video.addEventListener("playing", function () { setStatus("видео", false); });
      video.addEventListener("error", function () { showError(holder); });

      var p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {
          // Браузер не разрешил запуск со звуком: пробуем без звука, звук включается кнопкой плеера
          video.muted = true;
          var p2 = video.play();
          if (p2 && typeof p2.catch === "function") {
            p2.catch(function () { setStatus("видео", false); });
          }
        });
      }
      video.focus();
    }

    bind();
  }

  var workRoots = document.querySelectorAll("[data-work]");
  for (var w = 0; w < workRoots.length; w++) setupWork(workRoots[w]);

  /* ---------- Лента роликов: стрелки и счётчик ---------- */
  var ribbon = document.querySelector("[data-ribbon]");
  if (ribbon) {
    var rTrack = ribbon.querySelector(".ribbon__track");
    var prev = ribbon.querySelector('.ribbon__btn[data-dir="-1"]');
    var next = ribbon.querySelector('.ribbon__btn[data-dir="1"]');
    var current = ribbon.querySelector("[data-ribbon-current]");
    var ticking = false;

    var stepWidth = function () {
      var card = rTrack.querySelector(".card-work");
      if (!card) return 300;
      var gap = parseFloat(getComputedStyle(rTrack).columnGap) || 0;
      return card.getBoundingClientRect().width + gap;
    };

    var update = function () {
      ticking = false;
      var s = stepWidth();
      var index = Math.round(rTrack.scrollLeft / s) + 1;
      var count = rTrack.querySelectorAll(".card-work").length;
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

  if (fab && hero && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      fab.classList.toggle("is-visible", !entries[0].isIntersecting);
    }, { rootMargin: "-64px 0px 0px 0px", threshold: 0 }).observe(hero);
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
