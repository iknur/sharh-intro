/* Тест на отдельной странице quiz.html: экраны intro → выбор режима → вопросы.
 * Базовый, каверзный и смешанный режимы; назад/вперёд между вопросами. */
(function () {
  "use strict";
  var DATA = window.HADITH_APP_DATA;
  var basic = DATA.quiz;
  var tricky = DATA.quizTricky;

  var stepEl = document.getElementById("quizStep");
  var scoreEl = document.getElementById("quizScoreLabel");
  var questionEl = document.getElementById("quizQuestion");
  var optionsEl = document.getElementById("quizOptions");
  var feedbackEl = document.getElementById("quizFeedback");
  var nextBtn = document.getElementById("quizNextBtn");
  var prevBtn = document.getElementById("quizPrevBtn");
  var restartBtn = document.getElementById("quizRestartBtn");
  var progressEl = document.getElementById("quizProgress");
  var resultEl = document.getElementById("quizResult");
  var reviewEl = document.getElementById("quizReview");
  var modeBtns = document.querySelectorAll(".mode-btn");
  var screens = {
    intro: document.getElementById("introScreen"),
    mode: document.getElementById("modeScreen"),
    quiz: document.getElementById("quizScreen"),
  };

  var mode = "basic";
  var questions = basic;
  var index = 0, score = 0, mistakes = [];
  var choices = []; // выбранные варианты по индексам вопросов (для возврата назад)

  function showScreen(name) {
    Object.keys(screens).forEach(function (k) {
      if (screens[k]) screens[k].classList.toggle("active", k === name);
    });
    var active = screens[name];
    if (active) active.scrollTop = 0;
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function questionsFor(m) {
    if (m === "tricky") return tricky;
    if (m === "mixed") return shuffle(basic.concat(tricky));
    return basic;
  }
  function bestKey(m) { return "hadith-quiz-best-" + m; }
  function loadBest(m) {
    try { var v = localStorage.getItem(bestKey(m)); return v ? parseInt(v, 10) : null; } catch (e) { return null; }
  }
  function saveBest(m, val) {
    try { localStorage.setItem(bestKey(m), String(val)); } catch (e) {}
  }
  function refreshBestLabels() {
    document.querySelectorAll("[data-best]").forEach(function (el) {
      var m = el.getAttribute("data-best");
      var b = loadBest(m);
      var total = m === "mixed" ? basic.length + tricky.length : (m === "tricky" ? tricky.length : basic.length);
      el.textContent = b === null ? "лучший результат: —" : "лучший результат: " + b + "/" + total;
    });
  }

  function start(newMode) {
    mode = newMode;
    questions = questionsFor(mode);
    index = 0; score = 0; mistakes = []; choices = [];
    modeBtns.forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-mode") === mode); });
    restartBtn.hidden = true; resultEl.hidden = true; reviewEl.innerHTML = "";
    showScreen("quiz");
    render();
  }

  function render() {
    var item = questions[index];
    var chosen = choices[index];
    var answered = chosen !== undefined;
    resultEl.hidden = true;
    restartBtn.hidden = true;
    stepEl.textContent = "Вопрос " + (index + 1) + " из " + questions.length + " · " +
      (mode === "tricky" ? "режим «найди ошибку»" : mode === "mixed" ? "смешанный режим" : "базовый режим");
    scoreEl.textContent = "Верных: " + score;
    progressEl.style.width = Math.round(index / questions.length * 100) + "%";
    questionEl.textContent = item.q;
    optionsEl.innerHTML = "";
    item.options.forEach(function (opt, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-opt";
      btn.textContent = opt;
      if (answered) {
        btn.disabled = true;
        if (i === item.answer) btn.classList.add("correct");
        else if (i === chosen) btn.classList.add("wrong");
      }
      btn.addEventListener("click", function () { answer(i); });
      optionsEl.appendChild(btn);
    });
    if (answered) {
      var wasCorrect = chosen === item.answer;
      feedbackEl.textContent = (wasCorrect ? "✓ Верно. " : "✗ Неверно. ") + item.explain;
      feedbackEl.className = "quiz-feedback " + (wasCorrect ? "ok" : "bad");
    } else {
      feedbackEl.textContent = "";
      feedbackEl.className = "quiz-feedback";
    }
    prevBtn.textContent = index === 0 ? "← К выбору режима" : "← Предыдущий вопрос";
    if (index < questions.length - 1) {
      nextBtn.hidden = !answered;
      nextBtn.textContent = "Следующий вопрос →";
    } else {
      nextBtn.hidden = !answered;
      nextBtn.textContent = "Показать результат";
    }
    var screen = screens.quiz;
    if (screen) screen.scrollTop = 0;
  }

  function answer(chosen) {
    if (choices[index] !== undefined) return;
    choices[index] = chosen;
    var item = questions[index];
    var correct = chosen === item.answer;
    if (correct) score++;
    else mistakes.push({ q: item.q, correctText: item.options[item.answer], explain: item.explain });
    render();
    if (index === questions.length - 1) {
      progressEl.style.width = "100%";
      restartBtn.hidden = false;
      finish();
    }
  }

  function finish() {
    var total = questions.length;
    var prevBest = loadBest(mode);
    var newRecord = prevBest === null || score > prevBest;
    if (newRecord) saveBest(mode, score);
    refreshBestLabels();
    var title, text;
    if (score === total) { title = "Идеально: " + score + "/" + total + " 🎉"; text = "Отличный результат." + (mode === "tricky" ? " Вы заметили именно те подвохи, на которых ловятся новички: номера, даты, подмену понятий и чтение шаблона без контекста." : " База усвоена прочно."); }
    else if (score >= total * 0.7) { title = "Хороший результат: " + score + "/" + total; text = "Разберите все ошибки ниже — особенно те, где объяснение оказалось неожиданным."; }
    else if (score >= total * 0.4) { title = "Результат: " + score + "/" + total; text = "Попробуйте пошаговый тренажёр: там те же темы разложены на действия, а не на вопросы."; }
    else { title = "Результат: " + score + "/" + total; text = "Начните с раздела «Основы» на главной и базы главных хадисов, затем вернитесь к тесту."; }
    document.getElementById("quizResultTitle").textContent = title + (newRecord && score > 0 ? " · новый рекорд" : "");
    document.getElementById("quizResultText").textContent = text;
    if (mistakes.length) {
      reviewEl.innerHTML = "<h4>Разбор ошибок (" + mistakes.length + ")</h4>" + mistakes.map(function (m) {
        return '<div class="mistake-item"><p><strong>' + m.q + "</strong></p><p>Правильно: " + m.correctText + "</p><p>" + m.explain + "</p></div>";
      }).join("");
    } else {
      reviewEl.innerHTML = "<p>Ошибок не было — разбирать нечего.</p>";
    }
    resultEl.hidden = false;
    restartBtn.hidden = false;
    nextBtn.hidden = true;
  }

  nextBtn.addEventListener("click", function () {
    if (index < questions.length - 1) { index++; render(); }
    else if (choices[index] !== undefined) {
      progressEl.style.width = "100%";
      finish();
    }
  });
  prevBtn.addEventListener("click", function () {
    if (index > 0) { index--; render(); }
    else showScreen("mode");
  });
  restartBtn.addEventListener("click", function () { start(mode); });

  modeBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      mode = btn.getAttribute("data-mode");
      modeBtns.forEach(function (b) { b.classList.toggle("active", b === btn); });
    });
  });
  var startBtn = document.getElementById("quizStartBtn");
  if (startBtn) startBtn.addEventListener("click", function () { start(mode); });
  var introNext = document.getElementById("quizIntroNext");
  if (introNext) introNext.addEventListener("click", function () { showScreen("mode"); });
  var modeBack = document.getElementById("modeBackBtn");
  if (modeBack) modeBack.addEventListener("click", function () { showScreen("intro"); });

  refreshBestLabels();
  showScreen("intro");
})();
