/* Общая навигация для всех страниц сайта (мобильное меню). */
(function () {
  "use strict";
  var navToggle = document.getElementById("navToggle");
  var mainNav = document.getElementById("mainNav");
  if (!navToggle || !mainNav) return;
  navToggle.addEventListener("click", function () {
    var open = mainNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  mainNav.addEventListener("click", function () {
    mainNav.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  });
})();
