/* Курс по шагам (страница course.html): слайды теории, видео, вопросов,
 * поиска ошибок и практических заданий; прогресс — в localStorage. */
(function () {
  "use strict";
  var DATA = window.COURSE_DATA;
  var lessons = DATA.lessons;
  var STORAGE_KEY = "hadith-course-v1";

  function lessonById(id) {
    for (var i = 0; i < lessons.length; i++) if (lessons[i].id === id) return lessons[i];
    return lessons[0];
  }
  function lessonIndex(id) {
    for (var i = 0; i < lessons.length; i++) if (lessons[i].id === id) return i;
    return 0;
  }
  function maxScore(lesson) {
    return lesson.slides.filter(function (s) { return s.type === "quiz" || s.type === "order"; }).length;
  }

  var state = { completed: [], scores: {}, positions: {}, currentLesson: lessons[0].id };
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.completed) state = parsed;
    }
  } catch (e) {}
  if (!lessonById(state.currentLesson)) state.currentLesson = lessons[0].id;

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  function isCompleted(id) { return state.completed.indexOf(id) !== -1; }
  function isUnlocked(id) {
    var idx = lessonIndex(id);
    return idx === 0 || isCompleted(lessons[idx - 1].id);
  }

  var currentLessonId = state.currentLesson;
  var slideIndex = 0;
  var sessionCorrect = {};   // "lessonId:slideIndex" -> true/false (первый ответ)
  var sessionChosen = {};    // для MCQ: выбранный вариант
  var sessionOrder = {};     // состояние order-заданий: {selected:[], done:bool, shuffled:[]}

  var roadmapEl = document.getElementById("courseRoadmap");
  var slideBox = document.getElementById("slideBox");
  var prevBtn = document.getElementById("prevSlideBtn");
  var nextBtn = document.getElementById("nextSlideBtn");
  var slideCounter = document.getElementById("slideCounter");
  var slideProgress = document.getElementById("slideProgress");
  var lessonScoreLabel = document.getElementById("lessonScoreLabel");

  function shuffledCopy(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    // избежать случайно уже правильного порядка
    if (a.join("|") === arr.join("|") && a.length > 1) { var t2 = a[0]; a[0] = a[a.length - 1]; a[a.length - 1] = t2; }
    return a;
  }

  function renderRoadmap() {
    roadmapEl.innerHTML = "";
    lessons.forEach(function (lesson, idx) {
      var done = isCompleted(lesson.id);
      var unlocked = isUnlocked(lesson.id);
      var active = lesson.id === currentLessonId;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "roadmap-btn" + (active ? " active" : "") + (done ? " done" : "") + (!unlocked ? " locked" : "");
      btn.disabled = !unlocked;
      var status = done ? "✓ пройден" : !unlocked ? "🔒 откроется после предыдущего" : active ? "вы сейчас здесь" : "доступен";
      var best = state.scores[lesson.id];
      btn.innerHTML = '<span class="roadmap-num">' + (done ? "✓" : idx + 1) + "</span>" +
        "<span><strong>" + lesson.title + "</strong><small>" + lesson.subtitle + "</small>" +
        "<small>" + status + (best !== undefined ? " · лучший счёт " + best + "/" + maxScore(lesson) : " · " + lesson.slides.length + " слайдов") + "</small></span>";
      btn.addEventListener("click", function () { switchLesson(lesson.id); });
      roadmapEl.appendChild(btn);
    });
    var doneCount = lessons.filter(function (l) { return isCompleted(l.id); }).length;
    document.getElementById("courseProgressText").textContent =
      "Пройдено уроков: " + doneCount + " из " + lessons.length;
    document.getElementById("courseProgressFill").style.width = Math.round(doneCount / lessons.length * 100) + "%";
    var finishNote = document.getElementById("courseFinishNote");
    if (finishNote) finishNote.hidden = doneCount !== lessons.length;
  }

  function sessionKey() { return currentLessonId + ":" + slideIndex; }

  function canProceed() {
    var lesson = lessonById(currentLessonId);
    if (slideIndex >= lesson.slides.length) return false;
    var slide = lesson.slides[slideIndex];
    if (slide.type === "theory" || slide.type === "video") return true;
    if (slide.type === "quiz") return sessionChosen.hasOwnProperty(sessionKey());
    if (slide.type === "order") {
      var st = sessionOrder[sessionKey()];
      return !!(st && st.done);
    }
    return true;
  }
  function sessionScore() {
    var n = 0;
    for (var k in sessionCorrect) if (sessionCorrect[k] && k.indexOf(currentLessonId + ":") === 0) n++;
    return n;
  }

  function updateNav() {
    var lesson = lessonById(currentLessonId);
    var total = lesson.slides.length;
    var shownIndex = Math.min(slideIndex + 1, total);
    slideCounter.textContent = "Урок " + (lessonIndex(currentLessonId) + 1) + " · слайд " + shownIndex + " из " + total;
    slideProgress.style.width = Math.round(shownIndex / total * 100) + "%";
    lessonScoreLabel.textContent = "Верных в этом уроке: " + sessionScore() + " из " + maxScore(lesson);
    prevBtn.disabled = slideIndex === 0;
    prevBtn.hidden = slideIndex === 0;
    nextBtn.hidden = slideIndex >= total;
    nextBtn.disabled = !canProceed();
    nextBtn.textContent = slideIndex === total - 1 ? "Завершить урок ✓" : "Далее →";
  }

  function badgeFor(slide) {
    if (slide.type === "theory") return "📖 Теория";
    if (slide.type === "video") return "🎬 Видео";
    if (slide.type === "order") return "🧭 Практика: соберите порядок";
    if (slide.kind === "mistake") return "🔍 Найди ошибку";
    if (slide.kind === "scenario") return "🧭 Ситуация — практика";
    return "❓ Вопрос";
  }

  function renderSlide() {
    var lesson = lessonById(currentLessonId);
    document.getElementById("lessonHeading").textContent = lesson.title;
    document.getElementById("lessonSubheading").textContent = lesson.subtitle;

    if (slideIndex >= lesson.slides.length) { renderCompletion(lesson); renderRoadmap(); updateNav(); return; }

    var slide = lesson.slides[slideIndex];
    var html = '<p class="slide-kind">' + badgeFor(slide) + "</p>";

    if (slide.type === "theory") {
      html += "<h3>" + slide.title + "</h3><ul class='slide-points'>" +
        slide.points.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ul>" +
        (slide.tip ? '<div class="tip-box"><strong>Запомните:</strong> ' + slide.tip + "</div>" : "");
      slideBox.innerHTML = html;
    } else if (slide.type === "video") {
      html += "<h3>" + slide.title + "</h3>" +
        '<div class="course-video"><a href="' + slide.url + '" target="_blank" rel="noopener">' +
        '<img src="https://i.ytimg.com/vi/1diCyfmIePk/hqdefault.jpg" alt="Превью Short\'а: хадисы и учёные" loading="lazy" width="480" height="360">' +
        '<span class="video-play" aria-hidden="true">▶</span></a></div>' +
        "<ul class='slide-points'>" + slide.points.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ul>" +
        '<p class="note">' + slide.note + "</p>" +
        '<p><a class="btn btn-primary" href="' + slide.url + '" target="_blank" rel="noopener">Смотреть Short на YouTube ↗</a></p>';
      slideBox.innerHTML = html;
    } else if (slide.type === "quiz") {
      html += '<h3 class="slide-question"></h3><div class="quiz-options" id="slideOptions"></div><p class="quiz-feedback" id="slideFeedback" aria-live="polite"></p>';
      slideBox.innerHTML = html;
      slideBox.querySelector(".slide-question").textContent = slide.q;
      var opts = slideBox.querySelector("#slideOptions");
      var chosen = sessionChosen[sessionKey()];
      slide.options.forEach(function (opt, oi) {
        var btn = document.createElement("button");
        btn.type = "button"; btn.className = "quiz-opt"; btn.textContent = opt;
        if (chosen !== undefined) {
          btn.disabled = true;
          if (oi === slide.answer) btn.classList.add("correct");
          else if (oi === chosen) btn.classList.add("wrong");
        }
        btn.addEventListener("click", function () { answerMcq(oi); });
        opts.appendChild(btn);
      });
      if (chosen !== undefined) {
        var fb = slideBox.querySelector("#slideFeedback");
        var wasCorrect = chosen === slide.answer;
        fb.textContent = (wasCorrect ? "✓ Верно. " : "✗ Неверно. ") + slide.explain;
        fb.className = "quiz-feedback " + (wasCorrect ? "ok" : "bad");
      }
    } else if (slide.type === "order") {
      renderOrderSlide(slide);
    }
    updateNav();
  }

  function answerMcq(chosen) {
    var lesson = lessonById(currentLessonId);
    var slide = lesson.slides[slideIndex];
    var key = sessionKey();
    if (sessionChosen.hasOwnProperty(key)) return;
    sessionChosen[key] = chosen;
    var correct = chosen === slide.answer;
    sessionCorrect[key] = correct;
    renderSlide();
  }

  function renderOrderSlide(slide) {
    var key = sessionKey();
    if (!sessionOrder[key]) {
      sessionOrder[key] = { selected: [], done: false, shuffled: shuffledCopy(slide.items) };
    }
    var st = sessionOrder[key];
    slideBox.innerHTML =
      '<p class="slide-kind">' + badgeFor(slide) + "</p>" +
      "<h3>" + slide.title + "</h3>" +
      '<p class="section-lead">' + slide.instruction + "</p>" +
      '<h4 class="tile-title">Доступные карточки</h4><div class="tile-pool" id="orderPool"></div>' +
      '<h4 class="tile-title">Ваш порядок</h4><ol class="built-list" id="orderBuilt"></ol>' +
      '<div class="quiz-actions"><button type="button" class="btn btn-primary" id="orderCheck" ' + (st.done ? "disabled" : "") + ">Проверить</button>" +
      '<button type="button" class="btn btn-ghost dark" id="orderReset">Сбросить</button></div>' +
      '<p class="quiz-feedback" id="orderFeedback" aria-live="polite"></p>';

    function draw(feedbackText, feedbackClass) {
      var pool = slideBox.querySelector("#orderPool");
      var built = slideBox.querySelector("#orderBuilt");
      var fb = slideBox.querySelector("#orderFeedback");
      pool.innerHTML = "";
      st.shuffled.forEach(function (label) {
        if (st.selected.indexOf(label) !== -1) return;
        var btn = document.createElement("button");
        btn.type = "button"; btn.className = "tile-btn"; btn.textContent = label;
        btn.addEventListener("click", function () { st.selected.push(label); draw(); });
        pool.appendChild(btn);
      });
      built.innerHTML = "";
      if (!st.selected.length) built.innerHTML = '<li class="built-empty">Пока пусто — нажимайте карточки выше</li>';
      st.selected.forEach(function (label, idx) {
        var li = document.createElement("li");
        var btn = document.createElement("button");
        btn.type = "button"; btn.className = "built-chip";
        btn.textContent = (idx + 1) + ". " + label + "  ✕";
        btn.addEventListener("click", function () {
          st.selected = st.selected.filter(function (x) { return x !== label; });
          draw();
        });
        li.appendChild(btn); built.appendChild(li);
      });
      if (feedbackText) { fb.textContent = feedbackText; fb.className = "quiz-feedback " + feedbackClass; }
      else if (st.done) { fb.textContent = "✓ Верно. " + slide.explain; fb.className = "quiz-feedback ok"; }
    }
    draw();

    slideBox.querySelector("#orderReset").addEventListener("click", function () {
      st.selected = []; if (!st.done) draw();
    });
    slideBox.querySelector("#orderCheck").addEventListener("click", function () {
      if (st.selected.length !== slide.items.length) {
        draw("⚠️ Выберите все карточки: сейчас " + st.selected.length + " из " + slide.items.length + ".", "bad");
        return;
      }
      var wrong = [];
      slide.items.forEach(function (label, idx) { if (st.selected[idx] !== label) wrong.push(idx + 1); });
      if (!wrong.length) {
        st.done = true;
        sessionCorrect[key] = true;
        draw();
        updateNav();
      } else {
        draw("✗ Неверны позиции: " + wrong.join(", ") + ". Щёлкните карточки в своём порядке, чтобы убрать их, и проверьте ещё раз.", "bad");
      }
    });
  }

  function renderCompletion(lesson) {
    var scoreNow = sessionScore();
    var best = state.scores[lesson.id] || 0;
    var idx = lessonIndex(lesson.id);
    var nextLesson = idx < lessons.length - 1 ? lessons[idx + 1] : null;
    var allDone = lessons.every(function (l) { return isCompleted(l.id); });
    slideBox.innerHTML =
      '<div class="course-complete">' +
      "<h3>🎉 Урок пройден: " + lesson.title + "</h3>" +
      "<p>Верных ответов в этом прохождении: <strong>" + scoreNow + " из " + maxScore(lesson) + "</strong>" +
      (best > scoreNow ? " (ваш лучший результат в уроке: " + best + ")" : "") + ".</p>" +
      (allDone ?
        "<p><strong>Курс полностью пройден!</strong> Теперь закрепите знания большим тестом, тренажёром и базой главных хадисов.</p>" :
        nextLesson ? "<p>Следующий урок откроется автоматически: «" + nextLesson.title + "».</p>" : "") +
      '<div class="quiz-actions">' +
      (nextLesson ? '<button type="button" class="btn btn-primary" id="nextLessonBtn">Следующий урок →</button>' : "") +
      '<button type="button" class="btn btn-ghost dark" id="replayLessonBtn">Пройти урок заново</button>' +
      '<a class="btn btn-ghost dark" href="quiz.html">Тест</a>' +
      '<a class="btn btn-ghost dark" href="trainer.html">Тренажёр</a>' +
      '<a class="btn btn-ghost dark" href="database.html">База главных хадисов</a>' +
      "</div></div>";
    if (nextLesson) {
      slideBox.querySelector("#nextLessonBtn").addEventListener("click", function () { switchLesson(nextLesson.id, true); });
    }
    slideBox.querySelector("#replayLessonBtn").addEventListener("click", function () { restartLesson(lesson.id); });
  }

  function persistPosition() {
    state.positions[currentLessonId] = slideIndex;
    state.currentLesson = currentLessonId;
    save();
  }

  function switchLesson(id, fresh) {
    currentLessonId = id;
    slideIndex = fresh ? 0 : (state.positions[id] !== undefined ? state.positions[id] : 0);
    persistPosition();
    renderSlide();
    renderRoadmap();
    slideBox.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function restartLesson(id) {
    Object.keys(sessionChosen).forEach(function (k) { if (k.indexOf(id + ":") === 0) delete sessionChosen[k]; });
    Object.keys(sessionCorrect).forEach(function (k) { if (k.indexOf(id + ":") === 0) delete sessionCorrect[k]; });
    Object.keys(sessionOrder).forEach(function (k) { if (k.indexOf(id + ":") === 0) delete sessionOrder[k]; });
    currentLessonId = id;
    slideIndex = 0;
    persistPosition();
    renderSlide(); renderRoadmap();
  }

  prevBtn.addEventListener("click", function () {
    if (slideIndex > 0) { slideIndex--; persistPosition(); renderSlide(); }
  });
  nextBtn.addEventListener("click", function () {
    var lesson = lessonById(currentLessonId);
    if (!canProceed()) return;
    if (slideIndex < lesson.slides.length - 1) {
      slideIndex++;
    } else {
      // завершение урока
      if (!isCompleted(currentLessonId)) state.completed.push(currentLessonId);
      var sc = sessionScore();
      if (sc > (state.scores[currentLessonId] || 0)) state.scores[currentLessonId] = sc;
      slideIndex = lesson.slides.length;
    }
    persistPosition();
    renderSlide(); renderRoadmap();
    slideBox.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  var resetBtn = document.getElementById("courseResetBtn");
  if (resetBtn) resetBtn.addEventListener("click", function () {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    window.location.reload();
  });

  slideIndex = state.positions[currentLessonId] !== undefined ? state.positions[currentLessonId] : 0;
  renderSlide();
  renderRoadmap();
})();
