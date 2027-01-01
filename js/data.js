(function () {
  'use strict';

  const FALLBACK_LESSONS = [
    {
      id: 'lesson-1',
      title: 'Bài 1: Chào hỏi & Lớp học',
      subtitle: '6 từ cơ bản mỗi ngày',
      words: [
        {
          id: 'l1-hello',
          word: 'hello',
          phonetic: '/həˈloʊ/',
          vietnamese: 'Xin chào',
          exampleEn: 'Hello! Nice to meet you.',
          exampleVi: 'Xin chào! Rất vui được gặp bạn.',
          image: 'assets/images/hello.svg',
          imageAlt: 'Bàn tay vẫy chào kèm bong bóng chữ Hi'
        },
        {
          id: 'l1-thank-you',
          word: 'thank you',
          phonetic: '/ˈθæŋk juː/',
          vietnamese: 'Cảm ơn',
          exampleEn: 'Thank you for your help.',
          exampleVi: 'Cảm ơn sự giúp đỡ của bạn.',
          image: 'assets/images/thank-you.svg',
          imageAlt: 'Đôi tay nâng trái tim ấm áp thể hiện lời cảm ơn'
        },
        {
          id: 'l1-school',
          word: 'school',
          phonetic: '/skuːl/',
          vietnamese: 'Trường học',
          exampleEn: 'I go to school every morning.',
          exampleVi: 'Tôi đi học mỗi buổi sáng.',
          image: 'assets/images/school.svg',
          imageAlt: 'Ngôi trường có đồng hồ và hàng cây xanh'
        },
        {
          id: 'l1-book',
          word: 'book',
          phonetic: '/bʊk/',
          vietnamese: 'Quyển sách',
          exampleEn: 'This is my English book.',
          exampleVi: 'Đây là quyển sách tiếng Anh của tôi.',
          image: 'assets/images/book.svg',
          imageAlt: 'Quyển sách đang mở với dải đánh dấu trang màu xanh'
        },
        {
          id: 'l1-teacher',
          word: 'teacher',
          phonetic: '/ˈtiːtʃər/',
          vietnamese: 'Giáo viên',
          exampleEn: 'My teacher is very kind.',
          exampleVi: 'Thầy cô giáo của tôi rất tốt bụng.',
          image: 'assets/images/teacher.svg',
          imageAlt: 'Bảng lớp học viết chữ A B C và thước chỉ bảng'
        },
        {
          id: 'l1-friend',
          word: 'friend',
          phonetic: '/frend/',
          vietnamese: 'Bạn bè',
          exampleEn: 'Lan is my best friend.',
          exampleVi: 'Lan là người bạn thân nhất của tôi.',
          image: 'assets/images/friend.svg',
          imageAlt: 'Hai người bạn học sinh mỉm cười đứng cạnh nhau'
        }
      ]
    },
    {
      id: 'lesson-2',
      title: 'Bài 2: Cuộc sống hằng ngày',
      subtitle: '4 từ quen thuộc quanh em',
      words: [
        {
          id: 'l2-water',
          word: 'water',
          phonetic: '/ˈwɔːtər/',
          vietnamese: 'Nước uống',
          exampleEn: 'I drink water every day.',
          exampleVi: 'Tôi uống nước mỗi ngày.',
          image: 'assets/images/water.svg',
          imageAlt: 'Ly nước lọc trong mát kèm giọt nước'
        },
        {
          id: 'l2-family',
          word: 'family',
          phonetic: '/ˈfæməli/',
          vietnamese: 'Gia đình',
          exampleEn: 'I love my family.',
          exampleVi: 'Tôi yêu gia đình của tôi.',
          image: 'assets/images/family.svg',
          imageAlt: 'Mái ấm gia đình với các thành viên bên nhau'
        },
        {
          id: 'l2-food',
          word: 'food',
          phonetic: '/fuːd/',
          vietnamese: 'Thức ăn',
          exampleEn: 'Vietnamese food is delicious.',
          exampleVi: 'Món ăn Việt Nam rất ngon.',
          image: 'assets/images/food.svg',
          imageAlt: 'Tô thức ăn nóng hổi bốc khói kèm đôi đũa'
        },
        {
          id: 'l2-home',
          word: 'home',
          phonetic: '/hoʊm/',
          vietnamese: 'Ngôi nhà',
          exampleEn: 'I walk home after school.',
          exampleVi: 'Tôi đi bộ về nhà sau giờ học.',
          image: 'assets/images/home.svg',
          imageAlt: 'Ngôi nhà ấm cúng với cửa sổ sáng đèn và lối đi'
        }
      ]
    }
  ];

  function cloneLessons(list) {
    if (typeof structuredClone === 'function') {
      return structuredClone(list);
    }
    return list.map(function (lesson) {
      return {
        id: lesson.id,
        title: lesson.title,
        subtitle: lesson.subtitle,
        words: lesson.words.map(function (word) {
          return Object.assign({}, word);
        })
      };
    });
  }

  function getFallbackLessons() {
    return cloneLessons(FALLBACK_LESSONS);
  }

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
          lesson.words.length > 0
        );
      })
    );
  }

  async function loadLessons() {
    try {
      const options = {};
      if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
        options.signal = AbortSignal.timeout(3000);
      }
      const response = await fetch('./data/lessons.json', options);
      if (!response.ok) {
        return getFallbackLessons();
      }
      const parsed = await response.json();
      return isValidLessonsData(parsed) ? parsed : getFallbackLessons();
    } catch (_error) {
      return getFallbackLessons();
    }
  }

  window.AppData = {
    loadLessons: loadLessons,
    getFallbackLessons: getFallbackLessons
  };
})();
