/* Универсальный мастер экранов для страниц index/database:
 * один блок = один экран, кнопки Назад/Далее, точки, свайп, стрелки,
 * запоминание позиции, переход по якорю #id-экрана. */
(function () {
  "use strict";

  function initWizard(root) {
    var viewport = root.querySelector("[data-wizard-viewport]");
    if (!viewport) return;
    var screens = Array.prototype.slice.call(viewport.querySelectorAll(".step-screen"));
    if (!screens.length) return;
    var prevBtn = root.querySelector("[data-wizard-prev]");
    var nextBtn = root.querySelector("[data-wizard-next]");
    var counter = root.querySelector("[data-wizard-counter]");
    var progress = root.querySelector("[data-wizard-progress]");
    var dotsBox = root.querySelector("[data-wizard-dots]");
    var key = root.getAttribute("data-wizard") || location.pathname;
    var storageKey = "wizard-" + key;
    var index = 0;

    var dots = [];
    if (dotsBox) {
      screens.forEach(function (_, i) {
        var d = document.createElement("button");
        d.type = "button"; d.className = "wizard-dot"; d.setAttribute("aria-label", "Экран " + (i + 1));
        d.addEventListener("click", function () { show(i, true); });
        dotsBox.appendChild(d); dots.push(d);
      });
    }

    function screenIndexByHash() {
      var h = (location.hash || "").slice(1);
      if (!h) return -1;
      for (var i = 0; i < screens.length; i++) if (screens[i].id === h) return i;
      return -1;
    }
    function persist() {
      try { localStorage.setItem(storageKey, String(index)); } catch (e) {}
    }
    function show(i, save) {
      index = Math.max(0, Math.min(screens.length - 1, i));
      screens.forEach(function (s, k) { s.classList.toggle("active", k === index); s.scrollTop = 0; });
      dots.forEach(function (d, k) { d.classList.toggle("active", k === index); });
      if (counter) counter.textContent = (index + 1) + " / " + screens.length;
      if (progress) progress.style.width = Math.round((index + 1) / screens.length * 100) + "%";
      if (prevBtn) prevBtn.disabled = index === 0;
      if (nextBtn) {
        nextBtn.disabled = index === screens.length - 1;
        nextBtn.textContent = index === screens.length - 1 ? "Последний экран" : "Далее →";
      }
      if (save) persist();
    }
    function goTo(id) {
      for (var i = 0; i < screens.length; i++) {
        if (screens[i].id === id) { show(i, true); return true; }
      }
      return false;
    }

    if (prevBtn) prevBtn.addEventListener("click", function () { show(index - 1, true); });
    if (nextBtn) nextBtn.addEventListener("click", function () { show(index + 1, true); });

    root.querySelectorAll("[data-goto-screen]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        var id = el.getAttribute("data-goto-screen");
        if (goTo(id)) {
          e.preventDefault();
          if (history.replaceState) history.replaceState(null, "", "#" + id);
          mainNavClose();
        }
      });
    });
    function mainNavClose() {
      var nav = document.getElementById("mainNav");
      var tg = document.getElementById("navToggle");
      if (nav) nav.classList.remove("open");
      if (tg) tg.setAttribute("aria-expanded", "false");
    }

    window.addEventListener("hashchange", function () {
      var hi = screenIndexByHash();
      if (hi >= 0) show(hi, false);
    });

    document.addEventListener("keydown", function (e) {
      var t = e.target;
      var tag = t && t.tagName ? t.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (document.querySelector(".wizard.active") !== root && document.activeElement) {
        // разрешаем стрелки только когда мастер в DOM и виден
      }
      if (e.key === "ArrowRight") show(index + 1, true);
      else if (e.key === "ArrowLeft") show(index - 1, true);
    });

    var startX = null, startY = null;
    viewport.addEventListener("touchstart", function (e) {
      var t = e.changedTouches[0]; startX = t.clientX; startY = t.clientY;
    }, { passive: true });
    viewport.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var t = e.changedTouches[0];
      var dx = t.clientX - startX, dy = t.clientY - startY;
      startX = startY = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      var target = e.target;
      if (target.closest && target.closest("input,select,textarea")) return;
      if (dx < 0) show(index + 1, true); else show(index - 1, true);
    }, { passive: true });

    var initial = screenIndexByHash();
    if (initial < 0) {
      try {
        var saved = parseInt(localStorage.getItem(storageKey) || "0", 10);
        if (!isNaN(saved)) initial = saved;
      } catch (e) {}
    }
    show(initial >= 0 ? initial : 0, false);
    root._wizardShow = show;
    root._wizardGoTo = goTo;
  }

  document.querySelectorAll("[data-wizard]").forEach(initWizard);
})();
