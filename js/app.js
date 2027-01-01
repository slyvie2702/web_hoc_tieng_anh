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

  const state = {
    lessons: [],
    progress: null,
    view: 'home',
    route: { name: 'home' },
    deck: null,
    quiz: null,
    revealed: false
  };

  const els = {};

  function $(id) {
    return document.getElementById(id);
  }

  function cacheElements() {
    [
      'btn-nav-toggle', 'header-lesson-title', 'header-counter', 'progress-wrap', 'lesson-progress',
      'view-home', 'view-flashcard', 'view-quiz', 'view-summary', 'view-error', 'flashcard-actions',
      'btn-home-continue', 'btn-home-review', 'home-overall-count', 'home-overall-progress',
      'home-overall-extra', 'home-lesson-grid', 'btn-open-reset', 'reset-dialog',
      'flashcard', 'card-learned-badge', 'btn-hard', 'btn-slow-mode', 'card-image', 'card-word',
      'btn-card-speaker', 'card-phonetic', 'card-meaning', 'btn-reveal-meaning', 'btn-hide-meaning',
      'card-example-details', 'card-example-en', 'card-example-vi', 'btn-example-speaker',
      'speech-feedback', 'btn-prev', 'btn-start-quiz-inline', 'btn-listen', 'btn-speak',
      'btn-speak-label', 'btn-next',
      'quiz-heading', 'quiz-counter', 'quiz-type-badge', 'quiz-prompt-label', 'quiz-image-wrap',
      'quiz-image', 'quiz-word-row', 'quiz-word', 'btn-quiz-speaker', 'quiz-phonetic',
      'btn-quiz-listen-big', 'quiz-listen-fallback', 'quiz-options', 'quiz-type-form', 'quiz-type-input', 'btn-quiz-check',
      'quiz-match', 'match-left', 'match-right', 'quiz-match-status', 'quiz-feedback', 'btn-quiz-next',
      'summary-heading', 'summary-subtitle', 'summary-learned', 'summary-score', 'btn-summary-quiz',
      'btn-summary-next-lesson', 'btn-summary-replay', 'btn-summary-home', 'summary-review',
      'summary-review-list', 'offline-toast'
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

  /* ---------- Điều hướng bằng hash ---------- */

  function parseHash() {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean).map(decodeURIComponent);
    if (parts.length === 0) {
      return { name: 'home' };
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
    return { name: 'home' };
  }

  function hashFor(name, deckId) {
    if (name === 'flashcard') return '#/hoc/' + encodeURIComponent(deckId);
    if (name === 'quiz') return '#/kiem-tra/' + encodeURIComponent(deckId);
    if (name === 'summary') return '#/tong-ket/' + encodeURIComponent(deckId);
    return '#/';
  }

  function go(name, deckId, replace) {
    const target = hashFor(name, deckId);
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

    const deck = getDeck(route.deckId);
    if (!deck || (deck.isReview && deck.words.length === 0)) {
      go('home', null, true);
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
    els.btnSpeak.classList.remove('is-active');
    els.btnSpeakLabel.textContent = 'Nói';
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
    els.viewFlashcard.hidden = viewName !== 'flashcard';
    els.viewQuiz.hidden = viewName !== 'quiz';
    els.viewSummary.hidden = viewName !== 'summary';
    els.viewError.hidden = viewName !== 'error';
    els.flashcardActions.hidden = viewName !== 'flashcard';
    els.progressWrap.hidden = viewName === 'home' || viewName === 'error';

    if (viewName === 'home') {
      els.btnNavToggle.textContent = 'Tiếng Anh 9';
      els.btnNavToggle.disabled = true;
      els.headerLessonTitle.textContent = 'Học từ vựng';
      els.headerCounter.textContent = '';
      document.title = 'Học từ vựng Tiếng Anh 9 | Global Success';
      renderHome();
      if (opts.focus) $('home-heading').focus({ preventScroll: true });
    } else {
      els.btnNavToggle.disabled = false;
      els.btnNavToggle.textContent = '← Trang chủ';
    }

    if (viewName === 'flashcard') {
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
      document.title = 'Tổng kết: ' + state.deck.title + ' | Tiếng Anh 9';
      renderSummary();
      if (opts.focus) els.summaryHeading.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }

  /* ---------- Trang chủ ---------- */

  function renderHome() {
    const allWords = getAllWords();
    const learned = countLearned(allWords);
    els.homeOverallCount.textContent = learned + ' / ' + allWords.length + ' từ vựng';
    els.homeOverallProgress.max = Math.max(allWords.length, 1);
    els.homeOverallProgress.value = learned;

    const doneLessons = state.lessons.filter(function (l) {
      return countLearned(l.words) === l.words.length;
    }).length;
    const hardCount = getHardWords().length;
    els.homeOverallExtra.textContent =
      'Đã học xong ' + doneLessons + ' / ' + state.lessons.length + ' bài · ' + hardCount + ' từ khó cần ôn';

    const current = findLesson(state.progress.currentLessonId) || state.lessons[0];
    els.btnHomeContinue.textContent = learned > 0 ? 'Học tiếp: ' + current.title : 'Bắt đầu học: ' + current.title;
    els.btnHomeContinue.dataset.lessonId = current.id;
    els.btnHomeReview.disabled = hardCount === 0;
    els.btnHomeReview.textContent = hardCount ? '★ Ôn từ khó (' + hardCount + ')' : '★ Chưa có từ khó';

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
    els.btnSpeak.classList.remove('is-active');
    els.btnSpeakLabel.textContent = 'Nói';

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

  function showSelfPracticeFallback(word, prefixMessage) {
    const message = prefixMessage + ' Em hãy nhìn phiên âm ' + (word.phonetic || '') +
      ' và đọc to từ "' + word.word + '" 2 lần nhé!';
    showFeedback(els.speechFeedback, 'info', message, {
      label: 'Mình đã đọc xong',
      onClick: function () {
        markCurrentWordLearnedUI();
        showFeedback(els.speechFeedback, 'success', '✓ Tuyệt vời! Từ "' + word.word + '" đã được đánh dấu là đã học.');
      }
    });
  }

  function handleSpeak() {
    const word = getDeckWord();
    if (!word) return;

    if (window.AppSpeech.isListening()) {
      window.AppSpeech.stopListening();
      els.btnSpeak.classList.remove('is-active');
      els.btnSpeakLabel.textContent = 'Nói';
      return;
    }

    window.AppSpeech.startListening(word.word, {
      onUnsupported: function () {
        showSelfPracticeFallback(word, 'Trình duyệt này chưa hỗ trợ nhận diện giọng nói.');
      },
      onStart: function () {
        els.btnSpeak.classList.add('is-active');
        els.btnSpeakLabel.textContent = 'Dừng';
        showFeedback(els.speechFeedback, 'info', 'Đang nghe... Em hãy đọc to từ "' + word.word + '" nhé.');
      },
      onResult: function (evaluation) {
        if (evaluation.matched) {
          markCurrentWordLearnedUI();
          showFeedback(els.speechFeedback, 'success', '✓ Phát âm rất tốt! Em vừa đọc: "' + evaluation.spoken + '".');
        } else {
          showFeedback(els.speechFeedback, 'info', 'Em vừa đọc: "' + (evaluation.spoken || '...') +
            '". Thử nghe lại và đọc chậm từ "' + word.word + '" (' + (word.phonetic || '') + ') nhé!');
        }
      },
      onError: function (message, errorCode) {
        if (errorCode === 'not-allowed' || errorCode === 'audio-capture') {
          showSelfPracticeFallback(word, message);
        } else if (message) {
          showFeedback(els.speechFeedback, 'info', message);
        }
      },
      onEnd: function () {
        els.btnSpeak.classList.remove('is-active');
        els.btnSpeakLabel.textContent = 'Nói';
      }
    });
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

  /* ---------- Tổng kết ---------- */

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
        note.textContent = 'Các từ sai đã được thêm vào mục "Ôn từ khó" ở trang chủ.';
        list.appendChild(note);
      }
    } else {
      els.summaryReview.hidden = true;
    }
  }

  /* ---------- Đặt lại tiến độ ---------- */

  function doReset() {
    state.progress = window.AppStorage.resetProgress();
    state.quiz = null;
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

  function bindEvents() {
    els.btnNavToggle.addEventListener('click', function () {
      go('home');
    });

    els.btnHomeContinue.addEventListener('click', function () {
      const id = els.btnHomeContinue.dataset.lessonId || state.lessons[0].id;
      go('flashcard', id);
    });
    els.btnHomeReview.addEventListener('click', function () {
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
    els.btnSpeak.addEventListener('click', handleSpeak);
    els.btnNext.addEventListener('click', handleNextCard);
    els.btnPrev.addEventListener('click', handlePrevCard);
    els.btnStartQuizInline.addEventListener('click', function () {
      state.quiz = null;
      go('quiz', state.deck.id);
    });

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

    els.btnSummaryQuiz.addEventListener('click', function () {
      state.quiz = null;
      // Thay thế mục tổng kết trong lịch sử để nút Back không quay lại tổng kết cũ.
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
      go('home');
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
            hardWordsCount: state.progress.hardWords.length
          });
        }
      });
    }
    if (cancel) cancel.addEventListener('click', closeNameDialog);
    if (changeBtn) changeBtn.addEventListener('click', function () { openNameDialog(true); });
    if (dialog) {
      dialog.addEventListener('cancel', function (event) {
        // Lần đầu phải nhập tên; khi đổi tên thì được hủy.
        if (dialog.dataset.changing !== 'yes') event.preventDefault();
      });
    }

    if (!window.AppTracking.getName()) {
      openNameDialog(false);
    } else {
      window.AppTracking.trackAppOpen({
        totalLearned: state.progress.learnedWords.length,
        completedLessons: state.progress.completedLessons.length,
        hardWordsCount: state.progress.hardWords.length
      });
    }
  }

  async function initApp() {
    cacheElements();
    state.progress = window.AppStorage.loadProgress();
    try {
      state.lessons = await window.AppData.loadLessons();
    } catch (_error) {
      showView('error');
      return;
    }
    if (!findLesson(state.progress.currentLessonId)) {
      state.progress = window.AppStorage.saveProgress(Object.assign({}, state.progress, { currentLessonId: state.lessons[0].id }));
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
