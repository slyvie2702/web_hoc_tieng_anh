(function () {
  'use strict';

  // Nguồn dữ liệu duy nhất: data/lessons.json
  const DATA_URL = './data/lessons.json';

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

  async function loadLessons() {
    const response = await fetch(DATA_URL, { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error('HTTP ' + response.status);
    }
    const parsed = await response.json();
    if (!isValidLessonsData(parsed)) {
      throw new Error('Dữ liệu bài học không hợp lệ');
    }
    return parsed;
  }

  window.AppData = {
    loadLessons: loadLessons
  };
})();
