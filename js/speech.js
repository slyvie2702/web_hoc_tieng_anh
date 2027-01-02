(function () {
  'use strict';

  let cachedVoices = [];

  function loadVoices() {
    if (!window.speechSynthesis) {
      return;
    }
    cachedVoices = window.speechSynthesis.getVoices() || [];
  }

  if (window.speechSynthesis) {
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

  function isTtsSupported() {
    return Boolean(window.speechSynthesis && typeof window.SpeechSynthesisUtterance !== 'undefined');
  }

  function stopSpeaking() {
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (_error) {
        // Bỏ qua lỗi hủy phát âm.
      }
    }
  }

  function speakWord(text, options) {
    const opts = options || {};
    if (!isTtsSupported()) {
      return {
        supported: false,
        message: 'Trình duyệt này chưa hỗ trợ đọc giọng nói tự động. Em hãy đọc theo phiên âm nhé!'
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
        opts.onError('Chưa phát được âm thanh. Em hãy đọc theo phiên âm nhé.');
      }
      return {
        supported: false,
        message: 'Chưa phát được âm thanh. Em hãy đọc theo phiên âm nhé.'
      };
    }
  }

  window.AppSpeech = {
    isTtsSupported: isTtsSupported,
    speakWord: speakWord,
    stopSpeaking: stopSpeaking,
    stopAll: stopSpeaking
  };
})();
