(function () {
  'use strict';

  const LESSONS_URL = './data/lessons.json';
  const GRAMMAR_URL = './data/grammar.json';

  function isValidLessonsData(data) {
    return (
      Array.isArray(data) &&
      data.length > 0 &&
      data.every(function (lesson) {
        return (
          lesson &&
          typeof lesson.id === 'string' &&
          typeof lesson.title === 'string' &&
          Array.isArray(lesson.words) &&
          lesson.words.length > 0 &&
          lesson.words.every(function (word) {
            return word && typeof word.id === 'string' && typeof word.word === 'string';
          })
        );
      })
    );
  }

  function isValidGrammarData(data) {
    return (
      data &&
      typeof data === 'object' &&
      Array.isArray(data.groups) &&
      Array.isArray(data.lessons) &&
      data.lessons.length > 0 &&
      data.lessons.every(function (lesson) {
        return (
          lesson &&
          typeof lesson.id === 'string' &&
          typeof lesson.title === 'string' &&
          Array.isArray(lesson.exercises) &&
          lesson.exercises.length > 0
        );
      })
    );
  }

  async function loadLessons() {
    const response = await fetch(LESSONS_URL, { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error('HTTP ' + response.status);
    }
    const parsed = await response.json();
    if (!isValidLessonsData(parsed)) {
      throw new Error('Dữ liệu bài học từ vựng không hợp lệ');
    }
    return parsed;
  }

  async function loadGrammar() {
    const response = await fetch(GRAMMAR_URL, { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error('HTTP ' + response.status);
    }
    const parsed = await response.json();
    if (!isValidGrammarData(parsed)) {
      throw new Error('Dữ liệu bài học ngữ pháp không hợp lệ');
    }
    return parsed;
  }

  window.AppData = {
    loadLessons: loadLessons,
    loadGrammar: loadGrammar
  };
})();
