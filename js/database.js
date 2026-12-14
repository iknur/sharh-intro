/* Малая база главных хадисов (страница database.html):
   соединяет записи из data.js с расширенными полями из main-hadiths-data.js. */
(function () {
  "use strict";
  var hadithsById = {};
  window.HADITH_APP_DATA.hadiths.forEach(function (h) { hadithsById[h.id] = h; });
  var extra = window.MAIN_HADITH_EXTRA;

  document.getElementById("dbVideoNote").textContent = extra.videoNote;

  var grid = document.getElementById("databaseGrid");
  var searchEl = document.getElementById("dbSearch");
  var roleEl = document.getElementById("dbRoleFilter");
  var countEl = document.getElementById("dbCount");
  var emptyEl = document.getElementById("dbEmpty");

  function badgeClass(h) { return h.gradeClass === "hasan" ? "badge-hasan" : "badge-sahih"; }
  function badgeLabel(h) { return h.gradeClass === "hasan" ? "Хасан / принят учёными" : "Сахих"; }

  function recordText(rec, h) {
    return (h.title + " " + h.translation + " " + h.narrator + " " + h.sourceShort + " " +
      rec.role + " " + rec.context + " " + rec.related.join(" ") + " " +
      rec.arabicWord + " " + rec.isnadNote + " " + rec.caution).toLowerCase();
  }
  function roleMatches(role, filter) {
    return filter === "all" || role.indexOf(filter) !== -1 || role.toLowerCase().indexOf(filter.toLowerCase()) !== -1;
  }

  function cardHTML(rec) {
    var h = hadithsById[rec.id];
    if (!h) return "";
    var related = rec.related.map(function (r) { return "<li>" + r + "</li>"; }).join("");
    return "" +
      '<article class="db-card" id="db-' + h.id + '">' +
        '<div class="theme-tags"><span class="tag source">' + rec.role + "</span>" +
          '<span class="badge ' + badgeClass(h) + '">' + badgeLabel(h) + "</span></div>" +
        "<h3>" + h.title + "</h3>" +
        '<p class="narrator">Передатчик: ' + h.narrator + "</p>" +
        '<div class="card-arabic"><p class="arabic" dir="rtl" lang="ar">' + h.arabic + "</p></div>" +
        '<p class="card-translation">«' + h.translation + "»</p>" +
        '<p class="narrator"><span class="tag source">Источник: ' + h.sourceShort + "</span></p>" +
        '<div class="db-fields">' +
          "<h4>Контекст</h4><p>" + rec.context + "</p>" +
          "<h4>Связанные тексты (не изолированно)</h4><ul>" + related + "</ul>" +
          '<div class="caution-box"><h4>⚠️ Осторожно с выводом</h4><p>' + rec.caution + "</p></div>" +
          '<details class="spoiler"><summary>Подробнее: арабский нюанс, иснад, степень и полная ссылка</summary>' +
          "<h4>Арабский нюанс</h4><p>" + rec.arabicWord + "</p>" +
          "<h4>Иснад — кратко</h4><p>" + rec.isnadNote + "</p>" +
          "<h4>Степень и полная ссылка</h4><p>" + h.grade + "</p><p>" + h.sourceFull + "</p>" +
          "</details>" +
        "</div>" +
        '<p><a href="index.html#hadith-' + h.id + '">Полная карточка с толкованием на главной →</a></p>' +
      "</article>";
  }

  var filtered = [];
  var dbIndex = 0;
  function render(reset) {
    var q = searchEl.value.trim().toLowerCase();
    var filter = roleEl.value;
    filtered = extra.records.filter(function (rec) {
      var h = hadithsById[rec.id];
      if (!h) return false;
      if (!roleMatches(rec.role, filter)) return false;
      if (q && recordText(rec, h).indexOf(q) === -1) return false;
      return true;
    });
    if (reset) dbIndex = 0;
    if (dbIndex > filtered.length - 1) dbIndex = Math.max(0, filtered.length - 1);
    grid.innerHTML = filtered.length ? cardHTML(filtered[dbIndex]) : "";
    countEl.textContent = filtered.length ? "Запись " + (dbIndex + 1) + " из " + filtered.length : "Ничего не нашлось";
    emptyEl.hidden = filtered.length !== 0;
    var counter = document.getElementById("dbCounter");
    if (counter) counter.textContent = filtered.length ? (dbIndex + 1) + " / " + filtered.length : "0 / 0";
    var p = document.getElementById("dbPrev"), n = document.getElementById("dbNext");
    if (p) p.disabled = dbIndex <= 0;
    if (n) n.disabled = dbIndex >= filtered.length - 1;
  }

  searchEl.addEventListener("input", function () { render(true); });
  roleEl.addEventListener("change", function () { render(true); });
  var dbPrevBtn = document.getElementById("dbPrev");
  var dbNextBtn = document.getElementById("dbNext");
  if (dbPrevBtn) dbPrevBtn.addEventListener("click", function () { dbIndex--; render(false); });
  if (dbNextBtn) dbNextBtn.addEventListener("click", function () { dbIndex++; render(false); });
  render(true);
})();
