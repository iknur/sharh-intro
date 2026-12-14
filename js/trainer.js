/* Интерактивный тренажёр с шагами (страница trainer.html). */
(function () {
  "use strict";
  var D = window.TRAINER_DATA;
  var maxima = { 1: D.isnadOrder.length, 2: D.classify.length, 3: D.mistakes.length, 4: D.verifySteps.length };
  var scores = { 1: 0, 2: 0, 3: 0, 4: 0 };
  var completed = {};
  var currentStage = 1;

  var totalEl = document.getElementById("trainerTotalScore");
  var progressEl = document.getElementById("trainerProgress");
  var stagesLabel = document.getElementById("trainerStagesLabel");
  var navBtns = document.querySelectorAll("[data-goto-stage]");

  function isUnlocked(n) {
    if (n === 1) return true;
    return !!completed[n - 1];
  }
  function updateProgress() {
    var total = 0, max = 0, done = 0;
    for (var k in maxima) { max += maxima[k]; total += scores[k] || 0; if (completed[k]) done++; }
    totalEl.textContent = "Баллы: " + total + " из " + max;
    stagesLabel.textContent = "Пройдено этапов: " + done + " из 4";
    progressEl.style.width = Math.round(done / 4 * 100) + "%";
    navBtns.forEach(function (b) {
      var n = parseInt(b.getAttribute("data-goto-stage"), 10);
      b.classList.toggle("active", n === currentStage);
      b.classList.toggle("locked", !isUnlocked(n));
      b.disabled = !isUnlocked(n);
      b.setAttribute("aria-disabled", !isUnlocked(n) ? "true" : "false");
    });
    [1, 2, 3, 4].forEach(function (n) {
      var el = document.getElementById("stageScore" + n);
      if (el) el.textContent = "Счёт этапа: " + (scores[n] || 0) + "/" + maxima[n];
    });
    if (done === 4) {
      var bestKey = "hadith-trainer-best";
      try {
        var prev = parseInt(localStorage.getItem(bestKey) || "0", 10);
        if (total > prev) localStorage.setItem(bestKey, String(total));
      } catch (e) {}
      var finish = document.getElementById("trainerFinish");
      if (finish) {
        finish.hidden = false;
        document.getElementById("trainerFinishText").textContent =
          "Все четыре этапа пройдено. Итоговый счёт: " + total + " из " + max + ". " +
          (total === max ? "Безупречно — включая каверзные места." :
           total >= max * 0.7 ? "Сильно. Повторите этапы с ошибками ещё раз позже." :
           "Хорошее начало: вернитесь к карточкам с неверными ответами и пройдите тренажёр вторично.");
      }
    }
  }
  function showStage(n) {
    if (!isUnlocked(n)) return;
    currentStage = n;
    [1, 2, 3, 4].forEach(function (k) {
      document.getElementById("stagePanel" + k).hidden = k !== n;
    });
    updateProgress();
    document.getElementById("trainerTop").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  navBtns.forEach(function (b) {
    b.addEventListener("click", function () { showStage(parseInt(b.getAttribute("data-goto-stage"), 10)); });
  });
  function completeStage(n, nextBtnId) {
    completed[n] = true;
    if (nextBtnId) document.getElementById(nextBtnId).hidden = false;
    updateProgress();
  }

  /* ---------- Этап 1. Собери иснад ---------- */
  var poolEl = document.getElementById("isnadPool");
  var builtEl = document.getElementById("isnadBuilt");
  var feedback1 = document.getElementById("isnadFeedback");
  var correctIds = D.isnadOrder.map(function (x) { return x.id; });
  var labelById = {};
  D.isnadOrder.forEach(function (x) { labelById[x.id] = x.label; });
  var shuffled = D.isnadOrder.slice();
  for (var i = shuffled.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = tmp;
  }
  var selected = [];
  function renderIsnad() {
    poolEl.innerHTML = "";
    shuffled.forEach(function (item) {
      if (selected.indexOf(item.id) !== -1) return;
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "tile-btn"; btn.textContent = item.label;
      btn.addEventListener("click", function () { selected.push(item.id); feedback1.textContent = ""; renderIsnad(); });
      poolEl.appendChild(btn);
    });
    builtEl.innerHTML = "";
    if (!selected.length) builtEl.innerHTML = '<li class="built-empty">Пока пусто — нажимайте карточки выше по порядку</li>';
    selected.forEach(function (id, idx) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "built-chip";
      btn.textContent = (idx + 1) + ". " + labelById[id] + "  ✕";
      btn.title = "Убрать из цепочки";
      btn.addEventListener("click", function () {
        selected = selected.filter(function (x) { return x !== id; });
        feedback1.textContent = ""; renderIsnad();
      });
      li.appendChild(btn);
      builtEl.appendChild(li);
    });
  }
  document.getElementById("isnadReset").addEventListener("click", function () {
    selected = []; feedback1.textContent = ""; renderIsnad();
  });
  document.getElementById("isnadCheck").addEventListener("click", function () {
    if (selected.length !== correctIds.length) {
      feedback1.textContent = "⚠️ В цепочке " + selected.length + " из " + correctIds.length + " звеньев. Добавьте оставшиеся.";
      feedback1.className = "quiz-feedback bad";
      return;
    }
    var wrongPos = [], right = 0;
    correctIds.forEach(function (id, idx) {
      if (selected[idx] === id) right++; else wrongPos.push(idx + 1);
    });
    scores[1] = right;
    if (!wrongPos.length) {
      feedback1.textContent = "✓ Цепочка верна полностью: Пророк ﷺ → Умар → ‘Алькама → ат-Тайми → Яхья → Суфьян → аль-Хумайди → аль-Бухари. Этап пройден — открыто следующее задание.";
      feedback1.className = "quiz-feedback ok";
      completeStage(1, "toStage2");
    } else {
      feedback1.textContent = "✗ Неверны позиции: " + wrongPos.join(", ") + ". Подсказка: цепочка начинается с Пророка ﷺ и Умара, заканчивается аль-Бухари; люди идут по поколениям. Щёлкните лишние карточки, чтобы убрать их, и проверьте ещё раз.";
      feedback1.className = "quiz-feedback bad";
      updateProgress();
    }
  });
  renderIsnad();

  /* ---------- Этапы 2 и 3. Вопросы с вариантами ---------- */
  function renderMcqStage(containerId, items, stageNum, nextBtnId) {
    var box = document.getElementById(containerId);
    var answeredCount = 0;
    items.forEach(function (item, qi) {
      var card = document.createElement("article");
      card.className = "trainer-q";
      card.innerHTML = "<h3>" + (qi + 1) + ". " + item.q + "</h3>";
      var opts = document.createElement("div"); opts.className = "quiz-options";
      var fb = document.createElement("p"); fb.className = "quiz-feedback"; fb.setAttribute("aria-live", "polite");
      var done = false;
      item.options.forEach(function (opt, oi) {
        var btn = document.createElement("button");
        btn.type = "button"; btn.className = "quiz-opt"; btn.textContent = opt;
        btn.addEventListener("click", function () {
          if (done) return;
          done = true; answeredCount++;
          var correct = oi === item.answer;
          if (correct) scores[stageNum]++;
          Array.prototype.forEach.call(opts.children, function (b, bi) {
            b.disabled = true;
            if (bi === item.answer) b.classList.add("correct");
            else if (bi === oi) b.classList.add("wrong");
          });
          fb.textContent = (correct ? "✓ Верно. " : "✗ Неверно. ") + item.explain;
          fb.className = "quiz-feedback " + (correct ? "ok" : "bad");
          updateProgress();
          if (answeredCount === items.length) completeStage(stageNum, nextBtnId);
        });
        opts.appendChild(btn);
      });
      card.appendChild(opts); card.appendChild(fb);
      box.appendChild(card);
    });
  }
  renderMcqStage("classifyList", D.classify, 2, "toStage3");
  renderMcqStage("mistakesList", D.mistakes, 3, "toStage4");

  /* ---------- Этап 4. Проверка по шагам ---------- */
  var verifyBox = document.getElementById("verifyBox");
  var verifyIndex = 0, verifyAnswered = false;
  function renderVerify() {
    verifyAnswered = false;
    var step = D.verifySteps[verifyIndex];
    verifyBox.innerHTML = "";
    var head = document.createElement("h3");
    head.textContent = step.title + "  (" + (verifyIndex + 1) + "/" + D.verifySteps.length + ")";
    var q = document.createElement("p"); q.className = "trainer-q-text"; q.textContent = step.q;
    var opts = document.createElement("div"); opts.className = "quiz-options";
    var fb = document.createElement("p"); fb.className = "quiz-feedback"; fb.setAttribute("aria-live", "polite");
    var next = document.createElement("button");
    next.type = "button"; next.className = "btn btn-primary"; next.hidden = true;
    next.textContent = verifyIndex === D.verifySteps.length - 1 ? "Завершить тренировку" : "Следующий шаг проверки";
    step.options.forEach(function (opt, oi) {
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "quiz-opt"; btn.textContent = opt;
      btn.addEventListener("click", function () {
        if (verifyAnswered) return;
        verifyAnswered = true;
        var correct = oi === step.answer;
        if (correct) scores[4]++;
        Array.prototype.forEach.call(opts.children, function (b, bi) {
          b.disabled = true;
          if (bi === step.answer) b.classList.add("correct");
          else if (bi === oi) b.classList.add("wrong");
        });
        fb.textContent = (correct ? "✓ Верно. " : "✗ Неверно. ") + step.explain;
        fb.className = "quiz-feedback " + (correct ? "ok" : "bad");
        next.hidden = false;
        updateProgress();
      });
      opts.appendChild(btn);
    });
    next.addEventListener("click", function () {
      if (verifyIndex < D.verifySteps.length - 1) { verifyIndex++; renderVerify(); }
      else { completeStage(4, null); }
    });
    verifyBox.appendChild(head); verifyBox.appendChild(q); verifyBox.appendChild(opts); verifyBox.appendChild(fb); verifyBox.appendChild(next);
  }
  renderVerify();

  document.getElementById("toStage2").addEventListener("click", function () { showStage(2); });
  document.getElementById("toStage3").addEventListener("click", function () { showStage(3); });
  document.getElementById("toStage4").addEventListener("click", function () { showStage(4); });
  var restart = document.getElementById("trainerRestart");
  if (restart) restart.addEventListener("click", function () { window.location.reload(); });

  updateProgress();
})();
