(function () {
  'use strict';

  const STORAGE_KEY = 'grade9_english_progress_v1';

  function createDefaultProgress() {
    return {
      currentLessonId: null,
      positions: {},
      learnedWords: [],
      completedLessons: [],
      hardWords: [],
      quizScores: {},
      lastQuiz: null,
      currentGrammarId: null,
      grammarCompleted: [],
      grammarScores: {},
      lastGrammar: null,
      settings: { slowMode: false, hideMeaning: false }
    };
  }

  function stringList(value) {
    if (!Array.isArray(value)) {
      return [];
    }
    return Array.from(new Set(value.filter(function (id) {
      return typeof id === 'string';
    })));
  }

  function normalizeScores(rawScores) {
    const out = {};
    if (rawScores && typeof rawScores === 'object' && !Array.isArray(rawScores)) {
      Object.keys(rawScores).forEach(function (key) {
        const s = rawScores[key];
        if (s && typeof s.score === 'number' && typeof s.total === 'number') {
          out[key] = { score: s.score, total: s.total };
        }
      });
    }
    return out;
  }

  function normalizeProgress(raw) {
    const fallback = createDefaultProgress();
    if (!raw || typeof raw !== 'object') {
      return fallback;
    }

    const positions = {};
    if (raw.positions && typeof raw.positions === 'object' && !Array.isArray(raw.positions)) {
      Object.keys(raw.positions).forEach(function (key) {
        const v = raw.positions[key];
        if (typeof v === 'number' && Number.isInteger(v) && v >= 0) {
          positions[key] = v;
        }
      });
    } else if (
      typeof raw.currentLessonId === 'string' &&
      typeof raw.currentWordIndex === 'number' &&
      Number.isInteger(raw.currentWordIndex) &&
      raw.currentWordIndex >= 0
    ) {
      positions[raw.currentLessonId] = raw.currentWordIndex;
    }

    let lastQuiz = null;
    if (raw.lastQuiz && typeof raw.lastQuiz === 'object' && typeof raw.lastQuiz.lessonId === 'string') {
      lastQuiz = {
        lessonId: raw.lastQuiz.lessonId,
        score: Number(raw.lastQuiz.score) || 0,
        total: Number(raw.lastQuiz.total) || 0,
        wrong: Array.isArray(raw.lastQuiz.wrong) ? raw.lastQuiz.wrong : []
      };
    }

    let lastGrammar = null;
    if (raw.lastGrammar && typeof raw.lastGrammar === 'object' && typeof raw.lastGrammar.lessonId === 'string') {
      lastGrammar = {
        lessonId: raw.lastGrammar.lessonId,
        score: Number(raw.lastGrammar.score) || 0,
        total: Number(raw.lastGrammar.total) || 0,
        wrong: Array.isArray(raw.lastGrammar.wrong) ? raw.lastGrammar.wrong : []
      };
    }

    const settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};

    return {
      currentLessonId:
        typeof raw.currentLessonId === 'string' && raw.currentLessonId ? raw.currentLessonId : null,
      positions: positions,
      learnedWords: stringList(raw.learnedWords),
      completedLessons: stringList(raw.completedLessons),
      hardWords: stringList(raw.hardWords),
      quizScores: normalizeScores(raw.quizScores),
      lastQuiz: lastQuiz,
      currentGrammarId:
        typeof raw.currentGrammarId === 'string' && raw.currentGrammarId ? raw.currentGrammarId : null,
      grammarCompleted: stringList(raw.grammarCompleted),
      grammarScores: normalizeScores(raw.grammarScores),
      lastGrammar: lastGrammar,
      settings: {
        slowMode: settings.slowMode === true,
        hideMeaning: settings.hideMeaning === true
      }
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

  function addUnique(list, id) {
    return list.includes(id) ? list : list.concat(id);
  }

  function markWordLearned(state, wordId) {
    if (!wordId) return state;
    return saveProgress(Object.assign({}, state, { learnedWords: addUnique(state.learnedWords, wordId) }));
  }

  function markLessonCompleted(state, lessonId) {
    if (!lessonId) return state;
    return saveProgress(Object.assign({}, state, { completedLessons: addUnique(state.completedLessons, lessonId) }));
  }

  function toggleHardWord(state, wordId) {
    if (!wordId) return state;
    const next = state.hardWords.includes(wordId)
      ? state.hardWords.filter(function (id) { return id !== wordId; })
      : state.hardWords.concat(wordId);
    return saveProgress(Object.assign({}, state, { hardWords: next }));
  }

  function addHardWord(state, wordId) {
    if (!wordId || state.hardWords.includes(wordId)) return state;
    return saveProgress(Object.assign({}, state, { hardWords: state.hardWords.concat(wordId) }));
  }

  function setPosition(state, lessonId, index) {
    const positions = Object.assign({}, state.positions);
    positions[lessonId] = Math.max(0, index | 0);
    return saveProgress(Object.assign({}, state, { currentLessonId: lessonId, positions: positions }));
  }

  function setCurrentGrammar(state, lessonId) {
    if (!lessonId) return state;
    return saveProgress(Object.assign({}, state, { currentGrammarId: lessonId }));
  }

  function saveGrammarResult(state, lessonId, score, total, wrong) {
    const prev = state.grammarScores[lessonId];
    const nextScores = Object.assign({}, state.grammarScores);
    if (!prev || score / Math.max(total, 1) >= prev.score / Math.max(prev.total, 1)) {
      nextScores[lessonId] = { score: score, total: total };
    }
    return saveProgress(Object.assign({}, state, {
      currentGrammarId: lessonId,
      grammarCompleted: addUnique(state.grammarCompleted, lessonId),
      grammarScores: nextScores,
      lastGrammar: { lessonId: lessonId, score: score, total: total, wrong: wrong || [] }
    }));
  }

  function saveSettings(state, patch) {
    return saveProgress(Object.assign({}, state, { settings: Object.assign({}, state.settings, patch) }));
  }

  function saveQuizResult(state, lessonId, score, total, wrong) {
    const prev = state.quizScores[lessonId];
    const nextScores = Object.assign({}, state.quizScores);
    if (!prev || score / Math.max(total, 1) >= prev.score / Math.max(prev.total, 1)) {
      nextScores[lessonId] = { score: score, total: total };
    }
    return saveProgress(Object.assign({}, state, {
      quizScores: nextScores,
      lastQuiz: { lessonId: lessonId, score: score, total: total, wrong: wrong || [] }
    }));
  }

  function resetProgress() {
    const fresh = createDefaultProgress();
    const current = loadProgress();
    fresh.settings = current.settings;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (_error) {
      // Bỏ qua lỗi nếu không truy cập được localStorage.
    }
    return saveProgress(fresh);
  }

  window.AppStorage = {
    STORAGE_KEY: STORAGE_KEY,
    loadProgress: loadProgress,
    saveProgress: saveProgress,
    markWordLearned: markWordLearned,
    markLessonCompleted: markLessonCompleted,
    toggleHardWord: toggleHardWord,
    addHardWord: addHardWord,
    setPosition: setPosition,
    setCurrentGrammar: setCurrentGrammar,
    saveGrammarResult: saveGrammarResult,
    saveSettings: saveSettings,
    saveQuizResult: saveQuizResult,
    resetProgress: resetProgress
  };
})();
