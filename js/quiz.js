/* Тест на отдельной странице quiz.html: базовый, каверзный и смешанный режимы. */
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
  var restartBtn = document.getElementById("quizRestartBtn");
  var progressEl = document.getElementById("quizProgress");
  var resultEl = document.getElementById("quizResult");
  var reviewEl = document.getElementById("quizReview");
  var modeBtns = document.querySelectorAll(".mode-btn");

  var mode = "basic";
  var questions = basic;
  var index = 0, score = 0, answered = false, mistakes = [];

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
    index = 0; score = 0; answered = false; mistakes = [];
    modeBtns.forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-mode") === mode); });
    restartBtn.hidden = true; nextBtn.hidden = true; resultEl.hidden = true; reviewEl.innerHTML = "";
    render();
  }

  function render() {
    answered = false;
    feedbackEl.textContent = "";
    feedbackEl.className = "quiz-feedback";
    nextBtn.hidden = true;
    var item = questions[index];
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
      btn.addEventListener("click", function () { answer(i); });
      optionsEl.appendChild(btn);
    });
  }

  function answer(chosen) {
    if (answered) return;
    answered = true;
    var item = questions[index];
    var correct = chosen === item.answer;
    if (correct) score++; else mistakes.push({ q: item.q, correctText: item.options[item.answer], explain: item.explain });
    scoreEl.textContent = "Верных: " + score;
    Array.prototype.forEach.call(optionsEl.children, function (btn, i) {
      btn.disabled = true;
      if (i === item.answer) btn.classList.add("correct");
      else if (i === chosen) btn.classList.add("wrong");
    });
    feedbackEl.textContent = (correct ? "✓ Верно. " : "✗ Неверно. ") + item.explain;
    feedbackEl.className = "quiz-feedback " + (correct ? "ok" : "bad");
    if (index < questions.length - 1) {
      nextBtn.hidden = false;
      nextBtn.textContent = "Следующий вопрос";
    } else {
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
    else if (score >= total * 0.7) { title = "Хороший результат: " + score + "/" + total; text = "Разберите дома все ошибки ниже — особенно те, где объяснение оказалось неожиданным."; }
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
  }

  nextBtn.addEventListener("click", function () { index++; render(); });
  restartBtn.addEventListener("click", function () { start(mode); });
  modeBtns.forEach(function (btn) {
    btn.addEventListener("click", function () { start(btn.getAttribute("data-mode")); });
  });

  refreshBestLabels();
  start("basic");
})();
