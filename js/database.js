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
          "<h4>1. Контекст</h4><p>" + rec.context + "</p>" +
          "<h4>2. Связанные тексты (не изолированно)</h4><ul>" + related + "</ul>" +
          "<h4>3. Арабский нюанс</h4><p>" + rec.arabicWord + "</p>" +
          "<h4>4. Иснад — кратко</h4><p>" + rec.isnadNote + "</p>" +
          '<div class="caution-box"><h4>⚠️ Осторожно с выводом</h4><p>' + rec.caution + "</p></div>" +
          "<h4>5. Степень и полная ссылка</h4><p>" + h.grade + "</p><p>" + h.sourceFull + "</p>" +
        "</div>" +
        '<p><a href="index.html#hadith-' + h.id + '">Полная карточка с толкованием на главной →</a></p>' +
      "</article>";
  }

  function render() {
    var q = searchEl.value.trim().toLowerCase();
    var filter = roleEl.value;
    var shown = 0;
    var html = "";
    extra.records.forEach(function (rec) {
      var h = hadithsById[rec.id];
      if (!h) return;
      if (!roleMatches(rec.role, filter)) return;
      if (q && recordText(rec, h).indexOf(q) === -1) return;
      html += cardHTML(rec);
      shown++;
    });
    grid.innerHTML = html;
    countEl.textContent = "Записей: " + shown + " из " + extra.records.length;
    emptyEl.hidden = shown !== 0;
  }

  searchEl.addEventListener("input", render);
  roleEl.addEventListener("change", render);
  render();
})();
