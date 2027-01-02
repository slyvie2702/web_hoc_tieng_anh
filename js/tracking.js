(function () {
  'use strict';

  // Dán URL Web app của Google Apps Script (kết thúc bằng /exec) vào đây.
  // Để trống = tắt theo dõi, web vẫn chạy bình thường.
  const TRACKING_URL = 'https://script.google.com/macros/s/AKfycbxyDSFzHGopWJlLmaxK_AxOoA1jx3mQ6uRXXuAWgP6WW2pDvVKYEy-BCv9L-TFYcwk_/exec';

  const NAME_KEY = 'grade9_english_student_name_v1';
  const DEVICE_KEY = 'grade9_english_device_id_v1';
  const QUEUE_KEY = 'grade9_english_tracking_queue_v1';
  const OPEN_DAY_KEY = 'grade9_english_tracking_open_day_v1';
  const MAX_QUEUE = 200;
  const MAX_NAME = 40;
  const TIME_ZONE = 'Asia/Saigon';

  let flushing = false;

  function read(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_error) {
      return null;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (_error) {
      return false;
    }
  }

  function isEnabled() {
    return typeof TRACKING_URL === 'string' && /^https?:\/\//.test(TRACKING_URL.trim());
  }

  function cleanName(value) {
    return String(value || '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
  }

  function getName() {
    return cleanName(read(NAME_KEY));
  }

  function setName(value) {
    const name = cleanName(value);
    if (name) write(NAME_KEY, name);
    return name;
  }

  function randomId() {
    try {
      if (window.crypto && typeof window.crypto.randomUUID === 'function') {
        return window.crypto.randomUUID();
      }
    } catch (_error) {
      // Dùng cách tạo mã dự phòng bên dưới.
    }
    return 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function getDeviceId() {
    let id = read(DEVICE_KEY);
    if (!id) {
      id = randomId();
      write(DEVICE_KEY, id);
    }
    return id;
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  // Giờ địa phương Asia/Saigon (UTC+7, không có giờ mùa hè).
  function saigonParts(date) {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: TIME_ZONE,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        hourCycle: 'h23'
      }).formatToParts(date);
      const map = {};
      parts.forEach(function (p) { map[p.type] = p.value; });
      return map;
    } catch (_error) {
      const shifted = new Date(date.getTime() + 7 * 3600 * 1000);
      return {
        year: String(shifted.getUTCFullYear()),
        month: pad(shifted.getUTCMonth() + 1),
        day: pad(shifted.getUTCDate()),
        hour: pad(shifted.getUTCHours()),
        minute: pad(shifted.getUTCMinutes()),
        second: pad(shifted.getUTCSeconds())
      };
    }
  }

  function localTimeString(date) {
    const p = saigonParts(date);
    return p.year + '-' + p.month + '-' + p.day + ' ' + p.hour + ':' + p.minute + ':' + p.second;
  }

  function localIsoString(date) {
    return localTimeString(date).replace(' ', 'T') + '+07:00';
  }

  function localDay(date) {
    return localTimeString(date).slice(0, 10);
  }

  function shortUserAgent() {
    const ua = String(navigator.userAgent || '');
    let os = 'Khác';
    if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS';
    else if (/Android/.test(ua)) os = 'Android';
    else if (/Windows/.test(ua)) os = 'Windows';
    else if (/Mac OS X/.test(ua)) os = 'macOS';
    else if (/Linux/.test(ua)) os = 'Linux';
    let browser = '';
    if (/Edg\//.test(ua)) browser = 'Edge';
    else if (/SamsungBrowser/.test(ua)) browser = 'Samsung Internet';
    else if (/CriOS|Chrome\//.test(ua)) browser = 'Chrome';
    else if (/FxiOS|Firefox\//.test(ua)) browser = 'Firefox';
    else if (/Safari\//.test(ua)) browser = 'Safari';
    const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches ? ' (PWA)' : '';
    return (os + (browser ? ' ' + browser : '') + standalone).slice(0, 60);
  }

  function readQueue() {
    try {
      const parsed = JSON.parse(read(QUEUE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.filter(function (item) { return item && typeof item === 'object'; }) : [];
    } catch (_error) {
      return [];
    }
  }

  function writeQueue(queue) {
    write(QUEUE_KEY, JSON.stringify(queue.slice(-MAX_QUEUE)));
  }

  function enqueue(payload) {
    const queue = readQueue();
    queue.push(payload);
    writeQueue(queue);
  }

  function post(payload) {
    return fetch(TRACKING_URL.trim(), {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      keepalive: true
    });
  }

  // Gửi lần lượt các sự kiện đang chờ. Gặp lỗi mạng thì giữ lại để gửi sau.
  async function flush() {
    if (!isEnabled() || flushing) return;
    if (navigator.onLine === false) return;
    flushing = true;
    try {
      let queue = readQueue();
      while (queue.length) {
        const item = queue[0];
        try {
          await post(item);
        } catch (_error) {
          break;
        }
        queue = readQueue();
        const index = queue.findIndex(function (q) { return q && q.eventId === item.eventId; });
        if (index >= 0) queue.splice(index, 1);
        else queue.shift();
        writeQueue(queue);
      }
    } finally {
      flushing = false;
    }
  }

  function buildPayload(event, data) {
    const now = new Date();
    const info = data || {};
    const payload = {
      eventId: randomId(),
      event: event,
      studentName: getName(),
      deviceId: getDeviceId(),
      unitId: info.unitId || '',
      lessonId: info.lessonId || '',
      lessonTitle: info.lessonTitle || '',
      title: info.title || '',
      group: info.group || '',
      score: typeof info.score === 'number' ? info.score : '',
      total: typeof info.total === 'number' ? info.total : '',
      wrongWords: Array.isArray(info.wrongWords) ? info.wrongWords : [],
      wrongQuestions: Array.isArray(info.wrongQuestions) ? info.wrongQuestions : [],
      quizTypes: Array.isArray(info.quizTypes) ? info.quizTypes : [],
      learnedCount: typeof info.learnedCount === 'number' ? info.learnedCount : '',
      lessonWordCount: typeof info.lessonWordCount === 'number' ? info.lessonWordCount : '',
      totalLearned: typeof info.totalLearned === 'number' ? info.totalLearned : '',
      completedLessons: typeof info.completedLessons === 'number' ? info.completedLessons : '',
      completedGrammar: typeof info.completedGrammar === 'number' ? info.completedGrammar : '',
      hardWordsCount: typeof info.hardWordsCount === 'number' ? info.hardWordsCount : '',
      timestamp: localIsoString(now),
      timestampUtc: now.toISOString(),
      localTime: localTimeString(now),
      timeZone: TIME_ZONE,
      userAgent: shortUserAgent()
    };
    return payload;
  }

  function track(event, data) {
    if (!isEnabled()) return;
    try {
      enqueue(buildPayload(event, data));
      flush();
    } catch (_error) {
      // Theo dõi không được làm ảnh hưởng việc học.
    }
  }

  function trackAppOpen(data) {
    if (!isEnabled()) return;
    const today = localDay(new Date());
    if (read(OPEN_DAY_KEY) === today) {
      flush();
      return;
    }
    write(OPEN_DAY_KEY, today);
    track('app_open', data);
  }

  window.addEventListener('online', function () { flush(); });

  window.AppTracking = {
    isEnabled: isEnabled,
    getName: getName,
    setName: setName,
    getDeviceId: getDeviceId,
    track: track,
    trackAppOpen: trackAppOpen,
    flush: flush,
    queueLength: function () { return readQueue().length; }
  };
})();
