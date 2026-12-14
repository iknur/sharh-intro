(function () {
  "use strict";
  var DATA = window.HADITH_APP_DATA;
  var hadiths = DATA.hadiths;
  var glossary = DATA.glossary;
  var quizData = DATA.quiz;

  /* ---------- Навигация (мобильная) ---------- */
  var navToggle = document.getElementById("navToggle");
  var mainNav = document.getElementById("mainNav");
  navToggle.addEventListener("click", function () {
    var open = mainNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  mainNav.addEventListener("click", function () {
    mainNav.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  });

  /* ---------- Изученные хадисы (localStorage) ---------- */
  var STORAGE_KEY = "hadith-beginner-learned";
  function loadLearned() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch (e) { return new Set(); }
  }
  function saveLearned(set) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set))); } catch (e) {}
  }
  var learned = loadLearned();

  function updateProgress() {
    var total = hadiths.length;
    var done = hadiths.filter(function (h) { return learned.has(h.id); }).length;
    document.getElementById("progressText").textContent = done + " из " + total + " отмечено";
    document.getElementById("progressFill").style.width = total ? Math.round(done / total * 100) + "%" : "0%";
  }

  /* ---------- Статистика в hero ---------- */
  document.getElementById("statHadiths").textContent = hadiths.length;
  document.getElementById("statTerms").textContent = glossary.length;

  /* ---------- Библиотека хадисов ---------- */
  var grid = document.getElementById("hadithGrid");
  var searchInput = document.getElementById("searchInput");
  var themeFilter = document.getElementById("themeFilter");
  var sourceFilter = document.getElementById("sourceFilter");
  var onlyLearned = document.getElementById("onlyLearned");
  var resultsCount = document.getElementById("resultsCount");
  var emptyState = document.getElementById("emptyState");

  function themeMatches(h, theme) { return theme === "all" || h.themes.indexOf(theme) !== -1; }
  function sourceMatches(h, src) { return src === "all" || h.collections.indexOf(src) !== -1; }
  function textOf(h) {
    return (h.title + " " + h.translation + " " + h.narrator + " " + h.sourceShort + " " +
      h.explanation + " " + h.themes.join(" ")).toLowerCase();
  }

  function badgeClass(h) { return h.gradeClass === "hasan" ? "badge-hasan" : "badge-sahih"; }
  function badgeLabel(h) { return h.gradeClass === "hasan" ? "Хасан / принят учёными" : "Сахих"; }

  function cardHTML(h) {
    var isLearned = learned.has(h.id);
    var themes = h.themes.map(function (t) { return '<span class="tag">' + t + "</span>"; }).join("");
    var benefits = h.benefits.map(function (b) { return "<li>" + b + "</li>"; }).join("");
    return "" +
      '<article class="hadith-card' + (isLearned ? " is-learned" : "") + '" id="hadith-' + h.id + '">' +
        '<div class="theme-tags"><span class="badge ' + badgeClass(h) + '">' + badgeLabel(h) + "</span>" + themes + "</div>" +
        "<h3>" + h.title + "</h3>" +
        '<p class="narrator">Передатчик: ' + h.narrator + "</p>" +
        '<div class="card-arabic"><p class="arabic" dir="rtl" lang="ar">' + h.arabic + "</p></div>" +
        '<p class="card-translation">«' + h.translation + "»</p>" +
        '<p class="narrator"><span class="tag source">Источник: ' + h.sourceShort + "</span></p>" +
        '<div class="card-actions">' +
          '<button type="button" class="small-btn secondary" data-action="copy">Копировать ссылку</button>' +
          '<button type="button" class="small-btn ' + (isLearned ? "learned-btn" : "secondary") + '" data-action="learn" aria-pressed="' + isLearned + '">' +
            (isLearned ? "✓ Изучено" : "Отметить изученным") + "</button>" +
        "</div>" +
        '<p class="copy-status" data-copy-status aria-live="polite"></p>' +
        '<details class="spoiler hadith-detail"><summary>Толкование, пользы и полная ссылка — подробнее</summary>' +
          "<h4>Степень достоверности</h4><p>" + h.grade + "</p>" +
          "<h4>Толкование (краткий шарх)</h4><p>" + h.explanation + "</p>" +
          "<h4>Практические пользы</h4><ul>" + benefits + "</ul>" +
          "<h4>Полная библиографическая ссылка</h4><p>" + h.sourceFull + "</p>" +
        "</details>" +
      "</article>";
  }

  var libFiltered = [];
  var libIndex = 0;
  function computeFiltered() {
    var q = searchInput.value.trim().toLowerCase();
    var theme = themeFilter.value;
    var src = sourceFilter.value;
    return hadiths.filter(function (h) {
      if (!themeMatches(h, theme)) return false;
      if (!sourceMatches(h, src)) return false;
      if (onlyLearned.checked && !learned.has(h.id)) return false;
      if (q && textOf(h).indexOf(q) === -1) return false;
      return true;
    });
  }
  function renderHadiths(reset) {
    libFiltered = computeFiltered();
    if (reset) libIndex = 0;
    if (libIndex > libFiltered.length - 1) libIndex = Math.max(0, libFiltered.length - 1);
    if (libIndex < 0) libIndex = 0;
    grid.innerHTML = libFiltered.length ? cardHTML(libFiltered[libIndex]) : "";
    resultsCount.textContent = libFiltered.length
      ? "Хадис " + (libIndex + 1) + " из " + libFiltered.length + " (всего " + hadiths.length + ")"
      : "Ничего не нашлось";
    emptyState.hidden = libFiltered.length !== 0;
    var counter = document.getElementById("hadithCounter");
    if (counter) counter.textContent = libFiltered.length ? (libIndex + 1) + " / " + libFiltered.length : "0 / 0";
    var prev = document.getElementById("hadithPrev");
    var next = document.getElementById("hadithNext");
    if (prev) prev.disabled = libIndex <= 0;
    if (next) next.disabled = libIndex >= libFiltered.length - 1;
    var screen = document.getElementById("hadisy");
    if (screen) screen.scrollTop = 0;
  }
  var hadithPrevBtn = document.getElementById("hadithPrev");
  var hadithNextBtn = document.getElementById("hadithNext");
  if (hadithPrevBtn) hadithPrevBtn.addEventListener("click", function () { libIndex--; renderHadiths(false); });
  if (hadithNextBtn) hadithNextBtn.addEventListener("click", function () { libIndex++; renderHadiths(false); });

  grid.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-action]");
    if (!btn) return;
    var card = btn.closest(".hadith-card");
    var id = card.id.replace("hadith-", "");
    var h = hadiths.find(function (x) { return x.id === id; });
    var action = btn.getAttribute("data-action");

    if (action === "toggle") {
      var detail = card.querySelector(".hadith-detail");
      var willShow = detail.hidden;
      detail.hidden = !willShow;
      btn.textContent = willShow ? "Скрыть разбор" : "Показать разбор";
      btn.setAttribute("aria-expanded", willShow ? "true" : "false");
    } else if (action === "learn") {
      if (learned.has(id)) learned.delete(id); else learned.add(id);
      saveLearned(learned);
      updateProgress();
      renderHadiths();
    } else if (action === "copy") {
      var text = "Хадис: «" + h.title + "». " + h.sourceFull + " " + h.grade;
      var status = card.querySelector("[data-copy-status]");
      copyText(text).then(function () {
        status.textContent = "Ссылка скопирована ✓";
        setTimeout(function () { status.textContent = ""; }, 2600);
      }).catch(function () {
        status.textContent = text;
      });
    }
  });

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? resolve() : reject(new Error("copy failed")); }
      catch (err) { reject(err); }
      document.body.removeChild(ta);
    });
  }

  [searchInput, themeFilter, sourceFilter].forEach(function (el) {
    el.addEventListener("input", renderHadiths);
    el.addEventListener("change", renderHadiths);
  });
  onlyLearned.addEventListener("change", renderHadiths);

  /* Случайный хадис */
  document.getElementById("randomHadithBtn").addEventListener("click", function () {
    searchInput.value = ""; themeFilter.value = "all"; sourceFilter.value = "all"; onlyLearned.checked = false;
    libFiltered = computeFiltered();
    libIndex = Math.floor(Math.random() * libFiltered.length);
    renderHadiths(false);
    var wizardRoot = document.querySelector("[data-wizard]");
    if (wizardRoot && wizardRoot._wizardGoTo) wizardRoot._wizardGoTo("hadisy");
    else { var s = document.getElementById("hadisy"); if (s) s.scrollIntoView({ behavior: "smooth" }); }
    var card = grid.querySelector(".hadith-card");
    if (card) {
      card.classList.add("is-flash");
      var detail = card.querySelector(".hadith-detail");
      if (detail) detail.open = true;
      setTimeout(function () { card.classList.remove("is-flash"); }, 3200);
    }
  });

  /* ---------- Анатомия хадиса ---------- */
  var anatomyInfo = {
    matn: "<strong>Матн.</strong> Текст хадиса: «Поистине, дела — только по намерениям…». Матн — это то, что мы понимаем и применяем; его смысл разбирает толкование (шарх).",
    bukhari: "<strong>Аль-Бухари записал.</strong> Мухаммад ибн Исмаил аль-Бухари (810–870 гг.) включил хадис в свой «Сахих» — сборник, прошедший его строгий отбор. Именно его книга и ссылка «аль-Бухари, 1» — адрес этого звена.",
    yahya: "<strong>Яхья ибн Са‘ид аль-Ансари.</strong> Мединец, один из надёжнейших передатчиков своего времени. Учёные единодушно признавали его точность (забт) и справедливость (‘адаля).",
    muhammad: "<strong>Мухаммад ибн Ибрахим ат-Тайми.</strong> Слышал хадис от ‘Алькамы и передал его дальше. Цепочка здесь сплошная: каждый принял текст у предыдущего лично, а не «услышал где-то».",
    alqama: "<strong>‘Алькама ибн Ваккас аль-Лейси.</strong> Табиин из Медины, передавший хадис от Умара ибн аль-Хаттаба. Между ним и Пророком ﷺ — только Умар, слышавший слова лично.",
    umar: "<strong>Умар ибн аль-Хаттаб.</strong> Второй праведный халиф и сподвижник. Он слышал эти слова с кафедры Пророка ﷺ и передал их дальше — поэтому он и назван первым передатчиком (иснад начинается с него как с источника текста).",
    prophet: "<strong>Пророк Мухаммад ﷺ.</strong> Конец цепочки и источник текста. Хадис, возведённый к Пророку, называется марфу‘. Справа от матна — его слова, слева — люди, бережно дошедшие до нас через столетия.",
  };
  var anatomyBox = document.getElementById("anatomyInfo");
  document.querySelectorAll("[data-anatomy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll("[data-anatomy]").forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      anatomyBox.innerHTML = anatomyInfo[btn.getAttribute("data-anatomy")] || "";
      anatomyBox.focus({ preventScroll: true });
    });
  });

  /* ---------- Вкладки классификации ---------- */
  var tabBtns = document.querySelectorAll(".tab-btn");
  function activateTab(btn) {
    tabBtns.forEach(function (b) { b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
    document.querySelectorAll(".tab-panel").forEach(function (p) { p.classList.remove("active"); });
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    var panel = document.getElementById("panel-" + btn.getAttribute("data-tab"));
    if (panel) panel.classList.add("active");
  }
  tabBtns.forEach(function (btn) { btn.addEventListener("click", function () { activateTab(btn); }); });

  /* ---------- Алгоритм проверки ---------- */
  var evalSteps = [
    {
      title: "1. Найдите источник",
      body: "Сначала — точная ссылка: сборник, книга, номер хадиса. Без этого любой «хадис из интернета» остаётся слухом. Номер может отличаться между изданиями одного сборника, поэтому всегда указывайте издание или хотя бы сборник.",
      check: "Я нашёл ссылку на сборник и номер хадиса",
    },
    {
      title: "2. Прочитайте иснад",
      body: "Посмотрите цепочку: непрерывна ли она? Нет ли «дырок», где передатчик не мог слышать другого (не пересекались по времени и месту)? Разрыв (инкита‘) сразу делает хадис слабым, и это видно новичку без глубоких знаний.",
      check: "Я прочитал цепочку и проверил непрерывность",
    },
    {
      title: "3. Оцените передатчиков",
      body: "По биографическим словарям и сборникам оценок проверьте каждого: справедлив ли (‘адаля), точна ли память (забт)? Не нужен весь словарь — достаточно сводных оценок вида «достоверный», «слабый», «ошибки в памяти».",
      check: "Я проверил передатчиков по признаваемым оценкам",
    },
    {
      title: "4. Сравните передачи",
      body: "Тот же хадис часто передавался несколькими путями. Если один надёжный передатчик противоречит целой группе более надёжных — это шаддз («странность»), и такая передача не принимается, даже если сам человек в целом надёжен.",
      check: "Я сравнил этот хадис с другими его передачами",
    },
    {
      title: "5. Сверьте оценку учёных",
      body: "Итоговый вердикт (сахих / хасан / да‘иф) часто зависит от совокупности путей и скрытых дефектов (‘илля), которые видит только мухаддис. Сверьтесь с оценками признанных учёных и не отменяйте их собственным впечатлением.",
      check: "Я сверил итоговую оценку с признанными источниками",
    },
  ];
  var evalDetail = document.getElementById("evalDetail");
  var evalChecked = [false, false, false, false, false];
  function renderEval(idx) {
    var s = evalSteps[idx];
    evalDetail.innerHTML = "<h3>" + s.title + "</h3><p>" + s.body + "</p>" +
      '<label class="check-label"><input type="checkbox" id="evalCheck" ' + (evalChecked[idx] ? "checked" : "") + "> " + s.check + "</label>";
    document.querySelectorAll(".eval-btn").forEach(function (b, i) { b.classList.toggle("active", i === idx); });
    document.getElementById("evalCheck").addEventListener("change", function (e) { evalChecked[idx] = e.target.checked; });
  }
  renderEval(0);
  document.querySelectorAll(".eval-btn").forEach(function (btn) {
    btn.addEventListener("click", function () { renderEval(parseInt(btn.getAttribute("data-step"), 10)); });
  });

  /* ---------- Глоссарий: один термин за экран ---------- */
  var glossGrid = document.getElementById("glossaryGrid");
  var glossSearch = document.getElementById("glossarySearch");
  var glossEmpty = document.getElementById("glossaryEmpty");
  var glossFiltered = [];
  var glossIndex = 0;
  function renderGlossary(reset) {
    var q = glossSearch.value.trim().toLowerCase();
    glossFiltered = glossary.filter(function (g) {
      return !q || (g.term + " " + g.def).toLowerCase().indexOf(q) !== -1;
    });
    if (reset) glossIndex = 0;
    if (glossIndex > glossFiltered.length - 1) glossIndex = Math.max(0, glossFiltered.length - 1);
    glossGrid.innerHTML = glossFiltered.length
      ? '<article class="gloss-card"><h3>' + glossFiltered[glossIndex].term + "</h3><p>" + glossFiltered[glossIndex].def + "</p></article>"
      : "";
    glossEmpty.hidden = glossFiltered.length !== 0;
    var counter = document.getElementById("glossaryCounter");
    if (counter) counter.textContent = glossFiltered.length ? (glossIndex + 1) + " / " + glossFiltered.length : "0 / 0";
    var p = document.getElementById("glossaryPrev"), n = document.getElementById("glossaryNext");
    if (p) p.disabled = glossIndex <= 0;
    if (n) n.disabled = glossIndex >= glossFiltered.length - 1;
  }
  glossSearch.addEventListener("input", function () { renderGlossary(true); });
  var glossPrevBtn = document.getElementById("glossaryPrev");
  var glossNextBtn = document.getElementById("glossaryNext");
  if (glossPrevBtn) glossPrevBtn.addEventListener("click", function () { glossIndex--; renderGlossary(false); });
  if (glossNextBtn) glossNextBtn.addEventListener("click", function () { glossIndex++; renderGlossary(false); });

  /* ---------- Мини-проверка на главной ---------- */
  document.querySelectorAll("[data-mini]").forEach(function (card) {
    var correctIdx = parseInt(card.getAttribute("data-correct"), 10);
    var feedback = card.querySelector("[data-mini-feedback]");
    var answered = false;
    card.querySelectorAll("[data-mini-opt]").forEach(function (btn, oi) {
      btn.addEventListener("click", function () {
        if (answered) return;
        answered = true;
        card.querySelectorAll("[data-mini-opt]").forEach(function (b, bi) {
          b.disabled = true;
          if (bi === correctIdx) b.classList.add("correct");
          else if (bi === oi) b.classList.add("wrong");
        });
        var ok = oi === correctIdx;
        feedback.textContent = (ok ? "✓ Верно. " : "✗ Неверно. ") + card.getAttribute("data-explain");
        feedback.className = "quiz-feedback " + (ok ? "ok" : "bad");
      });
    });
  });

  /* ---------- Тест ---------- */
  var quizIndex = 0, quizScore = 0, quizAnswered = false;
  var quizStepEl = document.getElementById("quizStep");
  var quizScoreEl = document.getElementById("quizScoreLabel");
  var quizQuestionEl = document.getElementById("quizQuestion");
  var quizOptionsEl = document.getElementById("quizOptions");
  var quizFeedbackEl = document.getElementById("quizFeedback");
  var quizNextBtn = document.getElementById("quizNextBtn");
  var quizRestartBtn = document.getElementById("quizRestartBtn");
  var quizProgress = document.getElementById("quizProgress");
  var quizResult = document.getElementById("quizResult");

  function renderQuiz() {
    quizAnswered = false;
    quizFeedbackEl.textContent = "";
    quizFeedbackEl.className = "quiz-feedback";
    quizNextBtn.hidden = true;
    quizResult.hidden = true;
    var item = quizData[quizIndex];
    quizStepEl.textContent = "Вопрос " + (quizIndex + 1) + " из " + quizData.length;
    quizScoreEl.textContent = "Верных: " + quizScore;
    quizProgress.style.width = Math.round(quizIndex / quizData.length * 100) + "%";
    quizQuestionEl.textContent = item.q;
    quizOptionsEl.innerHTML = "";
    item.options.forEach(function (opt, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-opt";
      btn.textContent = opt;
      btn.addEventListener("click", function () { answerQuiz(i); });
      quizOptionsEl.appendChild(btn);
    });
  }

  function answerQuiz(chosen) {
    if (quizAnswered) return;
    quizAnswered = true;
    var item = quizData[quizIndex];
    var correct = chosen === item.answer;
    if (correct) quizScore++;
    quizScoreEl.textContent = "Верных: " + quizScore;
    Array.prototype.forEach.call(quizOptionsEl.children, function (btn, i) {
      btn.disabled = true;
      if (i === item.answer) btn.classList.add("correct");
      else if (i === chosen) btn.classList.add("wrong");
    });
    quizFeedbackEl.textContent = (correct ? "✓ Верно. " : "✗ Неверно. ") + item.explain;
    quizFeedbackEl.className = "quiz-feedback " + (correct ? "ok" : "bad");
    if (quizIndex < quizData.length - 1) {
      quizNextBtn.hidden = false;
      quizNextBtn.textContent = "Следующий вопрос";
    } else {
      quizProgress.style.width = "100%";
      quizRestartBtn.hidden = false;
      showQuizResult();
    }
  }

  function showQuizResult() {
    var total = quizData.length;
    var title, text;
    if (quizScore === total) { title = "Отличный результат: " + quizScore + "/" + total + " 🎉"; text = "Вы уверенно различаете иснад и матн, условия сахиха и виды хадисов. Следующий шаг — читать сборники с комментариями и разбирать цепочки на практике."; }
    else if (quizScore >= total * 0.7) { title = "Хороший результат: " + quizScore + "/" + total; text = "База усвоена. Перечитайте объяснения к ошибкам и пройдите разделы «Классификация» и «Алгоритм проверки»."; }
    else if (quizScore >= total * 0.4) { title = "Результат: " + quizScore + "/" + total; text = "Начало положено. Рекомендуем заново пройти «Анатомию хадиса» и словарь, затем попробовать тест ещё раз."; }
    else { title = "Результат: " + quizScore + "/" + total; text = "Не расстраивайтесь: начните с карточек основ в начале страницы и глоссария, а к тесту вернитесь после чтения."; }
    document.getElementById("quizResultTitle").textContent = title;
    document.getElementById("quizResultText").textContent = text;
    quizResult.hidden = false;
  }

  /* Тест вынесен на отдельную страницу quiz.html (js/quiz.js).
     Код ниже активируется, только если на странице есть разметка теста. */
  if (quizNextBtn) quizNextBtn.addEventListener("click", function () { quizIndex++; renderQuiz(); });
  if (quizRestartBtn) quizRestartBtn.addEventListener("click", function () {
    quizIndex = 0; quizScore = 0; quizRestartBtn.hidden = true; renderQuiz();
  });

  /* ---------- Инициализация ---------- */
  renderHadiths();
  renderGlossary();
  if (document.getElementById("quizQuestion")) renderQuiz();
  updateProgress();
})();
