(function () {
  'use strict';

  const state = {
    lessons: [],
    progress: null,
    view: 'flashcard',
    slowMode: false,
    quiz: null
  };

  const els = {};

  function cacheElements() {
    els.btnNavToggle = document.getElementById('btn-nav-toggle');
    els.headerLessonTitle = document.getElementById('header-lesson-title');
    els.headerCounter = document.getElementById('header-counter');
    els.lessonProgress = document.getElementById('lesson-progress');

    els.viewFlashcard = document.getElementById('view-flashcard');
    els.viewQuiz = document.getElementById('view-quiz');
    els.viewSummary = document.getElementById('view-summary');
    els.viewLessons = document.getElementById('view-lessons');
    els.flashcardActions = document.getElementById('flashcard-actions');

    els.flashcardArticle = els.viewFlashcard.querySelector('.flashcard');
    els.cardLearnedBadge = document.getElementById('card-learned-badge');
    els.btnSlowMode = document.getElementById('btn-slow-mode');
    els.cardImage = document.getElementById('card-image');
    els.cardWord = document.getElementById('card-word');
    els.btnCardSpeaker = document.getElementById('btn-card-speaker');
    els.cardPhonetic = document.getElementById('card-phonetic');
    els.cardMeaning = document.getElementById('card-meaning');
    els.cardExampleDetails = document.getElementById('card-example-details');
    els.cardExampleEn = document.getElementById('card-example-en');
    els.cardExampleVi = document.getElementById('card-example-vi');
    els.speechFeedback = document.getElementById('speech-feedback');
    els.btnPrev = document.getElementById('btn-prev');
    els.btnStartQuizInline = document.getElementById('btn-start-quiz-inline');

    els.btnListen = document.getElementById('btn-listen');
    els.btnSpeak = document.getElementById('btn-speak');
    els.btnSpeakLabel = document.getElementById('btn-speak-label');
    els.btnNext = document.getElementById('btn-next');

    els.quizHeading = document.getElementById('quiz-heading');
    els.quizCounter = document.getElementById('quiz-counter');
    els.quizWord = document.getElementById('quiz-word');
    els.btnQuizSpeaker = document.getElementById('btn-quiz-speaker');
    els.quizPhonetic = document.getElementById('quiz-phonetic');
    els.quizOptions = document.getElementById('quiz-options');
    els.quizFeedback = document.getElementById('quiz-feedback');
    els.btnQuizNext = document.getElementById('btn-quiz-next');

    els.summaryHeading = document.getElementById('summary-heading');
    els.summarySubtitle = document.getElementById('summary-subtitle');
    els.summaryLearned = document.getElementById('summary-learned');
    els.summaryScore = document.getElementById('summary-score');
    els.btnSummaryQuiz = document.getElementById('btn-summary-quiz');
    els.btnSummaryNextLesson = document.getElementById('btn-summary-next-lesson');
    els.btnSummaryReplay = document.getElementById('btn-summary-replay');

    els.lessonsHeading = document.getElementById('lessons-heading');
    els.overallProgressText = document.getElementById('overall-progress-text');
    els.overallCount = document.getElementById('overall-count');
    els.overallProgress = document.getElementById('overall-progress');
    els.lessonsList = document.getElementById('lessons-list');
    els.btnOpenReset = document.getElementById('btn-open-reset');
    els.resetDialog = document.getElementById('reset-dialog');
  }

  function getCurrentLessonIndex() {
    const idx = state.lessons.findIndex(function (lesson) {
      return lesson.id === state.progress.currentLessonId;
    });
    return idx >= 0 ? idx : 0;
  }

  function getCurrentLesson() {
    return state.lessons[getCurrentLessonIndex()] || state.lessons[0];
  }

  function getCurrentWord() {
    const lesson = getCurrentLesson();
    if (!lesson || !lesson.words.length) {
      return null;
    }
    const safeIdx = Math.min(Math.max(state.progress.currentWordIndex, 0), lesson.words.length - 1);
    return lesson.words[safeIdx];
  }

  function getAllWords() {
    return state.lessons.reduce(function (acc, lesson) {
      return acc.concat(lesson.words);
    }, []);
  }

  function countLearnedInLesson(lesson) {
    return lesson.words.filter(function (word) {
      return state.progress.learnedWords.includes(word.id);
    }).length;
  }

  function updateProgressBar(current, total) {
    const safeTotal = Math.max(total, 1);
    const safeCurrent = Math.min(Math.max(current, 0), safeTotal);
    els.lessonProgress.max = safeTotal;
    els.lessonProgress.value = safeCurrent;
    els.headerCounter.textContent = safeCurrent + ' / ' + safeTotal;
  }

  function resetAudioButtonStates() {
    els.btnCardSpeaker.classList.remove('is-speaking');
    els.btnListen.classList.remove('is-active');
    els.btnQuizSpeaker.classList.remove('is-speaking');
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

    els.viewFlashcard.hidden = viewName !== 'flashcard';
    els.viewQuiz.hidden = viewName !== 'quiz';
    els.viewSummary.hidden = viewName !== 'summary';
    els.viewLessons.hidden = viewName !== 'lessons';
    els.flashcardActions.hidden = viewName !== 'flashcard';

    if (viewName === 'flashcard') {
      els.btnNavToggle.textContent = 'Bài học';
      document.title = 'Thẻ từ vựng | Tiếng Anh Lớp 9';
      renderFlashcard();
      if (opts.focus) {
        els.cardWord.focus();
      }
    } else if (viewName === 'quiz') {
      els.btnNavToggle.textContent = '← Học tiếp';
      document.title = 'Kiểm tra nhanh | Tiếng Anh Lớp 9';
      if (opts.focus) {
        els.quizHeading.focus();
      }
    } else if (viewName === 'summary') {
      els.btnNavToggle.textContent = 'Bài học';
      document.title = 'Hoàn thành bài học | Tiếng Anh Lớp 9';
      renderSummary();
      if (opts.focus) {
        els.summaryHeading.focus();
      }
    } else if (viewName === 'lessons') {
      els.btnNavToggle.textContent = '← Học tiếp';
      document.title = 'Danh sách bài học | Tiếng Anh Lớp 9';
      renderLessons();
      if (opts.focus) {
        els.lessonsHeading.focus();
      }
    }
  }

  function triggerCardAnimation() {
    els.flashcardArticle.classList.remove('is-entering');
    void els.flashcardArticle.offsetWidth;
    els.flashcardArticle.classList.add('is-entering');
  }

  function renderFlashcard() {
    const lesson = getCurrentLesson();
    const word = getCurrentWord();
    if (!lesson || !word) {
      return;
    }

    const total = lesson.words.length;
    const index = state.progress.currentWordIndex;
    const isLearned = state.progress.learnedWords.includes(word.id);

    els.headerLessonTitle.textContent = lesson.title;
    updateProgressBar(index + 1, total);

    els.cardImage.src = word.image;
    els.cardImage.alt = word.imageAlt;
    els.cardWord.textContent = word.word;
    els.btnCardSpeaker.setAttribute('aria-label', 'Nghe phát âm từ ' + word.word);
    els.cardPhonetic.textContent = word.phonetic;
    els.cardMeaning.textContent = word.vietnamese;
    els.cardExampleEn.textContent = word.exampleEn;
    els.cardExampleVi.textContent = word.exampleVi;
    els.cardExampleDetails.open = false;

    els.cardLearnedBadge.textContent = isLearned ? '✓ Đã học' : 'Từ mới';
    els.cardLearnedBadge.classList.toggle('is-learned', isLearned);

    els.btnPrev.disabled = index <= 0;
    els.btnNext.querySelector('span').textContent = index === total - 1 ? 'Hoàn thành' : 'Tiếp theo';
    clearFeedback(els.speechFeedback);
    triggerCardAnimation();
  }

  function speakText(text, activeBtn, secondaryBtn, feedbackTarget) {
    window.AppSpeech.stopListening();
    els.btnSpeak.classList.remove('is-active');
    els.btnSpeakLabel.textContent = 'Nói';

    const result = window.AppSpeech.speakWord(text, {
      slow: state.slowMode,
      onStart: function () {
        if (activeBtn) {
          activeBtn.classList.add('is-speaking');
        }
        if (secondaryBtn) {
          secondaryBtn.classList.add('is-active');
        }
      },
      onEnd: function () {
        if (activeBtn) {
          activeBtn.classList.remove('is-speaking');
        }
        if (secondaryBtn) {
          secondaryBtn.classList.remove('is-active');
        }
      },
      onError: function (message) {
        if (activeBtn) {
          activeBtn.classList.remove('is-speaking');
        }
        if (secondaryBtn) {
          secondaryBtn.classList.remove('is-active');
        }
        if (feedbackTarget) {
          showFeedback(feedbackTarget, 'info', message);
        }
      }
    });

    if (!result.supported && feedbackTarget) {
      showFeedback(feedbackTarget, 'info', result.message);
    }
  }

  function handleListen() {
    const word = getCurrentWord();
    if (!word) {
      return;
    }
    clearFeedback(els.speechFeedback);
    speakText(word.word, els.btnCardSpeaker, els.btnListen, els.speechFeedback);
  }

  function markCurrentWordLearnedUI() {
    const word = getCurrentWord();
    if (!word) {
      return;
    }
    state.progress = window.AppStorage.markWordLearned(state.progress, word.id);
    els.cardLearnedBadge.textContent = '✓ Đã học';
    els.cardLearnedBadge.classList.add('is-learned');
  }

  function showSelfPracticeFallback(word, prefixMessage) {
    const message =
      prefixMessage +
      ' Em hãy nhìn phiên âm ' +
      word.phonetic +
      ' và đọc to từ "' +
      word.word +
      '" 2 lần nhé!';

    showFeedback(els.speechFeedback, 'info', message, {
      label: 'Mình đã đọc xong',
      onClick: function () {
        markCurrentWordLearnedUI();
        showFeedback(
          els.speechFeedback,
          'success',
          '✓ Tuyệt vời! Từ "' + word.word + '" đã được đánh dấu là đã học.'
        );
      }
    });
  }

  function handleSpeak() {
    const word = getCurrentWord();
    if (!word) {
      return;
    }

    if (window.AppSpeech.isListening()) {
      window.AppSpeech.stopListening();
      els.btnSpeak.classList.remove('is-active');
      els.btnSpeakLabel.textContent = 'Nói';
      return;
    }

    window.AppSpeech.startListening(word.word, {
      onUnsupported: function () {
        showSelfPracticeFallback(
          word,
          'Trình duyệt này chưa hỗ trợ nhận diện giọng nói.'
        );
      },
      onStart: function () {
        els.btnSpeak.classList.add('is-active');
        els.btnSpeakLabel.textContent = 'Dừng';
        showFeedback(
          els.speechFeedback,
          'info',
          'Đang nghe... Em hãy đọc to từ "' + word.word + '" nhé.'
        );
      },
      onResult: function (evaluation) {
        if (evaluation.matched) {
          markCurrentWordLearnedUI();
          showFeedback(
            els.speechFeedback,
            'success',
            '✓ Phát âm rất tốt! Em vừa đọc: "' + evaluation.spoken + '".'
          );
        } else {
          showFeedback(
            els.speechFeedback,
            'info',
            'Em vừa đọc: "' +
              (evaluation.spoken || '...') +
              '". Thử nghe lại và đọc chậm từ "' +
              word.word +
              '" (' +
              word.phonetic +
              ') nhé!'
          );
        }
      },
      onError: function (message, errorCode) {
        if (errorCode === 'not-allowed' || errorCode === 'audio-capture') {
          showSelfPracticeFallback(word, message);
        } else {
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
    const lesson = getCurrentLesson();
    const word = getCurrentWord();
    if (!lesson || !word) {
      return;
    }

    state.progress = window.AppStorage.markWordLearned(state.progress, word.id);

    if (state.progress.currentWordIndex < lesson.words.length - 1) {
      state.progress = window.AppStorage.saveProgress(
        Object.assign({}, state.progress, {
          currentWordIndex: state.progress.currentWordIndex + 1
        })
      );
      renderFlashcard();
    } else {
      state.progress = window.AppStorage.markLessonCompleted(state.progress, lesson.id);
      showView('summary', { focus: true });
    }
  }

  function handlePrevCard() {
    if (state.progress.currentWordIndex <= 0) {
      return;
    }
    state.progress = window.AppStorage.saveProgress(
      Object.assign({}, state.progress, {
        currentWordIndex: state.progress.currentWordIndex - 1
      })
    );
    renderFlashcard();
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

  function buildQuizQuestions(lesson) {
    const allWords = getAllWords();
    const targetWords = shuffleArray(lesson.words).slice(0, 4);

    return targetWords.map(function (word) {
      const otherLessonWords = lesson.words.filter(function (w) {
        return w.id !== word.id;
      });
      const fallbackWords = allWords.filter(function (w) {
        return w.id !== word.id && !otherLessonWords.some(function (ol) {
          return ol.id === w.id;
        });
      });

      const distractors = shuffleArray(otherLessonWords.concat(fallbackWords)).slice(0, 3);
      return {
        target: word,
        options: shuffleArray([word].concat(distractors))
      };
    });
  }

  function startQuiz(lesson) {
    const activeLesson = lesson || getCurrentLesson();
    if (!activeLesson) {
      return;
    }

    state.quiz = {
      lessonId: activeLesson.id,
      questions: buildQuizQuestions(activeLesson),
      currentIndex: 0,
      score: 0,
      answered: false
    };

    showView('quiz', { focus: true });
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const quiz = state.quiz;
    const lesson = getCurrentLesson();
    if (!quiz || !lesson) {
      return;
    }

    const question = quiz.questions[quiz.currentIndex];
    const total = quiz.questions.length;
    quiz.answered = false;

    els.headerLessonTitle.textContent = lesson.title;
    els.quizCounter.textContent = 'Câu ' + (quiz.currentIndex + 1) + ' / ' + total;
    updateProgressBar(quiz.currentIndex + 1, total);

    els.quizWord.textContent = question.target.word;
    els.quizPhonetic.textContent = question.target.phonetic;
    els.btnQuizSpeaker.setAttribute(
      'aria-label',
      'Nghe phát âm từ ' + question.target.word
    );

    const optionButtons = question.options.map(function (opt) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-option-btn';
      btn.dataset.wordId = opt.id;

      const labelSpan = document.createElement('span');
      labelSpan.textContent = opt.vietnamese;
      btn.appendChild(labelSpan);

      const markSpan = document.createElement('span');
      markSpan.setAttribute('aria-hidden', 'true');
      btn.appendChild(markSpan);

      btn.addEventListener('click', function () {
        handleQuizChoice(opt.id, btn);
      });
      return btn;
    });

    els.quizOptions.replaceChildren.apply(els.quizOptions, optionButtons);
    clearFeedback(els.quizFeedback);
    els.btnQuizNext.hidden = true;
    els.btnQuizNext.textContent =
      quiz.currentIndex === total - 1 ? 'Xem kết quả' : 'Câu tiếp theo';
  }

  function handleQuizChoice(selectedWordId, clickedButton) {
    const quiz = state.quiz;
    if (!quiz || quiz.answered) {
      return;
    }
    quiz.answered = true;

    const question = quiz.questions[quiz.currentIndex];
    const isCorrect = selectedWordId === question.target.id;

    if (isCorrect) {
      quiz.score += 1;
      state.progress = window.AppStorage.markWordLearned(state.progress, question.target.id);
    }

    const buttons = els.quizOptions.querySelectorAll('.quiz-option-btn');
    buttons.forEach(function (btn) {
      btn.disabled = true;
      const mark = btn.lastElementChild;
      if (btn.dataset.wordId === question.target.id) {
        btn.classList.add('is-correct');
        mark.textContent = '✓';
      } else if (btn === clickedButton && !isCorrect) {
        btn.classList.add('is-wrong');
        mark.textContent = '✕';
      }
    });

    if (isCorrect) {
      showFeedback(
        els.quizFeedback,
        'success',
        '✓ Chính xác! "' + question.target.word + '" nghĩa là "' + question.target.vietnamese + '".'
      );
    } else {
      showFeedback(
        els.quizFeedback,
        'error',
        '✕ Chưa đúng. Đáp án đúng là "' + question.target.vietnamese + '".'
      );
    }

    els.btnQuizNext.hidden = false;
  }

  function handleQuizNext() {
    const quiz = state.quiz;
    if (!quiz) {
      return;
    }

    if (quiz.currentIndex < quiz.questions.length - 1) {
      quiz.currentIndex += 1;
      renderQuizQuestion();
    } else {
      state.progress = window.AppStorage.saveQuizScore(
        state.progress,
        quiz.lessonId,
        quiz.score,
        quiz.questions.length
      );
      state.progress = window.AppStorage.markLessonCompleted(state.progress, quiz.lessonId);
      showView('summary', { focus: true });
    }
  }

  function renderSummary() {
    const lesson = getCurrentLesson();
    if (!lesson) {
      return;
    }

    const learnedCount = countLearnedInLesson(lesson);
    const totalWords = lesson.words.length;
    const savedScore = state.progress.quizScores[lesson.id];
    const currentIdx = getCurrentLessonIndex();
    const hasNextLesson = currentIdx < state.lessons.length - 1;

    els.headerLessonTitle.textContent = lesson.title;
    updateProgressBar(totalWords, totalWords);

    els.summarySubtitle.textContent =
      'Làm tốt lắm! Em đã hoàn thành "' + lesson.title + '".';
    els.summaryLearned.textContent = learnedCount + ' / ' + totalWords;
    els.summaryScore.textContent = savedScore
      ? savedScore.score + ' / ' + savedScore.total
      : 'Chưa làm';

    els.btnSummaryNextLesson.hidden = !hasNextLesson;
    els.btnSummaryQuiz.textContent = savedScore ? 'Làm lại kiểm tra' : 'Làm bài kiểm tra';
  }

  function renderLessons() {
    const allWords = getAllWords();
    const learnedTotal = allWords.filter(function (word) {
      return state.progress.learnedWords.includes(word.id);
    }).length;

    els.headerLessonTitle.textContent = 'Tiếng Anh Lớp 9';
    updateProgressBar(learnedTotal, allWords.length);
    els.overallProgressText.textContent =
      'Đã học: ' + learnedTotal + ' / ' + allWords.length + ' từ';
    els.overallCount.textContent = learnedTotal + ' / ' + allWords.length + ' từ vựng';
    els.overallProgress.max = Math.max(allWords.length, 1);
    els.overallProgress.value = learnedTotal;

    const items = state.lessons.map(function (lesson) {
      const li = document.createElement('li');
      const isCurrent = lesson.id === state.progress.currentLessonId;
      li.className = isCurrent ? 'lesson-item is-current' : 'lesson-item';

      const head = document.createElement('div');
      head.className = 'lesson-item-head';

      const info = document.createElement('div');
      const title = document.createElement('p');
      title.className = 'lesson-item-title';
      title.textContent = lesson.title;
      const subtitle = document.createElement('p');
      subtitle.className = 'lesson-item-subtitle';
      subtitle.textContent = lesson.subtitle;
      info.append(title, subtitle);

      const learnedCount = countLearnedInLesson(lesson);
      const badge = document.createElement('span');
      badge.className =
        learnedCount === lesson.words.length ? 'status-badge is-learned' : 'status-badge';
      badge.textContent =
        learnedCount === lesson.words.length
          ? '✓ Hoàn thành'
          : learnedCount + ' / ' + lesson.words.length + ' từ';

      head.append(info, badge);

      const meta = document.createElement('p');
      meta.className = 'lesson-item-meta';
      const score = state.progress.quizScores[lesson.id];
      meta.textContent = score
        ? 'Điểm kiểm tra cao nhất: ' + score.score + ' / ' + score.total
        : 'Chưa làm bài kiểm tra';

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = isCurrent
        ? 'action-btn action-btn--primary full-btn'
        : 'action-btn action-btn--secondary full-btn';
      openBtn.textContent = isCurrent ? 'Tiếp tục học bài này' : 'Bắt đầu bài này';
      openBtn.addEventListener('click', function () {
        const nextWordIndex = isCurrent ? state.progress.currentWordIndex : 0;
        state.progress = window.AppStorage.saveProgress(
          Object.assign({}, state.progress, {
            currentLessonId: lesson.id,
            currentWordIndex: Math.min(nextWordIndex, lesson.words.length - 1)
          })
        );
        showView('flashcard', { focus: true });
      });

      li.append(head, meta, openBtn);
      return li;
    });

    els.lessonsList.replaceChildren.apply(els.lessonsList, items);
  }

  function setupResetDialog() {
    els.btnOpenReset.addEventListener('click', function () {
      if (typeof els.resetDialog.showModal === 'function') {
        els.resetDialog.showModal();
      } else if (window.confirm('Xóa toàn bộ tiến độ học và học lại từ đầu?')) {
        state.progress = window.AppStorage.resetProgress();
        showView('flashcard', { focus: true });
      }
    });

    els.resetDialog.addEventListener('close', function () {
      if (els.resetDialog.returnValue === 'confirm') {
        state.progress = window.AppStorage.resetProgress();
        showView('flashcard', { focus: true });
      }
    });
  }

  function bindEvents() {
    els.btnNavToggle.addEventListener('click', function () {
      if (state.view === 'lessons' || state.view === 'quiz') {
        showView('flashcard', { focus: true });
      } else {
        showView('lessons', { focus: true });
      }
    });

    els.btnSlowMode.addEventListener('click', function () {
      state.slowMode = !state.slowMode;
      els.btnSlowMode.setAttribute('aria-pressed', String(state.slowMode));
    });

    els.btnCardSpeaker.addEventListener('click', handleListen);
    els.btnListen.addEventListener('click', handleListen);
    els.btnSpeak.addEventListener('click', handleSpeak);
    els.btnNext.addEventListener('click', handleNextCard);
    els.btnPrev.addEventListener('click', handlePrevCard);
    els.btnStartQuizInline.addEventListener('click', function () {
      startQuiz(getCurrentLesson());
    });

    els.btnQuizSpeaker.addEventListener('click', function () {
      if (!state.quiz) {
        return;
      }
      const question = state.quiz.questions[state.quiz.currentIndex];
      speakText(question.target.word, els.btnQuizSpeaker, null, els.quizFeedback);
    });
    els.btnQuizNext.addEventListener('click', handleQuizNext);

    els.btnSummaryQuiz.addEventListener('click', function () {
      startQuiz(getCurrentLesson());
    });

    els.btnSummaryNextLesson.addEventListener('click', function () {
      const nextLesson = state.lessons[getCurrentLessonIndex() + 1];
      if (!nextLesson) {
        showView('lessons', { focus: true });
        return;
      }
      state.progress = window.AppStorage.saveProgress(
        Object.assign({}, state.progress, {
          currentLessonId: nextLesson.id,
          currentWordIndex: 0
        })
      );
      showView('flashcard', { focus: true });
    });

    els.btnSummaryReplay.addEventListener('click', function () {
      const lesson = getCurrentLesson();
      state.progress = window.AppStorage.saveProgress(
        Object.assign({}, state.progress, {
          currentLessonId: lesson.id,
          currentWordIndex: 0
        })
      );
      showView('flashcard', { focus: true });
    });

    setupResetDialog();
  }

  function validateSavedPosition() {
    const lesson = getCurrentLesson();
    if (!lesson) {
      return;
    }
    const maxIndex = Math.max(lesson.words.length - 1, 0);
    const safeIndex = Math.min(Math.max(state.progress.currentWordIndex, 0), maxIndex);
    if (state.progress.currentLessonId !== lesson.id || state.progress.currentWordIndex !== safeIndex) {
      state.progress = window.AppStorage.saveProgress(
        Object.assign({}, state.progress, {
          currentLessonId: lesson.id,
          currentWordIndex: safeIndex
        })
      );
    }
  }

  async function initApp() {
    cacheElements();
    state.lessons = await window.AppData.loadLessons();
    state.progress = window.AppStorage.loadProgress();
    validateSavedPosition();
    bindEvents();
    showView('flashcard');
  }

  document.addEventListener('DOMContentLoaded', initApp);
})();
