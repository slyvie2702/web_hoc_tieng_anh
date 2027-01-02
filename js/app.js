(function () {
  'use strict';

  const REVIEW_ID = 'on-tu-kho';

  const TYPE_INFO = {
    'en-vi': { badge: 'Chọn nghĩa', prompt: 'Nghĩa tiếng Việt của từ này là gì?' },
    'vi-en': { badge: 'Việt → Anh', prompt: 'Từ tiếng Anh nào có nghĩa này?' },
    listen: { badge: 'Nghe và chọn', prompt: 'Nghe và chọn từ em vừa nghe được' },
    image: { badge: 'Nhìn ảnh chọn từ', prompt: 'Từ tiếng Anh nào đúng với bức ảnh này?' },
    type: { badge: 'Gõ từ', prompt: 'Gõ từ tiếng Anh có nghĩa sau:' },
    match: { badge: 'Ghép từ với nghĩa', prompt: 'Chọn một từ tiếng Anh rồi chọn nghĩa đúng của nó' }
  };
  const TYPE_CYCLE = ['en-vi', 'listen', 'image', 'vi-en', 'type'];

  const GRAMMAR_TYPE_LABEL = {
    mcq: 'Trắc nghiệm',
    fill: 'Điền từ',
    reorder: 'Sắp xếp câu',
    error: 'Tìm lỗi sai'
  };

  const state = {
    lessons: [],
    grammar: { groups: [], lessons: [] },
    progress: null,
    view: 'home',
    route: { name: 'home' },
    deck: null,
    quiz: null,
    grammarLesson: null,
    grammarPractice: null,
    revealed: false
  };

  const els = {};

  function $(id) {
    return document.getElementById(id);
  }

  function cacheElements() {
    [
      'btn-nav-toggle', 'header-lesson-title', 'header-counter', 'progress-wrap', 'lesson-progress',
      'view-home', 'view-vocab', 'view-flashcard', 'view-quiz', 'view-summary',
      'view-grammar-list', 'view-grammar-lesson', 'view-grammar-practice', 'view-grammar-summary',
      'view-error', 'flashcard-actions',
      'btn-open-grammar', 'btn-open-vocab', 'home-grammar-badge', 'home-grammar-progress',
      'home-vocab-badge', 'home-vocab-progress',
      'btn-vocab-continue', 'btn-vocab-review', 'vocab-overall-count', 'vocab-overall-progress',
      'vocab-overall-extra', 'home-lesson-grid', 'btn-open-reset', 'reset-dialog',
      'flashcard', 'card-learned-badge', 'btn-hard', 'btn-slow-mode', 'card-image', 'card-word',
      'btn-card-speaker', 'card-phonetic', 'card-meaning', 'btn-reveal-meaning', 'btn-hide-meaning',
      'card-example-details', 'card-example-en', 'card-example-vi', 'btn-example-speaker',
      'speech-feedback', 'btn-prev', 'btn-start-quiz-inline', 'btn-listen', 'btn-next',
      'quiz-heading', 'quiz-counter', 'quiz-type-badge', 'quiz-prompt-label', 'quiz-image-wrap',
      'quiz-image', 'quiz-word-row', 'quiz-word', 'btn-quiz-speaker', 'quiz-phonetic',
      'btn-quiz-listen-big', 'quiz-listen-fallback', 'quiz-options', 'quiz-type-form', 'quiz-type-input', 'btn-quiz-check',
      'quiz-match', 'match-left', 'match-right', 'quiz-match-status', 'quiz-feedback', 'btn-quiz-next',
      'summary-heading', 'summary-subtitle', 'summary-learned', 'summary-score', 'btn-summary-quiz',
      'btn-summary-next-lesson', 'btn-summary-replay', 'btn-summary-home', 'summary-review',
      'summary-review-list',
      'grammar-overall-count', 'grammar-overall-progress', 'grammar-overall-extra',
      'btn-grammar-continue', 'grammar-groups-container',
      'grammar-lesson-badge', 'grammar-lesson-status', 'grammar-lesson-title', 'grammar-lesson-subtitle',
      'grammar-lesson-summary', 'grammar-formula-list', 'grammar-example-list',
      'grammar-mistake-wrong', 'grammar-mistake-right', 'grammar-mistake-note',
      'btn-start-grammar-practice', 'btn-grammar-prev', 'btn-grammar-next',
      'gp-heading', 'gp-counter', 'gp-type-badge', 'gp-prompt', 'gp-sentence',
      'gp-options', 'gp-fill-form', 'gp-fill-input', 'btn-gp-fill-check',
      'gp-reorder', 'gp-reorder-answer', 'gp-reorder-bank', 'btn-gp-reorder-clear', 'btn-gp-reorder-check',
      'gp-feedback', 'btn-gp-next',
      'gs-heading', 'gs-subtitle', 'gs-score', 'gs-best',
      'btn-gs-retry', 'btn-gs-next', 'btn-gs-theory', 'btn-gs-list',
      'gs-review', 'gs-review-list',
      'offline-toast'
    ].forEach(function (id) {
      const key = id.replace(/-([a-z])/g, function (_m, c) { return c.toUpperCase(); });
      els[key] = $(id);
    });
  }

  /* ---------- Tiện ích dữ liệu ---------- */

  function getAllWords() {
    return state.lessons.reduce(function (acc, lesson) {
      return acc.concat(lesson.words);
    }, []);
  }

  function findWord(wordId) {
    return getAllWords().find(function (w) { return w.id === wordId; }) || null;
  }

  function findLesson(lessonId) {
    return state.lessons.find(function (l) { return l.id === lessonId; }) || null;
  }

  function getLessonIndex(lessonId) {
    return state.lessons.findIndex(function (l) { return l.id === lessonId; });
  }

  function findGrammarLesson(lessonId) {
    return state.grammar.lessons.find(function (l) { return l.id === lessonId; }) || null;
  }

  function getGrammarIndex(lessonId) {
    return state.grammar.lessons.findIndex(function (l) { return l.id === lessonId; });
  }

  function getHardWords() {
    return state.progress.hardWords.map(findWord).filter(Boolean);
  }

  function getDeck(deckId) {
    if (deckId === REVIEW_ID) {
      return {
        id: REVIEW_ID,
        title: 'Ôn từ khó',
        isReview: true,
        words: getHardWords()
      };
    }
    const lesson = findLesson(deckId);
    return lesson ? Object.assign({ isReview: false }, lesson) : null;
  }

  function countLearned(words) {
    return words.filter(function (w) {
      return state.progress.learnedWords.includes(w.id);
    }).length;
  }

  function getPosition(deckId, length) {
    const pos = state.progress.positions[deckId] || 0;
    return Math.min(Math.max(pos, 0), Math.max(length - 1, 0));
  }

  function shuffleArray(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = copy[i];
      copy[i] = copy[j];
      copy[j] = temp;
    }
    return copy;
  }

  function normalizeAnswer(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9 ]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeGrammarAnswer(value) {
    return String(value || '')
      .replace(/[’‘`]/g, "'")
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/[.!?]+$/, '')
      .trim();
  }

  /* ---------- Điều hướng bằng hash ---------- */

  function parseHash() {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean).map(decodeURIComponent);
    if (parts.length === 0) {
      return { name: 'home' };
    }
    if (parts[0] === 'tu-vung') {
      return { name: 'vocab' };
    }
    if (parts[0] === 'hoc' && parts[1]) {
      return { name: 'flashcard', deckId: parts[1] };
    }
    if (parts[0] === 'kiem-tra' && parts[1]) {
      return { name: 'quiz', deckId: parts[1] };
    }
    if (parts[0] === 'tong-ket' && parts[1]) {
      return { name: 'summary', deckId: parts[1] };
    }
    if (parts[0] === 'ngu-phap') {
      if (!parts[1]) return { name: 'grammar-list' };
      if (parts[2] === 'luyen-tap') return { name: 'grammar-practice', lessonId: parts[1] };
      if (parts[2] === 'ket-qua') return { name: 'grammar-summary', lessonId: parts[1] };
      return { name: 'grammar-lesson', lessonId: parts[1] };
    }
    return { name: 'home' };
  }

  function hashFor(name, id) {
    if (name === 'vocab') return '#/tu-vung';
    if (name === 'flashcard') return '#/hoc/' + encodeURIComponent(id);
    if (name === 'quiz') return '#/kiem-tra/' + encodeURIComponent(id);
    if (name === 'summary') return '#/tong-ket/' + encodeURIComponent(id);
    if (name === 'grammar-list') return '#/ngu-phap';
    if (name === 'grammar-lesson') return '#/ngu-phap/' + encodeURIComponent(id);
    if (name === 'grammar-practice') return '#/ngu-phap/' + encodeURIComponent(id) + '/luyen-tap';
    if (name === 'grammar-summary') return '#/ngu-phap/' + encodeURIComponent(id) + '/ket-qua';
    return '#/';
  }

  function go(name, id, replace) {
    const target = hashFor(name, id);
    if (location.hash === target) {
      applyRoute();
      return;
    }
    if (replace) {
      history.replaceState(null, '', target);
      applyRoute();
    } else {
      location.hash = target;
    }
  }

  function applyRoute() {
    if (!state.lessons.length) {
      return;
    }
    const route = parseHash();
    state.route = route;

    if (route.name === 'home') {
      showView('home', { focus: true });
      return;
    }
    if (route.name === 'vocab') {
      showView('vocab', { focus: true });
      return;
    }
    if (route.name === 'grammar-list') {
      showView('grammar-list', { focus: true });
      return;
    }
    if (route.name === 'grammar-lesson' || route.name === 'grammar-practice' || route.name === 'grammar-summary') {
      const gLesson = findGrammarLesson(route.lessonId);
      if (!gLesson) {
        go('grammar-list', null, true);
        return;
      }
      state.grammarLesson = gLesson;
      state.progress = window.AppStorage.setCurrentGrammar(state.progress, gLesson.id);
      if (route.name === 'grammar-lesson') {
        showView('grammar-lesson', { focus: true });
      } else if (route.name === 'grammar-practice') {
        if (!state.grammarPractice || state.grammarPractice.lessonId !== gLesson.id || state.grammarPractice.finished) {
          startGrammarPractice(gLesson);
        } else {
          showView('grammar-practice', { focus: true });
        }
      } else {
        showView('grammar-summary', { focus: true });
      }
      return;
    }

    const deck = getDeck(route.deckId);
    if (!deck || (deck.isReview && deck.words.length === 0)) {
      go('vocab', null, true);
      return;
    }
    state.deck = deck;

    if (route.name === 'flashcard') {
      showView('flashcard', { focus: true });
    } else if (route.name === 'quiz') {
      if (!state.quiz || state.quiz.deckId !== deck.id || state.quiz.finished) {
        startQuiz(deck);
      } else {
        showView('quiz', { focus: true });
      }
    } else if (route.name === 'summary') {
      showView('summary', { focus: true });
    }
  }

  /* ---------- Hiển thị chung ---------- */

  function updateProgressBar(current, total) {
    const safeTotal = Math.max(total, 1);
    const safeCurrent = Math.min(Math.max(current, 0), safeTotal);
    els.lessonProgress.max = safeTotal;
    els.lessonProgress.value = safeCurrent;
    els.headerCounter.textContent = total > 0 ? safeCurrent + ' / ' + safeTotal : '';
  }

  function resetAudioButtonStates() {
    els.btnCardSpeaker.classList.remove('is-speaking');
    els.btnExampleSpeaker.classList.remove('is-speaking');
    els.btnListen.classList.remove('is-active');
    els.btnQuizSpeaker.classList.remove('is-speaking');
    els.btnQuizListenBig.classList.remove('is-speaking');
    document.querySelectorAll('.speaker-btn.is-speaking').forEach(function (btn) {
      btn.classList.remove('is-speaking');
    });
  }

  function clearFeedback(container) {
    container.hidden = true;
    container.className = 'feedback-banner';
    container.replaceChildren();
  }

  function showFeedback(container, variant, message, action) {
    container.className = 'feedback-banner is-' + variant;
    const textEl = document.createElement('p');
    textEl.className = 'feedback-text';
    textEl.textContent = message;

    const nodes = [textEl];
    if (action && action.label && typeof action.onClick === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'feedback-action-btn';
      btn.textContent = action.label;
      btn.addEventListener('click', action.onClick);
      nodes.push(btn);
    }

    container.replaceChildren.apply(container, nodes);
    container.hidden = false;
  }

  function showView(viewName, options) {
    const opts = options || {};
    window.AppSpeech.stopAll();
    resetAudioButtonStates();
    state.view = viewName;

    els.viewHome.hidden = viewName !== 'home';
    els.viewVocab.hidden = viewName !== 'vocab';
    els.viewFlashcard.hidden = viewName !== 'flashcard';
    els.viewQuiz.hidden = viewName !== 'quiz';
    els.viewSummary.hidden = viewName !== 'summary';
    els.viewGrammarList.hidden = viewName !== 'grammar-list';
    els.viewGrammarLesson.hidden = viewName !== 'grammar-lesson';
    els.viewGrammarPractice.hidden = viewName !== 'grammar-practice';
    els.viewGrammarSummary.hidden = viewName !== 'grammar-summary';
    els.viewError.hidden = viewName !== 'error';
    els.flashcardActions.hidden = viewName !== 'flashcard';

    const showBar = viewName === 'flashcard' || viewName === 'quiz' || viewName === 'summary' || viewName === 'grammar-practice';
    els.progressWrap.hidden = !showBar;

    if (viewName === 'home') {
      els.btnNavToggle.textContent = 'Tiếng Anh 9';
      els.btnNavToggle.disabled = true;
      els.headerLessonTitle.textContent = 'Global Success';
      els.headerCounter.textContent = '';
      document.title = 'Tiếng Anh 9 · Global Success | Ngữ pháp & Từ vựng';
      renderHome();
      if (opts.focus) $('home-heading').focus({ preventScroll: true });
    } else {
      els.btnNavToggle.disabled = false;
    }

    if (viewName === 'vocab') {
      els.btnNavToggle.textContent = '← Trang chủ';
      els.headerLessonTitle.textContent = 'Từ vựng';
      els.headerCounter.textContent = '';
      document.title = 'Từ vựng Tiếng Anh 9 | Global Success';
      renderVocabList();
      if (opts.focus) $('vocab-heading').focus({ preventScroll: true });
    } else if (viewName === 'flashcard') {
      els.btnNavToggle.textContent = '← Từ vựng';
      document.title = state.deck.title + ' | Tiếng Anh 9';
      state.revealed = false;
      renderFlashcard();
      if (opts.focus) els.cardWord.focus({ preventScroll: true });
    } else if (viewName === 'quiz') {
      els.btnNavToggle.textContent = '← Thoát';
      document.title = 'Kiểm tra: ' + state.deck.title + ' | Tiếng Anh 9';
      renderQuizQuestion();
      if (opts.focus) els.quizHeading.focus({ preventScroll: true });
    } else if (viewName === 'summary') {
      els.btnNavToggle.textContent = '← Từ vựng';
      document.title = 'Tổng kết: ' + state.deck.title + ' | Tiếng Anh 9';
      renderSummary();
      if (opts.focus) els.summaryHeading.focus({ preventScroll: true });
    } else if (viewName === 'grammar-list') {
      els.btnNavToggle.textContent = '← Trang chủ';
      els.headerLessonTitle.textContent = 'Ngữ pháp';
      els.headerCounter.textContent = '';
      document.title = 'Ngữ pháp Tiếng Anh 9 | Global Success';
      renderGrammarList();
      if (opts.focus) $('grammar-list-heading').focus({ preventScroll: true });
    } else if (viewName === 'grammar-lesson') {
      els.btnNavToggle.textContent = '← Ngữ pháp';
      els.headerLessonTitle.textContent = state.grammarLesson.badge;
      els.headerCounter.textContent = '';
      document.title = state.grammarLesson.title + ' | Ngữ pháp Tiếng Anh 9';
      renderGrammarLesson();
      if (opts.focus) els.grammarLessonTitle.focus({ preventScroll: true });
    } else if (viewName === 'grammar-practice') {
      els.btnNavToggle.textContent = '← Thoát';
      els.headerLessonTitle.textContent = state.grammarLesson.badge;
      document.title = 'Bài tập: ' + state.grammarLesson.title + ' | Tiếng Anh 9';
      renderGrammarQuestion();
      if (opts.focus) els.gpHeading.focus({ preventScroll: true });
    } else if (viewName === 'grammar-summary') {
      els.btnNavToggle.textContent = '← Ngữ pháp';
      els.headerLessonTitle.textContent = state.grammarLesson.badge;
      els.headerCounter.textContent = '';
      document.title = 'Kết quả: ' + state.grammarLesson.title + ' | Tiếng Anh 9';
      renderGrammarSummary();
      if (opts.focus) els.gsHeading.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }

  /* ---------- Trang chủ (2 mục Ngữ pháp & Từ vựng) ---------- */

  function renderHome() {
    const totalGrammar = state.grammar.lessons.length;
    const doneGrammar = state.grammar.lessons.filter(function (l) {
      return state.progress.grammarCompleted.includes(l.id);
    }).length;
    els.homeGrammarBadge.textContent = doneGrammar + ' / ' + totalGrammar + ' bài';
    els.homeGrammarProgress.max = Math.max(totalGrammar, 1);
    els.homeGrammarProgress.value = doneGrammar;

    const allWords = getAllWords();
    const learned = countLearned(allWords);
    els.homeVocabBadge.textContent = learned + ' / ' + allWords.length + ' từ';
    els.homeVocabProgress.max = Math.max(allWords.length, 1);
    els.homeVocabProgress.value = learned;
  }

  /* ---------- Danh sách Từ vựng ---------- */

  function renderVocabList() {
    const allWords = getAllWords();
    const learned = countLearned(allWords);
    els.vocabOverallCount.textContent = learned + ' / ' + allWords.length + ' từ vựng';
    els.vocabOverallProgress.max = Math.max(allWords.length, 1);
    els.vocabOverallProgress.value = learned;

    const doneLessons = state.lessons.filter(function (l) {
      return countLearned(l.words) === l.words.length;
    }).length;
    const hardCount = getHardWords().length;
    els.vocabOverallExtra.textContent =
      'Đã học xong ' + doneLessons + ' / ' + state.lessons.length + ' bài · ' + hardCount + ' từ khó cần ôn';

    const current = findLesson(state.progress.currentLessonId) || state.lessons[0];
    els.btnVocabContinue.textContent = learned > 0 ? 'Học tiếp: ' + current.title : 'Bắt đầu học: ' + current.title;
    els.btnVocabContinue.dataset.lessonId = current.id;
    els.btnVocabReview.disabled = hardCount === 0;
    els.btnVocabReview.textContent = hardCount ? '★ Ôn từ khó (' + hardCount + ')' : '★ Chưa có từ khó';

    const items = state.lessons.map(function (lesson) {
      const li = document.createElement('li');
      li.className = 'lesson-tile' + (lesson.id === current.id ? ' is-current' : '');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lesson-tile-btn';
      btn.dataset.lessonId = lesson.id;

      const img = document.createElement('img');
      img.className = 'lesson-tile-img';
      img.src = lesson.cover || lesson.words[0].image;
      img.alt = '';
      img.width = 640;
      img.height = 400;
      img.loading = 'lazy';
      img.decoding = 'async';

      const body = document.createElement('span');
      body.className = 'lesson-tile-body';

      const title = document.createElement('span');
      title.className = 'lesson-tile-title';
      title.textContent = lesson.title;
      const sub = document.createElement('span');
      sub.className = 'lesson-tile-sub';
      sub.textContent = lesson.titleVi || lesson.subtitle || '';

      const learnedCount = countLearned(lesson.words);
      const meta = document.createElement('span');
      meta.className = 'lesson-tile-meta';
      const badge = document.createElement('span');
      badge.className = 'status-badge' + (learnedCount === lesson.words.length ? ' is-learned' : '');
      badge.textContent = learnedCount === lesson.words.length
        ? '✓ Hoàn thành'
        : learnedCount + ' / ' + lesson.words.length + ' từ';
      meta.appendChild(badge);

      const score = state.progress.quizScores[lesson.id];
      const scoreEl = document.createElement('span');
      scoreEl.className = 'lesson-tile-score';
      scoreEl.textContent = score ? 'Điểm cao nhất: ' + score.score + ' / ' + score.total : 'Chưa kiểm tra';

      const bar = document.createElement('progress');
      bar.className = 'lesson-progress lesson-progress--small';
      bar.max = lesson.words.length;
      bar.value = learnedCount;
      bar.setAttribute('aria-label', 'Tiến độ ' + lesson.title);

      body.append(title, sub, meta, scoreEl, bar);
      btn.append(img, body);
      btn.setAttribute('aria-label', lesson.title + ', ' + (lesson.titleVi || '') + ', đã học ' + learnedCount + ' / ' + lesson.words.length + ' từ');
      li.appendChild(btn);
      return li;
    });
    els.homeLessonGrid.replaceChildren.apply(els.homeLessonGrid, items);
  }

  /* ---------- Thẻ từ vựng ---------- */

  function getDeckWord() {
    const deck = state.deck;
    if (!deck || !deck.words.length) return null;
    return deck.words[getPosition(deck.id, deck.words.length)];
  }

  function triggerCardAnimation() {
    els.flashcard.classList.remove('is-entering');
    void els.flashcard.offsetWidth;
    els.flashcard.classList.add('is-entering');
  }

  function applySlowModeUI() {
    els.btnSlowMode.setAttribute('aria-pressed', String(state.progress.settings.slowMode));
  }

  function renderMeaning() {
    const hidden = state.progress.settings.hideMeaning && !state.revealed;
    els.cardMeaning.classList.toggle('is-covered', hidden);
    els.btnRevealMeaning.hidden = !hidden;
    els.cardExampleVi.classList.toggle('is-covered', hidden);
    els.btnHideMeaning.setAttribute('aria-pressed', String(state.progress.settings.hideMeaning));
    els.btnHideMeaning.textContent = state.progress.settings.hideMeaning ? 'Hiện nghĩa luôn' : 'Ẩn nghĩa để tự nhớ';
  }

  function renderFlashcard() {
    const deck = state.deck;
    const word = getDeckWord();
    if (!deck || !word) {
      return;
    }
    const total = deck.words.length;
    const index = getPosition(deck.id, total);
    const isLearned = state.progress.learnedWords.includes(word.id);
    const isHard = state.progress.hardWords.includes(word.id);

    els.headerLessonTitle.textContent = deck.title;
    updateProgressBar(index + 1, total);

    els.cardImage.src = word.image;
    els.cardImage.alt = word.imageAlt || '';
    els.cardWord.textContent = word.word;
    els.btnCardSpeaker.setAttribute('aria-label', 'Nghe phát âm từ ' + word.word);
    els.cardPhonetic.textContent = word.phonetic || '';
    els.cardMeaning.textContent = word.vietnamese;
    els.cardExampleEn.textContent = word.exampleEn || '';
    els.cardExampleVi.textContent = word.exampleVi || '';
    els.cardExampleDetails.open = false;
    els.cardExampleDetails.hidden = !word.exampleEn;

    els.cardLearnedBadge.textContent = isLearned ? '✓ Đã học' : 'Từ mới';
    els.cardLearnedBadge.classList.toggle('is-learned', isLearned);

    els.btnHard.setAttribute('aria-pressed', String(isHard));
    els.btnHard.textContent = isHard ? '★ Từ khó' : '☆ Từ khó';
    applySlowModeUI();
    renderMeaning();

    els.btnPrev.disabled = index <= 0;
    els.btnNext.querySelector('span').textContent = index === total - 1 ? 'Hoàn thành' : 'Tiếp theo';
    els.btnStartQuizInline.textContent = deck.isReview ? 'Kiểm tra từ khó →' : 'Kiểm tra →';
    clearFeedback(els.speechFeedback);
    triggerCardAnimation();
  }

  function speakText(text, activeBtn, secondaryBtn, feedbackTarget) {
    window.AppSpeech.stopListening();

    const result = window.AppSpeech.speakWord(text, {
      slow: state.progress.settings.slowMode,
      onStart: function () {
        if (activeBtn) activeBtn.classList.add('is-speaking');
        if (secondaryBtn) secondaryBtn.classList.add('is-active');
      },
      onEnd: function () {
        if (activeBtn) activeBtn.classList.remove('is-speaking');
        if (secondaryBtn) secondaryBtn.classList.remove('is-active');
      },
      onError: function (message) {
        if (activeBtn) activeBtn.classList.remove('is-speaking');
        if (secondaryBtn) secondaryBtn.classList.remove('is-active');
        if (feedbackTarget) showFeedback(feedbackTarget, 'info', message);
      }
    });

    if (!result.supported && feedbackTarget) {
      showFeedback(feedbackTarget, 'info', result.message);
    }
  }

  function handleListen() {
    const word = getDeckWord();
    if (!word) return;
    clearFeedback(els.speechFeedback);
    speakText(word.word, els.btnCardSpeaker, els.btnListen, els.speechFeedback);
  }

  function handleListenExample() {
    const word = getDeckWord();
    if (!word || !word.exampleEn) return;
    speakText(word.exampleEn, els.btnExampleSpeaker, null, els.speechFeedback);
  }

  function markCurrentWordLearnedUI() {
    const word = getDeckWord();
    if (!word) return;
    state.progress = window.AppStorage.markWordLearned(state.progress, word.id);
    els.cardLearnedBadge.textContent = '✓ Đã học';
    els.cardLearnedBadge.classList.add('is-learned');
  }

  function handleNextCard() {
    const deck = state.deck;
    const word = getDeckWord();
    if (!deck || !word) return;

    state.progress = window.AppStorage.markWordLearned(state.progress, word.id);
    const index = getPosition(deck.id, deck.words.length);

    if (index < deck.words.length - 1) {
      state.progress = window.AppStorage.setPosition(state.progress, deck.id, index + 1);
      state.revealed = false;
      window.AppSpeech.stopAll();
      resetAudioButtonStates();
      renderFlashcard();
    } else {
      if (!deck.isReview) {
        state.progress = window.AppStorage.markLessonCompleted(state.progress, deck.id);
      }
      if (!deck.isReview) trackEvent('lesson_complete', deck, {});
      go('summary', deck.id);
    }
  }

  function handlePrevCard() {
    const deck = state.deck;
    if (!deck) return;
    const index = getPosition(deck.id, deck.words.length);
    if (index <= 0) return;
    state.progress = window.AppStorage.setPosition(state.progress, deck.id, index - 1);
    state.revealed = false;
    window.AppSpeech.stopAll();
    resetAudioButtonStates();
    renderFlashcard();
  }

  function setupSwipe() {
    let startX = 0;
    let startY = 0;
    let tracking = false;
    const card = els.flashcard;
    card.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      tracking = true;
    }, { passive: true });
    card.addEventListener('touchend', function (e) {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (dx < 0) handleNextCard();
      else handlePrevCard();
    }, { passive: true });
  }

  function handleKeydown(e) {
    if (state.view !== 'flashcard') return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (els.resetDialog.open) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNextCard();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrevCard();
    }
  }

  /* ---------- Kiểm tra ---------- */

  function pickDistractors(target, pool, count, key) {
    const seen = new Set([String(target[key]).toLowerCase()]);
    const result = [];
    const candidates = shuffleArray(pool.filter(function (w) { return w.id !== target.id; }))
      .concat(shuffleArray(getAllWords().filter(function (w) { return w.id !== target.id; })));
    for (let i = 0; i < candidates.length && result.length < count; i += 1) {
      const k = String(candidates[i][key]).toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        result.push(candidates[i]);
      }
    }
    return result;
  }

  function buildQuizQuestions(deck) {
    const words = shuffleArray(deck.words);
    const questions = words.map(function (word, i) {
      return { type: TYPE_CYCLE[i % TYPE_CYCLE.length], target: word };
    });
    if (deck.words.length >= 2) {
      const pairCount = Math.min(4, deck.words.length);
      questions.push({ type: 'match', pairs: shuffleArray(deck.words).slice(0, pairCount) });
    }
    return questions;
  }

  function startQuiz(deck) {
    state.quiz = {
      deckId: deck.id,
      questions: buildQuizQuestions(deck),
      currentIndex: 0,
      score: 0,
      total: 0,
      answered: false,
      wrong: [],
      finished: false
    };
    state.quiz.total = state.quiz.questions.reduce(function (sum, q) {
      return sum + (q.type === 'match' ? q.pairs.length : 1);
    }, 0);
    showView('quiz', { focus: true });
  }

  function recordWrong(word, type, yourAnswer) {
    state.quiz.wrong.push({
      wordId: word.id,
      word: word.word,
      vietnamese: word.vietnamese,
      type: TYPE_INFO[type].badge,
      yourAnswer: yourAnswer || '(bỏ trống)'
    });
    state.progress = window.AppStorage.addHardWord(state.progress, word.id);
  }

  function renderQuizQuestion() {
    const quiz = state.quiz;
    const deck = state.deck;
    if (!quiz || !deck) return;

    const question = quiz.questions[quiz.currentIndex];
    const total = quiz.questions.length;
    quiz.answered = false;

    els.headerLessonTitle.textContent = deck.isReview ? 'Ôn từ khó' : deck.title;
    els.quizCounter.textContent = 'Câu ' + (quiz.currentIndex + 1) + ' / ' + total;
    updateProgressBar(quiz.currentIndex + 1, total);

    els.quizTypeBadge.textContent = TYPE_INFO[question.type].badge;
    els.quizPromptLabel.textContent = TYPE_INFO[question.type].prompt;

    els.quizImageWrap.hidden = true;
    els.quizWordRow.hidden = true;
    els.quizPhonetic.hidden = true;
    els.btnQuizListenBig.hidden = true;
    els.quizListenFallback.hidden = true;
    els.quizOptions.hidden = true;
    els.quizTypeForm.hidden = true;
    els.quizMatch.hidden = true;
    els.quizMatchStatus.hidden = true;
    els.quizOptions.replaceChildren();
    clearFeedback(els.quizFeedback);
    els.btnQuizNext.hidden = true;
    els.btnQuizNext.textContent = quiz.currentIndex === total - 1 ? 'Xem kết quả' : 'Câu tiếp theo';

    if (question.type === 'match') {
      renderMatchQuestion(question);
      return;
    }

    const word = question.target;
    if (question.type === 'en-vi') {
      els.quizWordRow.hidden = false;
      els.quizPhonetic.hidden = false;
      els.quizWord.textContent = word.word;
      els.quizWord.lang = 'en';
      els.quizPhonetic.textContent = word.phonetic || '';
      els.btnQuizSpeaker.setAttribute('aria-label', 'Nghe phát âm từ ' + word.word);
      renderOptions(question, 'vietnamese', false);
    } else if (question.type === 'vi-en') {
      els.quizWordRow.hidden = false;
      els.quizWord.textContent = word.vietnamese;
      els.quizWord.lang = 'vi';
      els.btnQuizSpeaker.hidden = true;
      renderOptions(question, 'word', true);
    } else if (question.type === 'listen') {
      els.btnQuizListenBig.hidden = false;
      if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance === 'undefined') {
        // Không có giọng đọc: hiện từ để em vẫn làm được câu này.
        els.quizListenFallback.textContent = word.word;
        els.quizListenFallback.hidden = false;
        els.quizPromptLabel.textContent = 'Chọn từ tiếng Anh giống với từ bên dưới';
      }
      renderOptions(question, 'word', true);
      window.setTimeout(function () {
        if (state.view === 'quiz' && state.quiz === quiz && quiz.questions[quiz.currentIndex] === question) {
          speakText(word.word, els.btnQuizListenBig, null, els.quizFeedback);
        }
      }, 350);
    } else if (question.type === 'image') {
      els.quizImageWrap.hidden = false;
      els.quizImage.src = word.image;
      els.quizImage.alt = 'Hình ảnh minh họa cho một từ vựng';
      renderOptions(question, 'word', true);
    } else if (question.type === 'type') {
      els.quizWordRow.hidden = false;
      els.quizWord.textContent = word.vietnamese;
      els.quizWord.lang = 'vi';
      els.btnQuizSpeaker.hidden = true;
      els.quizImageWrap.hidden = false;
      els.quizImage.src = word.image;
      els.quizImage.alt = 'Hình ảnh gợi ý cho từ cần gõ';
      els.quizTypeForm.hidden = false;
      els.quizTypeInput.value = '';
      els.quizTypeInput.disabled = false;
      els.btnQuizCheck.disabled = false;
    }
    if (question.type === 'en-vi') {
      els.btnQuizSpeaker.hidden = false;
    }
  }

  function renderOptions(question, key, englishOptions) {
    const word = question.target;
    const options = shuffleArray([word].concat(pickDistractors(word, state.deck.words, 3, key)));
    question.options = options;
    const buttons = options.map(function (opt) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-option-btn';
      btn.dataset.wordId = opt.id;
      const label = document.createElement('span');
      label.textContent = opt[key];
      if (englishOptions) label.lang = 'en';
      const mark = document.createElement('span');
      mark.setAttribute('aria-hidden', 'true');
      btn.append(label, mark);
      btn.addEventListener('click', function () {
        handleQuizChoice(opt, btn);
      });
      return btn;
    });
    els.quizOptions.replaceChildren.apply(els.quizOptions, buttons);
    els.quizOptions.hidden = false;
  }

  function finishQuestion() {
    state.quiz.answered = true;
    els.btnQuizNext.hidden = false;
    els.btnQuizNext.focus({ preventScroll: true });
  }

  function handleQuizChoice(opt, clickedButton) {
    const quiz = state.quiz;
    if (!quiz || quiz.answered) return;
    const question = quiz.questions[quiz.currentIndex];
    const word = question.target;
    const isCorrect = opt.id === word.id;
    const key = question.type === 'en-vi' ? 'vietnamese' : 'word';

    if (isCorrect) {
      quiz.score += 1;
      state.progress = window.AppStorage.markWordLearned(state.progress, word.id);
    } else {
      recordWrong(word, question.type, opt[key]);
    }

    els.quizOptions.querySelectorAll('.quiz-option-btn').forEach(function (btn) {
      btn.disabled = true;
      const mark = btn.lastElementChild;
      if (btn.dataset.wordId === word.id) {
        btn.classList.add('is-correct');
        mark.textContent = '✓';
      } else if (btn === clickedButton && !isCorrect) {
        btn.classList.add('is-wrong');
        mark.textContent = '✕';
      }
    });

    if (isCorrect) {
      showFeedback(els.quizFeedback, 'success', '✓ Chính xác! "' + word.word + '" nghĩa là "' + word.vietnamese + '".');
    } else {
      showFeedback(els.quizFeedback, 'error', '✕ Chưa đúng. Đáp án đúng là "' + word.word + '" (' + word.vietnamese + ').');
    }
    if (question.type === 'listen' || question.type === 'image' || question.type === 'vi-en') {
      speakText(word.word, null, null, null);
    }
    finishQuestion();
  }

  function handleTypeSubmit(e) {
    e.preventDefault();
    const quiz = state.quiz;
    if (!quiz || quiz.answered) return;
    const question = quiz.questions[quiz.currentIndex];
    const word = question.target;
    const typed = els.quizTypeInput.value;
    const isCorrect = normalizeAnswer(typed) === normalizeAnswer(word.word);

    els.quizTypeInput.disabled = true;
    els.btnQuizCheck.disabled = true;
    els.quizTypeInput.classList.toggle('is-correct', isCorrect);
    els.quizTypeInput.classList.toggle('is-wrong', !isCorrect);

    if (isCorrect) {
      quiz.score += 1;
      state.progress = window.AppStorage.markWordLearned(state.progress, word.id);
      showFeedback(els.quizFeedback, 'success', '✓ Chính xác! "' + word.word + '" ' + (word.phonetic || '') + '.');
    } else {
      recordWrong(word, 'type', typed.trim());
      showFeedback(els.quizFeedback, 'error', '✕ Chưa đúng. Đáp án đúng là "' + word.word + '" ' + (word.phonetic || '') + '.');
    }
    speakText(word.word, null, null, null);
    finishQuestion();
  }

  function renderMatchQuestion(question) {
    const pairs = question.pairs;
    question.matched = 0;
    question.mistakes = {};
    question.selectedLeft = null;
    question.done = 0;

    const left = shuffleArray(pairs).map(function (w) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'match-btn match-btn--en';
      btn.lang = 'en';
      btn.dataset.wordId = w.id;
      btn.textContent = w.word;
      btn.addEventListener('click', function () { handleMatchLeft(question, w.id, btn); });
      return btn;
    });
    const right = shuffleArray(pairs).map(function (w) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'match-btn';
      btn.dataset.wordId = w.id;
      btn.textContent = w.vietnamese;
      btn.addEventListener('click', function () { handleMatchRight(question, w.id, btn); });
      return btn;
    });
    els.matchLeft.replaceChildren.apply(els.matchLeft, left);
    els.matchRight.replaceChildren.apply(els.matchRight, right);
    els.quizMatch.hidden = false;
    els.quizMatchStatus.hidden = false;
    els.quizMatchStatus.textContent = 'Đã ghép 0 / ' + pairs.length + ' cặp';
  }

  function handleMatchLeft(question, wordId, btn) {
    if (btn.disabled) return;
    els.matchLeft.querySelectorAll('.match-btn').forEach(function (b) { b.classList.remove('is-selected'); });
    btn.classList.add('is-selected');
    question.selectedLeft = wordId;
  }

  function handleMatchRight(question, wordId, btn) {
    if (btn.disabled || !question.selectedLeft) return;
    const leftId = question.selectedLeft;
    const leftBtn = els.matchLeft.querySelector('[data-word-id="' + leftId + '"]');
    if (leftId === wordId) {
      leftBtn.disabled = true;
      btn.disabled = true;
      leftBtn.classList.remove('is-selected');
      leftBtn.classList.add('is-correct');
      btn.classList.add('is-correct');
      question.selectedLeft = null;
      question.done += 1;
      if (!question.mistakes[leftId]) {
        question.matched += 1;
        state.quiz.score += 1;
        state.progress = window.AppStorage.markWordLearned(state.progress, leftId);
      }
    } else {
      question.mistakes[leftId] = true;
      btn.classList.add('is-wrong');
      leftBtn.classList.add('is-wrong');
      window.setTimeout(function () {
        btn.classList.remove('is-wrong');
        leftBtn.classList.remove('is-wrong');
      }, 600);
    }
    els.quizMatchStatus.textContent = 'Đã ghép ' + question.done + ' / ' + question.pairs.length + ' cặp';

    if (question.done === question.pairs.length) {
      question.pairs.forEach(function (w) {
        if (question.mistakes[w.id]) {
          recordWrong(w, 'match', 'ghép sai');
        }
      });
      const wrongCount = question.pairs.length - question.matched;
      if (wrongCount === 0) {
        showFeedback(els.quizFeedback, 'success', '✓ Tuyệt vời! Em đã ghép đúng tất cả ' + question.pairs.length + ' cặp ngay lần đầu.');
      } else {
        showFeedback(els.quizFeedback, 'error', 'Em đã ghép xong. Có ' + wrongCount + ' cặp bị ghép sai trước khi đúng.');
      }
      finishQuestion();
    }
  }

  function handleQuizNext() {
    const quiz = state.quiz;
    if (!quiz || !quiz.answered) return;
    if (quiz.currentIndex < quiz.questions.length - 1) {
      quiz.currentIndex += 1;
      renderQuizQuestion();
      window.scrollTo(0, 0);
    } else {
      quiz.finished = true;
      state.progress = window.AppStorage.saveQuizResult(state.progress, quiz.deckId, quiz.score, quiz.total, quiz.wrong);
      if (!state.deck.isReview) {
        state.progress = window.AppStorage.markLessonCompleted(state.progress, quiz.deckId);
      }
      trackEvent('quiz_complete', state.deck, {
        score: quiz.score,
        total: quiz.total,
        wrongWords: uniqueWrongWords(quiz.wrong),
        quizTypes: quiz.questions.map(function (q) { return TYPE_INFO[q.type].badge; })
      });
      go('summary', quiz.deckId, true);
    }
  }


  /* ---------- Tổng kết từ vựng ---------- */

  function renderSummary() {
    const deck = state.deck;
    if (!deck) return;
    const learnedCount = countLearned(deck.words);
    const totalWords = deck.words.length;
    const savedScore = state.progress.quizScores[deck.id];
    const idx = getLessonIndex(deck.id);
    const nextLesson = deck.isReview ? null : state.lessons[idx + 1];

    els.headerLessonTitle.textContent = deck.title;
    updateProgressBar(totalWords, totalWords);

    els.summaryHeading.textContent = deck.isReview ? 'Hoàn thành phần ôn từ khó!' : 'Hoàn thành bài học!';
    els.summarySubtitle.textContent = 'Làm tốt lắm! Em đã hoàn thành "' + deck.title + '".';
    els.summaryLearned.textContent = learnedCount + ' / ' + totalWords;
    els.summaryScore.textContent = savedScore ? savedScore.score + ' / ' + savedScore.total : 'Chưa làm';

    els.btnSummaryNextLesson.hidden = !nextLesson;
    els.btnSummaryNextLesson.dataset.lessonId = nextLesson ? nextLesson.id : '';
    els.btnSummaryQuiz.textContent = savedScore ? 'Làm lại kiểm tra' : 'Làm bài kiểm tra';

    const last = state.progress.lastQuiz;
    const list = els.summaryReviewList;
    list.replaceChildren();
    if (last && last.lessonId === deck.id) {
      els.summaryScore.textContent = last.score + ' / ' + last.total + (savedScore && (savedScore.score !== last.score || savedScore.total !== last.total)
        ? ' (cao nhất: ' + savedScore.score + ' / ' + savedScore.total + ')' : '');
      els.summaryReview.hidden = false;
      if (!last.wrong.length) {
        const li = document.createElement('li');
        li.className = 'review-empty';
        li.textContent = '🎉 Em không sai câu nào. Tuyệt vời!';
        list.appendChild(li);
      } else {
        last.wrong.forEach(function (item) {
          const li = document.createElement('li');
          li.className = 'review-item';
          const word = findWord(item.wordId);

          const head = document.createElement('div');
          head.className = 'review-item-head';
          const w = document.createElement('span');
          w.className = 'review-word';
          w.lang = 'en';
          w.textContent = item.word;
          const speak = document.createElement('button');
          speak.type = 'button';
          speak.className = 'speaker-btn speaker-btn--small';
          speak.setAttribute('aria-label', 'Nghe phát âm từ ' + item.word);
          speak.textContent = '🔊';
          speak.addEventListener('click', function () { speakText(item.word, speak, null, null); });
          head.append(w, speak);

          const meaning = document.createElement('p');
          meaning.className = 'review-meaning';
          meaning.textContent = 'Nghĩa: ' + item.vietnamese + (word && word.phonetic ? ' · ' + word.phonetic : '');
          const detail = document.createElement('p');
          detail.className = 'review-detail';
          detail.textContent = item.type + ' · Em trả lời: ' + item.yourAnswer;
          li.append(head, meaning, detail);
          list.appendChild(li);
        });
        const note = document.createElement('li');
        note.className = 'review-note';
        note.textContent = 'Các từ sai đã được thêm vào mục "Ôn từ khó" trong phần Từ vựng.';
        list.appendChild(note);
      }
    } else {
      els.summaryReview.hidden = true;
    }
  }

  /* ---------- Ngữ pháp: Danh sách ---------- */

  function renderGrammarList() {
    const all = state.grammar.lessons;
    const done = all.filter(function (l) {
      return state.progress.grammarCompleted.includes(l.id);
    }).length;
    els.grammarOverallCount.textContent = done + ' / ' + all.length + ' bài đã xong';
    els.grammarOverallProgress.max = Math.max(all.length, 1);
    els.grammarOverallProgress.value = done;

    const foundationDone = all.filter(function (l) {
      return l.group === 'foundation' && state.progress.grammarCompleted.includes(l.id);
    }).length;
    const unitDone = done - foundationDone;
    els.grammarOverallExtra.textContent = 'Nền tảng: ' + foundationDone + ' / 12 bài · Unit 1–12: ' + unitDone + ' / 12 bài';

    const nextUndone = all.find(function (l) { return !state.progress.grammarCompleted.includes(l.id); });
    const current = findGrammarLesson(state.progress.currentGrammarId) || nextUndone || all[0];
    els.btnGrammarContinue.textContent = done > 0 ? 'Học tiếp: ' + current.badge + ' · ' + current.title : 'Bắt đầu: ' + current.badge + ' · ' + current.title;
    els.btnGrammarContinue.dataset.lessonId = current.id;

    const sections = state.grammar.groups.map(function (group) {
      const sec = document.createElement('section');
      sec.className = 'grammar-group-section';

      const head = document.createElement('div');
      head.className = 'grammar-group-header';
      const h2 = document.createElement('h2');
      h2.className = 'home-subheading';
      h2.textContent = group.title;
      const sub = document.createElement('p');
      sub.className = 'grammar-group-sub';
      sub.textContent = group.subtitle;
      head.append(h2, sub);

      const ul = document.createElement('ul');
      ul.className = 'grammar-list';
      ul.setAttribute('role', 'list');

      const groupLessons = all.filter(function (l) { return l.group === group.id; });
      groupLessons.forEach(function (lesson) {
        const li = document.createElement('li');
        li.className = 'grammar-tile' + (lesson.id === current.id ? ' is-current' : '');

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'grammar-tile-btn';
        btn.dataset.grammarId = lesson.id;

        const top = document.createElement('span');
        top.className = 'grammar-tile-top';
        const badge = document.createElement('span');
        badge.className = 'grammar-badge';
        badge.textContent = lesson.badge;

        const isDone = state.progress.grammarCompleted.includes(lesson.id);
        const status = document.createElement('span');
        status.className = 'status-badge' + (isDone ? ' is-learned' : '');
        status.textContent = isDone ? '✓ Đã xong' : 'Chưa học';
        top.append(badge, status);

        const title = document.createElement('span');
        title.className = 'grammar-tile-title';
        title.textContent = lesson.title;

        const desc = document.createElement('span');
        desc.className = 'grammar-tile-sub';
        desc.textContent = lesson.subtitle;

        const score = state.progress.grammarScores[lesson.id];
        const scoreEl = document.createElement('span');
        scoreEl.className = 'grammar-tile-score';
        scoreEl.textContent = score ? 'Điểm cao nhất: ' + score.score + ' / ' + score.total : lesson.exercises.length + ' câu bài tập';

        btn.append(top, title, desc, scoreEl);
        li.appendChild(btn);
        ul.appendChild(li);
      });

      sec.append(head, ul);
      return sec;
    });

    els.grammarGroupsContainer.replaceChildren.apply(els.grammarGroupsContainer, sections);
  }

  /* ---------- Ngữ pháp: Lý thuyết bài học ---------- */

  function renderGrammarLesson() {
    const lesson = state.grammarLesson;
    if (!lesson) return;
    const isDone = state.progress.grammarCompleted.includes(lesson.id);
    const saved = state.progress.grammarScores[lesson.id];

    els.grammarLessonBadge.textContent = lesson.badge;
    els.grammarLessonStatus.className = 'status-badge' + (isDone ? ' is-learned' : '');
    els.grammarLessonStatus.textContent = saved
      ? '✓ Cao nhất: ' + saved.score + ' / ' + saved.total
      : 'Chưa làm bài tập';

    els.grammarLessonTitle.textContent = lesson.title;
    els.grammarLessonSubtitle.textContent = lesson.subtitle;
    els.grammarLessonSummary.textContent = lesson.summary;

    const formulaNodes = lesson.formulas.map(function (f) {
      const wrap = document.createElement('div');
      wrap.className = 'formula-item';
      const dt = document.createElement('dt');
      dt.textContent = f.label;
      const dd = document.createElement('dd');
      dd.textContent = f.formula;
      wrap.append(dt, dd);
      return wrap;
    });
    els.grammarFormulaList.replaceChildren.apply(els.grammarFormulaList, formulaNodes);

    const exampleNodes = lesson.examples.map(function (ex) {
      const li = document.createElement('li');
      li.className = 'grammar-example-item';

      const textWrap = document.createElement('div');
      textWrap.className = 'grammar-example-text';
      const en = document.createElement('p');
      en.className = 'grammar-example-en';
      en.lang = 'en';
      en.textContent = ex.en;
      const vi = document.createElement('p');
      vi.className = 'grammar-example-vi';
      vi.textContent = ex.vi;
      textWrap.append(en, vi);

      const speakBtn = document.createElement('button');
      speakBtn.type = 'button';
      speakBtn.className = 'speaker-btn speaker-btn--small';
      speakBtn.setAttribute('aria-label', 'Nghe ví dụ: ' + ex.en);
      speakBtn.textContent = '🔊';
      speakBtn.addEventListener('click', function () {
        speakText(ex.en, speakBtn, null, null);
      });

      li.append(textWrap, speakBtn);
      return li;
    });
    els.grammarExampleList.replaceChildren.apply(els.grammarExampleList, exampleNodes);

    els.grammarMistakeWrong.textContent = lesson.commonMistake.wrong;
    els.grammarMistakeRight.textContent = lesson.commonMistake.right;
    els.grammarMistakeNote.textContent = lesson.commonMistake.note;

    els.btnStartGrammarPractice.textContent = 'Làm bài tập thực hành (' + lesson.exercises.length + ' câu)';

    const idx = getGrammarIndex(lesson.id);
    const prev = state.grammar.lessons[idx - 1];
    const next = state.grammar.lessons[idx + 1];
    els.btnGrammarPrev.disabled = !prev;
    els.btnGrammarPrev.dataset.lessonId = prev ? prev.id : '';
    els.btnGrammarNext.disabled = !next;
    els.btnGrammarNext.dataset.lessonId = next ? next.id : '';
  }

  /* ---------- Ngữ pháp: Luyện tập 4 dạng ---------- */

  function shuffleNonIdentical(tokens) {
    if (tokens.length <= 1) return tokens.slice();
    const original = tokens.join(' ');
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const candidate = shuffleArray(tokens);
      if (candidate.join(' ') !== original) return candidate;
    }
    return tokens.slice().reverse();
  }

  function startGrammarPractice(lesson) {
    state.grammarPractice = {
      lessonId: lesson.id,
      lesson: lesson,
      questions: lesson.exercises.slice(),
      currentIndex: 0,
      score: 0,
      answered: false,
      finished: false,
      wrong: [],
      reorderBank: [],
      reorderSelected: []
    };
    showView('grammar-practice', { focus: true });
  }

  function renderHighlightedSentence(container, sentence) {
    container.replaceChildren();
    const regex = /\[([^\]]+)\]/g;
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(sentence)) !== null) {
      if (match.index > lastIndex) {
        container.appendChild(document.createTextNode(sentence.slice(lastIndex, match.index)));
      }
      const mark = document.createElement('mark');
      mark.className = 'err-mark';
      mark.textContent = match[1];
      container.appendChild(mark);
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < sentence.length) {
      container.appendChild(document.createTextNode(sentence.slice(lastIndex)));
    }
  }

  function renderGrammarQuestion() {
    const gp = state.grammarPractice;
    if (!gp) return;
    const q = gp.questions[gp.currentIndex];
    const total = gp.questions.length;
    gp.answered = false;

    els.gpCounter.textContent = 'Câu ' + (gp.currentIndex + 1) + ' / ' + total;
    updateProgressBar(gp.currentIndex + 1, total);
    els.gpTypeBadge.textContent = GRAMMAR_TYPE_LABEL[q.type] || 'Bài tập';
    els.gpPrompt.textContent = q.prompt;

    clearFeedback(els.gpFeedback);
    els.btnGpNext.hidden = true;
    els.gpSentence.hidden = true;
    els.gpOptions.hidden = true;
    els.gpFillForm.hidden = true;
    els.gpReorder.hidden = true;

    if (q.type === 'mcq' || q.type === 'error') {
      if (q.type === 'error' && q.sentence) {
        renderHighlightedSentence(els.gpSentence, q.sentence);
        els.gpSentence.hidden = false;
      }
      const letters = ['A', 'B', 'C', 'D'];
      const buttons = q.options.map(function (opt, idx) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option-btn quiz-option-btn--row';
        btn.dataset.index = String(idx);
        const letter = document.createElement('span');
        letter.className = 'gp-option-letter';
        letter.textContent = letters[idx] || '';
        const txt = document.createElement('span');
        txt.lang = 'en';
        txt.textContent = opt;
        btn.append(letter, txt);
        btn.addEventListener('click', function () {
          handleGrammarChoice(q, idx, btn);
        });
        return btn;
      });
      els.gpOptions.replaceChildren.apply(els.gpOptions, buttons);
      els.gpOptions.hidden = false;
    } else if (q.type === 'fill') {
      els.gpFillInput.value = '';
      els.gpFillInput.disabled = false;
      els.btnGpFillCheck.disabled = false;
      els.gpFillForm.hidden = false;
      window.setTimeout(function () { els.gpFillInput.focus({ preventScroll: true }); }, 60);
    } else if (q.type === 'reorder') {
      gp.reorderBank = shuffleNonIdentical(q.tokens).map(function (word, idx) {
        return { id: idx, word: word, used: false };
      });
      gp.reorderSelected = [];
      els.btnGpReorderClear.disabled = false;
      els.gpReorder.hidden = false;
      renderReorderChips();
    }
  }

  function finishGrammarQuestion(isCorrect, userAnswer, correctAnswer, q) {
    const gp = state.grammarPractice;
    gp.answered = true;
    if (isCorrect) {
      gp.score += 1;
      showFeedback(els.gpFeedback, 'success', 'Chính xác! ' + q.explain);
    } else {
      gp.wrong.push({
        index: gp.currentIndex + 1,
        type: GRAMMAR_TYPE_LABEL[q.type] || q.type,
        prompt: q.type === 'error' && q.sentence ? q.sentence.replace(/[\[\]]/g, '') : q.prompt,
        yourAnswer: userAnswer,
        correctAnswer: correctAnswer,
        explain: q.explain
      });
      showFeedback(els.gpFeedback, 'error', 'Chưa đúng. Đáp án: ' + correctAnswer + '. ' + q.explain);
    }
    els.btnGpNext.textContent = gp.currentIndex < gp.questions.length - 1 ? 'Câu tiếp theo' : 'Xem kết quả';
    els.btnGpNext.hidden = false;
  }

  function handleGrammarChoice(q, chosenIdx, clickedBtn) {
    const gp = state.grammarPractice;
    if (!gp || gp.answered) return;
    const isCorrect = chosenIdx === q.answer;
    Array.from(els.gpOptions.querySelectorAll('button')).forEach(function (btn, idx) {
      btn.disabled = true;
      if (idx === q.answer) btn.classList.add('is-correct');
    });
    if (!isCorrect) clickedBtn.classList.add('is-wrong');
    finishGrammarQuestion(isCorrect, q.options[chosenIdx], q.options[q.answer], q);
  }

  function handleGrammarFillSubmit(e) {
    e.preventDefault();
    const gp = state.grammarPractice;
    if (!gp || gp.answered) return;
    const q = gp.questions[gp.currentIndex];
    const raw = els.gpFillInput.value.trim();
    if (!raw) {
      els.gpFillInput.focus();
      return;
    }
    const norm = normalizeGrammarAnswer(raw);
    const isCorrect = q.answers.some(function (ans) {
      return normalizeGrammarAnswer(ans) === norm;
    });
    els.gpFillInput.disabled = true;
    els.btnGpFillCheck.disabled = true;
    finishGrammarQuestion(isCorrect, raw, q.answers[0], q);
  }

  function renderReorderChips() {
    const gp = state.grammarPractice;
    if (!gp) return;
    const ansNodes = gp.reorderSelected.map(function (item, pos) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'word-chip word-chip--placed';
      btn.lang = 'en';
      btn.textContent = item.word;
      btn.disabled = gp.answered;
      btn.addEventListener('click', function () {
        if (gp.answered) return;
        gp.reorderSelected.splice(pos, 1);
        const bankItem = gp.reorderBank.find(function (b) { return b.id === item.id; });
        if (bankItem) bankItem.used = false;
        renderReorderChips();
      });
      return btn;
    });
    els.gpReorderAnswer.replaceChildren.apply(els.gpReorderAnswer, ansNodes);

    const bankNodes = gp.reorderBank.map(function (item) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'word-chip' + (item.used ? ' is-used' : '');
      btn.lang = 'en';
      btn.textContent = item.word;
      btn.disabled = item.used || gp.answered;
      btn.addEventListener('click', function () {
        if (gp.answered || item.used) return;
        item.used = true;
        gp.reorderSelected.push(item);
        renderReorderChips();
      });
      return btn;
    });
    els.gpReorderBank.replaceChildren.apply(els.gpReorderBank, bankNodes);

    els.btnGpReorderCheck.disabled = gp.answered || gp.reorderSelected.length !== gp.reorderBank.length;
    els.btnGpReorderClear.disabled = gp.answered || gp.reorderSelected.length === 0;
  }

  function handleGrammarReorderClear() {
    const gp = state.grammarPractice;
    if (!gp || gp.answered) return;
    gp.reorderSelected = [];
    gp.reorderBank.forEach(function (b) { b.used = false; });
    renderReorderChips();
  }

  function handleGrammarReorderCheck() {
    const gp = state.grammarPractice;
    if (!gp || gp.answered) return;
    const q = gp.questions[gp.currentIndex];
    const userSentence = gp.reorderSelected.map(function (x) { return x.word; }).join(' ');
    const targetSentence = q.tokens.join(' ');
    const isCorrect = normalizeGrammarAnswer(userSentence) === normalizeGrammarAnswer(targetSentence);
    gp.answered = true;
    renderReorderChips();
    finishGrammarQuestion(isCorrect, userSentence, targetSentence, q);
  }

  function handleGrammarNext() {
    const gp = state.grammarPractice;
    if (!gp) return;
    if (gp.currentIndex < gp.questions.length - 1) {
      gp.currentIndex += 1;
      renderGrammarQuestion();
    } else {
      gp.finished = true;
      const lesson = gp.lesson;
      state.progress = window.AppStorage.saveGrammarResult(
        state.progress,
        lesson.id,
        gp.score,
        gp.questions.length,
        gp.wrong
      );
      if (window.AppTracking && window.AppTracking.isEnabled()) {
        window.AppTracking.track('grammar_complete', {
          lessonId: lesson.id,
          unitId: lesson.id,
          title: lesson.title,
          lessonTitle: lesson.title,
          group: lesson.group,
          score: gp.score,
          total: gp.questions.length,
          wrongQuestions: gp.wrong.map(function (w) { return 'Câu ' + w.index + ' (' + w.type + ')'; }),
          completedGrammar: state.progress.grammarCompleted.length,
          totalLearned: state.progress.learnedWords.length,
          completedLessons: state.progress.completedLessons.length,
          hardWordsCount: state.progress.hardWords.length
        });
      }
      go('grammar-summary', lesson.id, true);
    }
  }

  /* ---------- Ngữ pháp: Tổng kết ---------- */

  function renderGrammarSummary() {
    const lesson = state.grammarLesson;
    if (!lesson) return;
    const last = state.progress.lastGrammar && state.progress.lastGrammar.lessonId === lesson.id
      ? state.progress.lastGrammar
      : null;
    const best = state.progress.grammarScores[lesson.id];
    const scoreObj = last || best || { score: 0, total: lesson.exercises.length };
    const pct = Math.round((scoreObj.score / Math.max(scoreObj.total, 1)) * 100);

    els.gsSubtitle.textContent = lesson.badge + ': ' + lesson.title + ' (' + pct + '%)';
    els.gsScore.textContent = scoreObj.score + ' / ' + scoreObj.total;
    els.gsBest.textContent = best ? best.score + ' / ' + best.total : scoreObj.score + ' / ' + scoreObj.total;

    const idx = getGrammarIndex(lesson.id);
    const next = state.grammar.lessons[idx + 1];
    els.btnGsNext.hidden = !next;
    els.btnGsNext.dataset.lessonId = next ? next.id : '';

    const list = els.gsReviewList;
    list.replaceChildren();
    if (last) {
      els.gsReview.hidden = false;
      if (!last.wrong.length) {
        const li = document.createElement('li');
        li.className = 'review-empty';
        li.textContent = '🎉 Em làm đúng hết tất cả các câu! Tuyệt vời!';
        list.appendChild(li);
      } else {
        last.wrong.forEach(function (item) {
          const li = document.createElement('li');
          li.className = 'review-item';
          const qText = document.createElement('p');
          qText.className = 'review-word';
          qText.textContent = 'Câu ' + item.index + ' (' + item.type + '): ' + item.prompt;
          const ans = document.createElement('p');
          ans.className = 'review-meaning';
          ans.textContent = 'Đáp án đúng: ' + item.correctAnswer;
          const yours = document.createElement('p');
          yours.className = 'review-detail';
          yours.textContent = 'Em trả lời: ' + item.yourAnswer + ' · ' + item.explain;
          li.append(qText, ans, yours);
          list.appendChild(li);
        });
      }
    } else {
      els.gsReview.hidden = true;
    }
  }

  /* ---------- Đặt lại tiến độ ---------- */

  function doReset() {
    state.progress = window.AppStorage.resetProgress();
    state.quiz = null;
    state.grammarPractice = null;
    go('home', null, true);
  }

  function setupResetDialog() {
    els.btnOpenReset.addEventListener('click', function () {
      if (typeof els.resetDialog.showModal === 'function') {
        els.resetDialog.showModal();
      } else if (window.confirm('Xóa toàn bộ tiến độ học và học lại từ đầu?')) {
        doReset();
      }
    });
    els.resetDialog.addEventListener('close', function () {
      if (els.resetDialog.returnValue === 'confirm') {
        doReset();
      }
    });
  }

  /* ---------- Sự kiện ---------- */

  function handleHeaderBack() {
    if (state.view === 'vocab' || state.view === 'grammar-list') {
      go('home');
    } else if (state.view === 'flashcard' || state.view === 'summary') {
      go('vocab');
    } else if (state.view === 'quiz') {
      go(state.deck ? 'flashcard' : 'vocab', state.deck ? state.deck.id : null);
    } else if (state.view === 'grammar-lesson' || state.view === 'grammar-summary') {
      go('grammar-list');
    } else if (state.view === 'grammar-practice') {
      go('grammar-lesson', state.grammarLesson ? state.grammarLesson.id : null);
    } else {
      go('home');
    }
  }

  function bindEvents() {
    els.btnNavToggle.addEventListener('click', handleHeaderBack);

    // Trang chủ 2 mục
    els.btnOpenGrammar.addEventListener('click', function () { go('grammar-list'); });
    els.btnOpenVocab.addEventListener('click', function () { go('vocab'); });

    // Danh sách từ vựng
    els.btnVocabContinue.addEventListener('click', function () {
      const id = els.btnVocabContinue.dataset.lessonId || state.lessons[0].id;
      go('flashcard', id);
    });
    els.btnVocabReview.addEventListener('click', function () {
      state.progress = window.AppStorage.setPosition(state.progress, REVIEW_ID, 0);
      go('flashcard', REVIEW_ID);
    });
    els.homeLessonGrid.addEventListener('click', function (e) {
      const btn = e.target.closest('.lesson-tile-btn');
      if (!btn) return;
      const id = btn.dataset.lessonId;
      state.progress = window.AppStorage.saveProgress(Object.assign({}, state.progress, { currentLessonId: id }));
      go('flashcard', id);
    });

    // Thẻ từ vựng
    els.btnSlowMode.addEventListener('click', function () {
      state.progress = window.AppStorage.saveSettings(state.progress, { slowMode: !state.progress.settings.slowMode });
      applySlowModeUI();
    });
    els.btnHard.addEventListener('click', function () {
      const word = getDeckWord();
      if (!word) return;
      state.progress = window.AppStorage.toggleHardWord(state.progress, word.id);
      const isHard = state.progress.hardWords.includes(word.id);
      els.btnHard.setAttribute('aria-pressed', String(isHard));
      els.btnHard.textContent = isHard ? '★ Từ khó' : '☆ Từ khó';
    });
    els.btnHideMeaning.addEventListener('click', function () {
      state.progress = window.AppStorage.saveSettings(state.progress, { hideMeaning: !state.progress.settings.hideMeaning });
      state.revealed = false;
      renderMeaning();
    });
    els.btnRevealMeaning.addEventListener('click', function () {
      state.revealed = true;
      renderMeaning();
    });
    els.cardMeaning.addEventListener('click', function () {
      if (state.progress.settings.hideMeaning && !state.revealed) {
        state.revealed = true;
        renderMeaning();
      }
    });

    els.btnCardSpeaker.addEventListener('click', handleListen);
    els.btnListen.addEventListener('click', handleListen);
    els.btnExampleSpeaker.addEventListener('click', handleListenExample);
    els.btnNext.addEventListener('click', handleNextCard);
    els.btnPrev.addEventListener('click', handlePrevCard);
    els.btnStartQuizInline.addEventListener('click', function () {
      state.quiz = null;
      go('quiz', state.deck.id);
    });

    // Kiểm tra từ vựng
    els.btnQuizSpeaker.addEventListener('click', function () {
      if (!state.quiz) return;
      const q = state.quiz.questions[state.quiz.currentIndex];
      if (q.target) speakText(q.target.word, els.btnQuizSpeaker, null, els.quizFeedback);
    });
    els.btnQuizListenBig.addEventListener('click', function () {
      if (!state.quiz) return;
      const q = state.quiz.questions[state.quiz.currentIndex];
      if (q.target) speakText(q.target.word, els.btnQuizListenBig, null, els.quizFeedback);
    });
    els.quizTypeForm.addEventListener('submit', handleTypeSubmit);
    els.btnQuizNext.addEventListener('click', handleQuizNext);

    // Tổng kết từ vựng
    els.btnSummaryQuiz.addEventListener('click', function () {
      state.quiz = null;
      go('quiz', state.deck.id, true);
    });
    els.btnSummaryNextLesson.addEventListener('click', function () {
      const id = els.btnSummaryNextLesson.dataset.lessonId;
      if (!id) return;
      state.progress = window.AppStorage.setPosition(state.progress, id, 0);
      go('flashcard', id);
    });
    els.btnSummaryReplay.addEventListener('click', function () {
      state.progress = window.AppStorage.setPosition(state.progress, state.deck.id, 0);
      go('flashcard', state.deck.id);
    });
    els.btnSummaryHome.addEventListener('click', function () {
      go('vocab');
    });

    // Ngữ pháp
    els.btnGrammarContinue.addEventListener('click', function () {
      const id = els.btnGrammarContinue.dataset.lessonId || state.grammar.lessons[0].id;
      go('grammar-lesson', id);
    });
    els.grammarGroupsContainer.addEventListener('click', function (e) {
      const btn = e.target.closest('.grammar-tile-btn');
      if (!btn) return;
      go('grammar-lesson', btn.dataset.grammarId);
    });
    els.btnStartGrammarPractice.addEventListener('click', function () {
      if (!state.grammarLesson) return;
      state.grammarPractice = null;
      go('grammar-practice', state.grammarLesson.id);
    });
    els.btnGrammarPrev.addEventListener('click', function () {
      const id = els.btnGrammarPrev.dataset.lessonId;
      if (id) go('grammar-lesson', id);
    });
    els.btnGrammarNext.addEventListener('click', function () {
      const id = els.btnGrammarNext.dataset.lessonId;
      if (id) go('grammar-lesson', id);
    });

    els.gpFillForm.addEventListener('submit', handleGrammarFillSubmit);
    els.btnGpReorderClear.addEventListener('click', handleGrammarReorderClear);
    els.btnGpReorderCheck.addEventListener('click', handleGrammarReorderCheck);
    els.btnGpNext.addEventListener('click', handleGrammarNext);

    els.btnGsRetry.addEventListener('click', function () {
      if (!state.grammarLesson) return;
      state.grammarPractice = null;
      go('grammar-practice', state.grammarLesson.id, true);
    });
    els.btnGsNext.addEventListener('click', function () {
      const id = els.btnGsNext.dataset.lessonId;
      if (id) go('grammar-lesson', id);
    });
    els.btnGsTheory.addEventListener('click', function () {
      if (state.grammarLesson) go('grammar-lesson', state.grammarLesson.id);
    });
    els.btnGsList.addEventListener('click', function () {
      go('grammar-list');
    });

    const skip = $('skip-link');
    if (skip) {
      skip.addEventListener('click', function (e) {
        e.preventDefault();
        $('app-main').focus();
      });
    }
    document.addEventListener('keydown', handleKeydown);
    window.addEventListener('hashchange', applyRoute);
    setupSwipe();
    setupResetDialog();
  }

  /* ---------- PWA ---------- */

  function showToast(message) {
    els.offlineToast.textContent = message;
    els.offlineToast.hidden = false;
    window.setTimeout(function () { els.offlineToast.hidden = true; }, 3500);
  }

  function setupPwa() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      const registerSw = function () {
        navigator.serviceWorker.register('./sw.js').then(function (reg) {
          if (navigator.serviceWorker.controller) return;
          const sw = reg.installing || reg.waiting;
          if (!sw) return;
          sw.addEventListener('statechange', function () {
            if (sw.state === 'activated') showToast('✓ Đã sẵn sàng học offline.');
          });
        }).catch(function () {
          // Không đăng ký được service worker thì trang vẫn hoạt động bình thường.
        });
      };
      if (document.readyState === 'complete') {
        registerSw();
      } else {
        window.addEventListener('load', registerSw);
      }
    }
    window.addEventListener('offline', function () { showToast('Đang offline. Em vẫn học được với dữ liệu đã lưu.'); });
  }

  /* ---------- Tên học sinh + theo dõi tiến độ ---------- */

  function uniqueWrongWords(wrong) {
    const seen = [];
    (wrong || []).forEach(function (item) {
      if (item && item.word && seen.indexOf(item.word) < 0) seen.push(item.word);
    });
    return seen;
  }

  function lessonWords(deck) {
    if (!deck) return [];
    if (deck.isReview) return deck.words || [];
    const lesson = findLesson(deck.id);
    return lesson ? lesson.words : (deck.words || []);
  }

  function trackEvent(event, deck, extra) {
    if (!window.AppTracking || !window.AppTracking.isEnabled()) return;
    const words = lessonWords(deck);
    const data = Object.assign({
      unitId: deck ? deck.id : '',
      lessonTitle: deck ? deck.title : '',
      learnedCount: countLearned(words),
      lessonWordCount: words.length,
      totalLearned: state.progress.learnedWords.length,
      completedLessons: state.progress.completedLessons.length,
      completedGrammar: state.progress.grammarCompleted.length,
      hardWordsCount: state.progress.hardWords.length
    }, extra || {});
    window.AppTracking.track(event, data);
  }

  function renderStudentName() {
    const row = document.getElementById('student-row');
    const label = document.getElementById('student-name-label');
    const name = window.AppTracking ? window.AppTracking.getName() : '';
    if (!row || !label) return;
    label.textContent = name;
    row.hidden = !name;
    const button = document.getElementById('btn-student-name');
    if (button) button.setAttribute('aria-label', 'Tên của em: ' + name + '. Chạm để đổi tên');
  }

  function openNameDialog(changing) {
    const dialog = document.getElementById('name-dialog');
    const input = document.getElementById('student-name-input');
    const cancel = document.getElementById('btn-name-cancel');
    const error = document.getElementById('name-error');
    if (!dialog || !input) return;
    dialog.dataset.changing = changing ? 'yes' : 'no';
    input.value = changing && window.AppTracking ? window.AppTracking.getName() : '';
    if (cancel) cancel.hidden = !changing;
    if (error) error.hidden = true;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    window.setTimeout(function () { input.focus(); }, 50);
  }

  function closeNameDialog() {
    const dialog = document.getElementById('name-dialog');
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  function setupStudentName() {
    if (!window.AppTracking) return;
    const dialog = document.getElementById('name-dialog');
    const form = document.getElementById('name-form');
    const input = document.getElementById('student-name-input');
    const cancel = document.getElementById('btn-name-cancel');
    const changeBtn = document.getElementById('btn-student-name');
    renderStudentName();

    if (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        const name = window.AppTracking.setName(input.value);
        if (!name) {
          const error = document.getElementById('name-error');
          if (error) error.hidden = false;
          input.focus();
          return;
        }
        const firstTime = dialog.dataset.changing !== 'yes';
        closeNameDialog();
        renderStudentName();
        if (firstTime) {
          window.AppTracking.trackAppOpen({
            totalLearned: state.progress.learnedWords.length,
            completedLessons: state.progress.completedLessons.length,
            completedGrammar: state.progress.grammarCompleted.length,
            hardWordsCount: state.progress.hardWords.length
          });
        }
      });
    }
    if (cancel) cancel.addEventListener('click', closeNameDialog);
    if (changeBtn) changeBtn.addEventListener('click', function () { openNameDialog(true); });
    if (dialog) {
      dialog.addEventListener('cancel', function (event) {
        if (dialog.dataset.changing !== 'yes') event.preventDefault();
      });
    }

    if (!window.AppTracking.getName()) {
      openNameDialog(false);
    } else {
      window.AppTracking.trackAppOpen({
        totalLearned: state.progress.learnedWords.length,
        completedLessons: state.progress.completedLessons.length,
        completedGrammar: state.progress.grammarCompleted.length,
        hardWordsCount: state.progress.hardWords.length
      });
    }
  }

  async function initApp() {
    cacheElements();
    state.progress = window.AppStorage.loadProgress();
    try {
      const results = await Promise.all([
        window.AppData.loadLessons(),
        window.AppData.loadGrammar()
      ]);
      state.lessons = results[0];
      state.grammar = results[1];
    } catch (_error) {
      showView('error');
      return;
    }
    if (!findLesson(state.progress.currentLessonId)) {
      state.progress = window.AppStorage.saveProgress(Object.assign({}, state.progress, { currentLessonId: state.lessons[0].id }));
    }
    if (!findGrammarLesson(state.progress.currentGrammarId)) {
      state.progress = window.AppStorage.saveProgress(Object.assign({}, state.progress, { currentGrammarId: state.grammar.lessons[0].id }));
    }
    bindEvents();
    setupPwa();
    setupStudentName();
    if (!location.hash) {
      history.replaceState(null, '', '#/');
    }
    applyRoute();
  }

  document.addEventListener('DOMContentLoaded', initApp);
})();
