const CACHE_VERSION = 'ta9-v6';
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./credits.html",
  "./manifest.webmanifest",
  "./favicon.ico",
  "./assets/icons/favicon.svg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/apple-touch-icon.png",
  "./css/style.css",
  "./js/data.js",
  "./js/storage.js",
  "./js/speech.js",
  "./js/tracking.js",
  "./js/app.js",
  "./data/lessons.json",
  "./data/grammar.json"
];
const IMAGE_ASSETS = [
  "./assets/images/unit-1-artisan.webp",
  "./assets/images/unit-1-community.webp",
  "./assets/images/unit-1-cover.webp",
  "./assets/images/unit-1-electrician.webp",
  "./assets/images/unit-1-facilities.webp",
  "./assets/images/unit-1-handicraft.webp",
  "./assets/images/unit-1-playground.webp",
  "./assets/images/unit-1-pottery.webp",
  "./assets/images/unit-1-suburb.webp",
  "./assets/images/unit-10-cover.webp",
  "./assets/images/unit-10-ecosystem.webp",
  "./assets/images/unit-10-endangered.webp",
  "./assets/images/unit-10-forest.webp",
  "./assets/images/unit-10-ocean.webp",
  "./assets/images/unit-10-planet.webp",
  "./assets/images/unit-10-pollution.webp",
  "./assets/images/unit-10-recycle.webp",
  "./assets/images/unit-10-wildlife.webp",
  "./assets/images/unit-11-camera.webp",
  "./assets/images/unit-11-cover.webp",
  "./assets/images/unit-11-headphones.webp",
  "./assets/images/unit-11-laptop.webp",
  "./assets/images/unit-11-printer.webp",
  "./assets/images/unit-11-smartphone.webp",
  "./assets/images/unit-11-smartwatch.webp",
  "./assets/images/unit-11-tablet.webp",
  "./assets/images/unit-11-touchscreen.webp",
  "./assets/images/unit-12-architect.webp",
  "./assets/images/unit-12-career.webp",
  "./assets/images/unit-12-chef.webp",
  "./assets/images/unit-12-cover.webp",
  "./assets/images/unit-12-designer.webp",
  "./assets/images/unit-12-mechanic.webp",
  "./assets/images/unit-12-programmer.webp",
  "./assets/images/unit-12-surgeon.webp",
  "./assets/images/unit-12-tailor.webp",
  "./assets/images/unit-2-convenient.webp",
  "./assets/images/unit-2-cover.webp",
  "./assets/images/unit-2-crowded.webp",
  "./assets/images/unit-2-downtown.webp",
  "./assets/images/unit-2-nightlife.webp",
  "./assets/images/unit-2-pavement.webp",
  "./assets/images/unit-2-skyscraper.webp",
  "./assets/images/unit-2-subway.webp",
  "./assets/images/unit-2-traffic-jam.webp",
  "./assets/images/unit-3-balanced.webp",
  "./assets/images/unit-3-cover.webp",
  "./assets/images/unit-3-diet.webp",
  "./assets/images/unit-3-exercise.webp",
  "./assets/images/unit-3-sleep.webp",
  "./assets/images/unit-3-stress.webp",
  "./assets/images/unit-3-teenager.webp",
  "./assets/images/unit-3-vegetable.webp",
  "./assets/images/unit-3-vitamin.webp",
  "./assets/images/unit-4-ancestor.webp",
  "./assets/images/unit-4-cover.webp",
  "./assets/images/unit-4-custom.webp",
  "./assets/images/unit-4-festival.webp",
  "./assets/images/unit-4-heritage.webp",
  "./assets/images/unit-4-memory.webp",
  "./assets/images/unit-4-monument.webp",
  "./assets/images/unit-4-preserve.webp",
  "./assets/images/unit-4-tradition.webp",
  "./assets/images/unit-5-adventure.webp",
  "./assets/images/unit-5-challenge.webp",
  "./assets/images/unit-5-cover.webp",
  "./assets/images/unit-5-discover.webp",
  "./assets/images/unit-5-experience.webp",
  "./assets/images/unit-5-explore.webp",
  "./assets/images/unit-5-journey.webp",
  "./assets/images/unit-5-memorable.webp",
  "./assets/images/unit-5-volunteer.webp",
  "./assets/images/unit-6-countryside.webp",
  "./assets/images/unit-6-cover.webp",
  "./assets/images/unit-6-entertainment.webp",
  "./assets/images/unit-6-generation.webp",
  "./assets/images/unit-6-household.webp",
  "./assets/images/unit-6-lifestyle.webp",
  "./assets/images/unit-6-modern.webp",
  "./assets/images/unit-6-toy.webp",
  "./assets/images/unit-6-traditional.webp",
  "./assets/images/unit-7-bay.webp",
  "./assets/images/unit-7-canyon.webp",
  "./assets/images/unit-7-cave.webp",
  "./assets/images/unit-7-cover.webp",
  "./assets/images/unit-7-island.webp",
  "./assets/images/unit-7-landscape.webp",
  "./assets/images/unit-7-mountain.webp",
  "./assets/images/unit-7-waterfall.webp",
  "./assets/images/unit-7-wonder.webp",
  "./assets/images/unit-8-accommodation.webp",
  "./assets/images/unit-8-cover.webp",
  "./assets/images/unit-8-destination.webp",
  "./assets/images/unit-8-luggage.webp",
  "./assets/images/unit-8-passport.webp",
  "./assets/images/unit-8-souvenir.webp",
  "./assets/images/unit-8-tour-guide.webp",
  "./assets/images/unit-8-tourism.webp",
  "./assets/images/unit-8-tourist.webp",
  "./assets/images/unit-9-accent.webp",
  "./assets/images/unit-9-communicate.webp",
  "./assets/images/unit-9-cover.webp",
  "./assets/images/unit-9-dialect.webp",
  "./assets/images/unit-9-dictionary.webp",
  "./assets/images/unit-9-fluent.webp",
  "./assets/images/unit-9-pronunciation.webp",
  "./assets/images/unit-9-translate.webp",
  "./assets/images/unit-9-vocabulary.webp"
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function (cache) {
      return cache.addAll(CORE_ASSETS).then(function () {
        return Promise.allSettled(IMAGE_ASSETS.map(function (url) {
          return cache.add(url);
        }));
      });
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k !== CACHE_VERSION;
      }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') {
    return;
  }
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || /(^|\.)script\.google\.com$/.test(url.hostname) || /(^|\.)googleusercontent\.com$/.test(url.hostname)) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(function (response) {
        const copy = response.clone();
        caches.open(CACHE_VERSION).then(function (cache) {
          cache.put(url.pathname.endsWith('credits.html') ? './credits.html' : './index.html', copy);
        });
        return response;
      }).catch(function () {
        return caches.match(url.pathname.endsWith('credits.html') ? './credits.html' : './index.html');
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(function (cached) {
      if (cached) {
        return cached;
      }
      return fetch(request).then(function (response) {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      });
    })
  );
});
