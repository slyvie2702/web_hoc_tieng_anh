(function () {
  'use strict';

  const SpeechRecognitionCtor =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;

  let cachedVoices = [];
  let activeRecognition = null;
  let isRecognizing = false;

  function loadVoices() {
    if (!('speechSynthesis' in window)) {
      return;
    }
    cachedVoices = window.speechSynthesis.getVoices() || [];
  }

  if ('speechSynthesis' in window) {
    loadVoices();
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    }
  }

  function pickEnglishVoice() {
    if (!cachedVoices.length) {
      loadVoices();
    }
    return (
      cachedVoices.find(function (voice) {
        return voice.lang && voice.lang.toLowerCase() === 'en-us';
      }) ||
      cachedVoices.find(function (voice) {
        return voice.lang && voice.lang.toLowerCase() === 'en-gb';
      }) ||
      cachedVoices.find(function (voice) {
        return voice.lang && voice.lang.toLowerCase().startsWith('en');
      }) ||
      null
    );
  }

  function speakWord(text, options) {
    const opts = options || {};
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance === 'undefined') {
      return {
        supported: false,
        message: 'Trình duyệt này chưa hỗ trợ đọc giọng nói tự động. Em hãy đọc theo phiên âm bên dưới nhé!'
      };
    }

    try {
      stopSpeaking();
      const utterance = new window.SpeechSynthesisUtterance(text);
      const voice = pickEnglishVoice();
      if (voice) {
        utterance.voice = voice;
      }
      utterance.lang = voice && voice.lang ? voice.lang : 'en-US';
      utterance.rate = opts.slow ? 0.65 : 0.9;
      utterance.pitch = 1;

      utterance.onstart = function () {
        if (typeof opts.onStart === 'function') {
          opts.onStart();
        }
      };

      utterance.onend = function () {
        if (typeof opts.onEnd === 'function') {
          opts.onEnd();
        }
      };

      utterance.onerror = function (event) {
        if (event && (event.error === 'canceled' || event.error === 'interrupted')) {
          if (typeof opts.onEnd === 'function') {
            opts.onEnd();
          }
          return;
        }
        if (typeof opts.onError === 'function') {
          opts.onError('Chưa phát được âm thanh. Em thử bấm lại nút Nghe nhé.');
        }
      };

      window.speechSynthesis.speak(utterance);
      return { supported: true };
    } catch (_error) {
      if (typeof opts.onError === 'function') {
        opts.onError('Chưa phát được âm thanh. Em hãy đọc theo phiên âm bên dưới nhé.');
      }
      return {
        supported: false,
        message: 'Chưa phát được âm thanh. Em hãy đọc theo phiên âm bên dưới nhé.'
      };
    }
  }

  function stopSpeaking() {
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_error) {
        // Bỏ qua lỗi hủy phát âm.
      }
    }
  }

  function normalizeText(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[.,!?;:"'()[\]{}]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function editDistance(a, b) {
    const rows = a.length + 1;
    const cols = b.length + 1;
    const matrix = Array.from({ length: rows }, function () {
      return new Array(cols).fill(0);
    });

    for (let i = 0; i < rows; i += 1) {
      matrix[i][0] = i;
    }
    for (let j = 0; j < cols; j += 1) {
      matrix[0][j] = j;
    }

    for (let i = 1; i < rows; i += 1) {
      for (let j = 1; j < cols; j += 1) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j - 1] + cost
        );
      }
    }
    return matrix[rows - 1][cols - 1];
  }

  function evaluatePronunciation(transcripts, targetWord) {
    const target = normalizeText(targetWord);
    const cleanedList = transcripts.map(normalizeText).filter(Boolean);
    const bestSpoken = cleanedList[0] || '';

    const matched = cleanedList.some(function (spoken) {
      if (spoken === target) {
        return true;
      }
      if (target.length >= 4 && editDistance(spoken, target) <= 1) {
        return true;
      }
      return false;
    });

    return {
      matched: matched,
      spoken: bestSpoken
    };
  }

  function mapRecognitionError(errorCode) {
    switch (errorCode) {
      case 'not-allowed':
      case 'service-not-allowed':
        return 'Trình duyệt chưa được cấp quyền micro. Em hãy cho phép micro hoặc tự luyện đọc to nhé.';
      case 'no-speech':
        return 'Chưa nghe rõ giọng của em. Em bấm Nói và đọc to, chậm hơn một chút nhé.';
      case 'audio-capture':
        return 'Không tìm thấy micro trên thiết bị. Em có thể tự luyện đọc theo phiên âm nhé.';
      case 'network':
        return 'Mạng chưa ổn định để nhận diện giọng nói. Em hãy tự luyện đọc theo nút Nghe nhé.';
      case 'aborted':
        return '';
      default:
        return 'Chưa nhận diện được giọng nói lúc này. Em hãy thử lại nhé.';
    }
  }

  function stopListening() {
    if (activeRecognition) {
      try {
        activeRecognition.abort();
      } catch (_error) {
        // Bỏ qua lỗi khi dừng micro.
      }
      activeRecognition = null;
    }
    isRecognizing = false;
  }

  function stopAll() {
    stopSpeaking();
    stopListening();
  }

  function startListening(targetWord, callbacks) {
    const cb = callbacks || {};

    if (!SpeechRecognitionCtor) {
      if (typeof cb.onUnsupported === 'function') {
        cb.onUnsupported();
      }
      return false;
    }

    if (isRecognizing) {
      stopListening();
      return false;
    }

    stopSpeaking();

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;
      recognition.continuous = false;

      activeRecognition = recognition;
      isRecognizing = true;
      let receivedResult = false;

      recognition.onstart = function () {
        if (typeof cb.onStart === 'function') {
          cb.onStart();
        }
      };

      recognition.onresult = function (event) {
        receivedResult = true;
        const resultItem = event.results && event.results[0];
        const alternatives = [];
        if (resultItem) {
          for (let i = 0; i < resultItem.length; i += 1) {
            if (resultItem[i] && resultItem[i].transcript) {
              alternatives.push(resultItem[i].transcript);
            }
          }
        }
        const evaluation = evaluatePronunciation(alternatives, targetWord);
        if (typeof cb.onResult === 'function') {
          cb.onResult(evaluation);
        }
      };

      recognition.onerror = function (event) {
        const message = mapRecognitionError(event && event.error);
        if (message && typeof cb.onError === 'function') {
          cb.onError(message, event && event.error);
        }
      };

      recognition.onend = function () {
        activeRecognition = null;
        isRecognizing = false;
        if (typeof cb.onEnd === 'function') {
          cb.onEnd(receivedResult);
        }
      };

      recognition.start();
      return true;
    } catch (_error) {
      activeRecognition = null;
      isRecognizing = false;
      if (typeof cb.onUnsupported === 'function') {
        cb.onUnsupported();
      }
      return false;
    }
  }

  window.AppSpeech = {
    speakWord: speakWord,
    stopSpeaking: stopSpeaking,
    startListening: startListening,
    stopListening: stopListening,
    stopAll: stopAll,
    isRecognitionSupported: function () {
      return Boolean(SpeechRecognitionCtor);
    },
    isListening: function () {
      return isRecognizing;
    }
  };
})();
