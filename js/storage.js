(function () {
  'use strict';

  const STORAGE_KEY = 'grade9_english_progress_v1';

  function createDefaultProgress() {
    return {
      currentLessonId: 'lesson-1',
      currentWordIndex: 0,
      learnedWords: [],
      completedLessons: [],
      quizScores: {}
    };
  }

  function normalizeProgress(raw) {
    const fallback = createDefaultProgress();
    if (!raw || typeof raw !== 'object') {
      return fallback;
    }

    const learnedWords = Array.isArray(raw.learnedWords)
      ? raw.learnedWords.filter(function (id) {
          return typeof id === 'string';
        })
      : [];

    const completedLessons = Array.isArray(raw.completedLessons)
      ? raw.completedLessons.filter(function (id) {
          return typeof id === 'string';
        })
      : [];

    const quizScores =
      raw.quizScores && typeof raw.quizScores === 'object' && !Array.isArray(raw.quizScores)
        ? Object.assign({}, raw.quizScores)
        : {};

    return {
      currentLessonId:
        typeof raw.currentLessonId === 'string' && raw.currentLessonId
          ? raw.currentLessonId
          : fallback.currentLessonId,
      currentWordIndex:
        typeof raw.currentWordIndex === 'number' &&
        Number.isInteger(raw.currentWordIndex) &&
        raw.currentWordIndex >= 0
          ? raw.currentWordIndex
          : 0,
      learnedWords: Array.from(new Set(learnedWords)),
      completedLessons: Array.from(new Set(completedLessons)),
      quizScores: quizScores
    };
  }

  function loadProgress() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        return createDefaultProgress();
      }
      return normalizeProgress(JSON.parse(saved));
    } catch (_error) {
      return createDefaultProgress();
    }
  }

  function saveProgress(state) {
    const clean = normalizeProgress(state);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch (_error) {
      // Bỏ qua lỗi khi trình duyệt chặn bộ nhớ cục bộ.
    }
    return clean;
  }

  function markWordLearned(state, wordId) {
    if (!wordId) {
      return state;
    }
    const alreadyLearned = state.learnedWords.includes(wordId);
    const nextLearned = alreadyLearned ? state.learnedWords : state.learnedWords.concat(wordId);
    const nextState = Object.assign({}, state, { learnedWords: nextLearned });
    return saveProgress(nextState);
  }

  function markLessonCompleted(state, lessonId) {
    if (!lessonId) {
      return state;
    }
    const alreadyDone = state.completedLessons.includes(lessonId);
    const nextCompleted = alreadyDone
      ? state.completedLessons
      : state.completedLessons.concat(lessonId);
    const nextState = Object.assign({}, state, { completedLessons: nextCompleted });
    return saveProgress(nextState);
  }

  function saveQuizScore(state, lessonId, score, total) {
    if (!lessonId || typeof score !== 'number' || typeof total !== 'number') {
      return state;
    }
    const prev = state.quizScores[lessonId];
    const shouldUpdate = !prev || score >= prev.score;
    const nextScores = Object.assign({}, state.quizScores);
    if (shouldUpdate) {
      nextScores[lessonId] = { score: score, total: total };
    }
    const nextState = Object.assign({}, state, { quizScores: nextScores });
    return saveProgress(nextState);
  }

  function resetProgress() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (_error) {
      // Bỏ qua lỗi nếu không truy cập được localStorage.
    }
    return createDefaultProgress();
  }

  window.AppStorage = {
    STORAGE_KEY: STORAGE_KEY,
    loadProgress: loadProgress,
    saveProgress: saveProgress,
    markWordLearned: markWordLearned,
    markLessonCompleted: markLessonCompleted,
    saveQuizScore: saveQuizScore,
    resetProgress: resetProgress
  };
})();
