(function () {
  'use strict';

  var STORAGE_LAST = 'cn12_last_read';
  var STORAGE_PAGES = 'cn12_lesson_pages';
  var STORAGE_RATE = 'cn12_rate';
  var STORAGE_AUTO = 'cn12_auto_next';

  /* ---------- Safe storage helpers ---------- */
  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      // Ignore storage errors in restricted environments
    }
  }

  function readJsonStorage(key, fallback) {
    var raw = storageGet(key);
    if (!raw) return fallback;
    try {
      var parsed = JSON.parse(raw);
      return parsed !== null && typeof parsed === 'object' ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function isAquaLesson(baiSo) {
    return baiSo >= 8;
  }

  function splitSentencesSpans(text) {
    var spans = [];
    var re = /[^.!?]+(?:[.!?]+(?:\s+|$)|$)/g;
    var match;
    var pos = 0;
    while ((match = re.exec(text)) !== null) {
      if (match[0].length === 0) {
        re.lastIndex++;
        continue;
      }
      var start = match.index;
      var end = start + match[0].length;
      if (start > pos) start = pos;
      spans.push({ charStart: start, charEnd: end });
      pos = end;
    }
    if (pos < text.length) {
      if (spans.length > 0) {
        spans[spans.length - 1].charEnd = text.length;
      } else {
        spans.push({ charStart: 0, charEnd: text.length });
      }
    }
    return spans;
  }

  function loadBookData() {
    return fetch('noi-dung.json').then(function (res) {
      if (!res.ok) {
        throw new Error('Không thể tải dữ liệu sách.');
      }
      return res.json();
    });
  }

  /* ==========================================
     INDEX PAGE (index.html)
     ========================================== */
  function initIndexPage(data) {
    var titleEl = document.getElementById('book-title');
    var subtitleEl = document.getElementById('book-subtitle');
    var rootEl = document.getElementById('catalog-root');
    var resumeBanner = document.getElementById('resume-banner');
    var resumeTitle = document.getElementById('resume-title');
    var resumeLink = document.getElementById('resume-link');

    if (titleEl && data.ten_sach) {
      titleEl.textContent = data.ten_sach;
      document.title = data.ten_sach;
    }
    if (subtitleEl && data.phu_de) {
      subtitleEl.textContent = data.phu_de;
    }

    var baiBySo = {};
    data.bai.forEach(function (b) {
      baiBySo[b.so] = b;
    });

    var savedPages = readJsonStorage(STORAGE_PAGES, {});
    var lastRead = readJsonStorage(STORAGE_LAST, null);

    if (lastRead && baiBySo[lastRead.bai] && resumeBanner && resumeTitle && resumeLink) {
      var lastLesson = baiBySo[lastRead.bai];
      var lastPageNum = Math.min(Math.max(1, (lastRead.trang || 0) + 1), lastLesson.trang.length);
      resumeBanner.classList.remove('theme-forest', 'theme-aqua');
      resumeBanner.classList.add(isAquaLesson(lastLesson.so) ? 'theme-aqua' : 'theme-forest');
      resumeTitle.textContent =
        'Bài ' + lastLesson.so + ': ' + lastLesson.ten + ' (Trang ' + lastPageNum + '/' + lastLesson.trang.length + ')';
      resumeLink.href = 'doc.html#bai-' + lastLesson.so;
      resumeBanner.hidden = false;
    }

    var parts = [
      {
        title: 'Phần Lâm nghiệp',
        meta: 'Bài 1 – 7',
        theme: 'theme-forest',
        chapters: data.chuong.filter(function (c) {
          return c.bai.every(function (n) {
            return n <= 7;
          });
        })
      },
      {
        title: 'Phần Thủy sản',
        meta: 'Bài 8 – 12',
        theme: 'theme-aqua',
        chapters: data.chuong.filter(function (c) {
          return c.bai.every(function (n) {
            return n >= 8;
          });
        })
      }
    ];

    rootEl.innerHTML = '';

    parts.forEach(function (part) {
      var section = document.createElement('section');
      section.className = 'part-section ' + part.theme;

      var header = document.createElement('div');
      header.className = 'part-header';

      var dot = document.createElement('span');
      dot.className = 'part-header__dot';
      dot.setAttribute('aria-hidden', 'true');

      var h2 = document.createElement('h2');
      h2.className = 'part-header__title';
      h2.textContent = part.title;

      var meta = document.createElement('span');
      meta.className = 'part-header__meta';
      meta.textContent = part.meta;

      header.appendChild(dot);
      header.appendChild(h2);
      header.appendChild(meta);
      section.appendChild(header);

      var grid = document.createElement('div');
      grid.className = 'chapters-grid';

      part.chapters.forEach(function (chuong) {
        var card = document.createElement('div');
        card.className = 'chapter-card';

        var cardHead = document.createElement('div');
        cardHead.className = 'chapter-card__head';

        var numSpan = document.createElement('span');
        numSpan.className = 'chapter-card__num';
        numSpan.textContent = 'Chương ' + chuong.so;

        var chTitle = document.createElement('h3');
        chTitle.className = 'chapter-card__title';
        chTitle.textContent = chuong.ten;

        cardHead.appendChild(numSpan);
        cardHead.appendChild(chTitle);
        card.appendChild(cardHead);

        var ul = document.createElement('ul');
        ul.className = 'lesson-list';

        chuong.bai.forEach(function (baiSo) {
          var bai = baiBySo[baiSo];
          if (!bai) return;

          var li = document.createElement('li');
          var link = document.createElement('a');
          link.className = 'lesson-link';
          link.href = 'doc.html#bai-' + bai.so;

          var badge = document.createElement('span');
          badge.className = 'lesson-link__num';
          badge.textContent = 'Bài ' + bai.so;

          var body = document.createElement('div');
          body.className = 'lesson-link__body';

          var nameDiv = document.createElement('div');
          nameDiv.className = 'lesson-link__title';
          nameDiv.textContent = bai.ten;

          var metaDiv = document.createElement('div');
          metaDiv.className = 'lesson-link__meta';

          var countSpan = document.createElement('span');
          countSpan.textContent = bai.trang.length + ' trang';
          metaDiv.appendChild(countSpan);

          var savedIdx = savedPages[String(bai.so)];
          if (typeof savedIdx === 'number' && savedIdx >= 0 && savedIdx < bai.trang.length) {
            var progSpan = document.createElement('span');
            progSpan.className = 'lesson-link__progress';
            progSpan.textContent = 'Đang đọc trang ' + (savedIdx + 1) + '/' + bai.trang.length;
            metaDiv.appendChild(progSpan);
          }

          body.appendChild(nameDiv);
          body.appendChild(metaDiv);

          var arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          arrow.setAttribute('class', 'lesson-link__arrow');
          arrow.setAttribute('viewBox', '0 0 24 24');
          arrow.setAttribute('fill', 'none');
          arrow.setAttribute('stroke', 'currentColor');
          arrow.setAttribute('stroke-width', '2.2');
          arrow.setAttribute('stroke-linecap', 'round');
          arrow.setAttribute('stroke-linejoin', 'round');
          arrow.setAttribute('aria-hidden', 'true');
          var poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
          poly.setAttribute('points', '9 18 15 12 9 6');
          arrow.appendChild(poly);

          link.appendChild(badge);
          link.appendChild(body);
          link.appendChild(arrow);
          li.appendChild(link);
          ul.appendChild(li);
        });

        card.appendChild(ul);
        grid.appendChild(card);
      });

      section.appendChild(grid);
      rootEl.appendChild(section);
    });
  }

  /* ==========================================
     READER PAGE (doc.html)
     ========================================== */
  function initReaderPage(data) {
    var lessonBadgeEl = document.getElementById('lesson-badge');
    var lessonTitleEl = document.getElementById('lesson-title');
    var pageCounterEl = document.getElementById('page-counter');
    var progressBarEl = document.getElementById('progress-bar');
    var progressFillEl = document.getElementById('progress-fill');
    var pageCardEl = document.getElementById('page-card');
    var pageImageEl = document.getElementById('page-image');
    var pageMediaEl = document.getElementById('page-media');
    var pagePlaceholderEl = document.getElementById('page-placeholder');
    var placeholderCaptionEl = document.getElementById('placeholder-caption');
    var pageTitleEl = document.getElementById('page-title');
    var keypointsListEl = document.getElementById('keypoints-list');
    var readingTextEl = document.getElementById('reading-text');
    var audioNoticeEl = document.getElementById('audio-notice');
    var btnPrev = document.getElementById('btn-prev');
    var btnNext = document.getElementById('btn-next');
    var btnPlay = document.getElementById('btn-play');
    var btnPlayLabel = document.getElementById('btn-play-label');
    var iconPlay = document.getElementById('icon-play');
    var iconPause = document.getElementById('icon-pause');
    var btnAutoNext = document.getElementById('btn-auto-next');
    var speedButtons = Array.prototype.slice.call(document.querySelectorAll('.speed-btn'));
    var prevLessonLink = document.getElementById('prev-lesson-link');
    var prevLessonLabel = document.getElementById('prev-lesson-label');
    var nextLessonLink = document.getElementById('next-lesson-link');
    var nextLessonLabel = document.getElementById('next-lesson-label');

    var baiBySo = {};
    var baiOrder = [];
    data.bai.forEach(function (b) {
      baiBySo[b.so] = b;
      baiOrder.push(b.so);
    });

    // Reader state
    var state = {
      baiSo: 1,
      pageIdx: 0,
      rate: 1,
      autoNext: false,
      isPlaying: false,
      mode: 'idle', // 'idle' | 'mp3' | 'speech'
      sentences: [], // [{charStart, charEnd, start?, end?, text}]
      sentenceEls: [],
      activeSentenceIdx: -1,
      mp3Failed: false,
      speechSentenceIdx: 0,
      speechRunId: 0,
      autoNextTimer: null,
      rafId: null,
      renderToken: 0
    };

    // Load saved preferences
    var savedRate = parseFloat(storageGet(STORAGE_RATE));
    if (savedRate === 0.8 || savedRate === 1 || savedRate === 1.2) {
      state.rate = savedRate;
    }
    state.autoNext = storageGet(STORAGE_AUTO) === '1';

    // Shared HTMLAudioElement
    var audio = new Audio();
    audio.preload = 'auto';

    function updateRateUI() {
      speedButtons.forEach(function (btn) {
        var r = parseFloat(btn.getAttribute('data-rate'));
        btn.setAttribute('aria-pressed', r === state.rate ? 'true' : 'false');
      });
    }

    function updateAutoUI() {
      btnAutoNext.setAttribute('aria-pressed', state.autoNext ? 'true' : 'false');
    }

    function updatePlayButtonUI() {
      if (state.isPlaying) {
        iconPlay.setAttribute('hidden', '');
        iconPause.removeAttribute('hidden');
        btnPlayLabel.textContent = 'Tạm dừng';
        btnPlay.setAttribute('aria-label', 'Tạm dừng đọc');
      } else {
        iconPlay.removeAttribute('hidden');
        iconPause.setAttribute('hidden', '');
        btnPlayLabel.textContent = 'Nghe';
        btnPlay.setAttribute('aria-label', 'Nghe đọc trang này');
      }
    }

    function showNotice(msg) {
      if (!msg) {
        audioNoticeEl.hidden = true;
        audioNoticeEl.textContent = '';
      } else {
        audioNoticeEl.textContent = msg;
        audioNoticeEl.hidden = false;
      }
    }

    function setActiveSentence(idx) {
      if (state.activeSentenceIdx === idx) return;
      if (state.activeSentenceIdx >= 0 && state.sentenceEls[state.activeSentenceIdx]) {
        state.sentenceEls[state.activeSentenceIdx].classList.remove('is-active');
      }
      state.activeSentenceIdx = idx;
      if (idx >= 0 && state.sentenceEls[idx]) {
        var el = state.sentenceEls[idx];
        el.classList.add('is-active');
        // Keep active sentence comfortably visible
        var rect = el.getBoundingClientRect();
        var topLimit = 72;
        var bottomLimit = window.innerHeight - 92;
        if (rect.top < topLimit || rect.bottom > bottomLimit) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    }

    function clearAutoTimer() {
      if (state.autoNextTimer) {
        clearTimeout(state.autoNextTimer);
        state.autoNextTimer = null;
      }
    }

    function stopRaf() {
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
    }

    function stopPlayback(resetPosition) {
      clearAutoTimer();
      stopRaf();
      state.speechRunId++;
      if (!audio.paused) {
        audio.pause();
      }
      if (resetPosition) {
        try {
          audio.currentTime = 0;
        } catch (e) {
          // Audio may not be ready yet
        }
        state.speechSentenceIdx = 0;
        setActiveSentence(-1);
      }
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch (e) {
          // Ignore synthesis cancel errors
        }
      }
      state.isPlaying = false;
      updatePlayButtonUI();
    }

    function saveReadingProgress() {
      var pages = readJsonStorage(STORAGE_PAGES, {});
      pages[String(state.baiSo)] = state.pageIdx;
      storageSet(STORAGE_PAGES, JSON.stringify(pages));
      storageSet(
        STORAGE_LAST,
        JSON.stringify({
          bai: state.baiSo,
          trang: state.pageIdx
        })
      );
    }

    function parseBaiFromHash() {
      var hash = window.location.hash || '';
      var match = hash.match(/bai-(\d+)/i);
      if (match) {
        var num = parseInt(match[1], 10);
        if (baiBySo[num]) return num;
      }
      var last = readJsonStorage(STORAGE_LAST, null);
      if (last && baiBySo[last.bai]) return last.bai;
      return baiOrder[0] || 1;
    }

    function getCurrentLesson() {
      return baiBySo[state.baiSo] || data.bai[0];
    }

    function getCurrentPage() {
      var lesson = getCurrentLesson();
      return lesson.trang[state.pageIdx] || lesson.trang[0];
    }

    function stemFor(baiSo, pageIdx) {
      return 'bai-' + pad2(baiSo) + '-trang-' + pad2(pageIdx + 1);
    }

    function renderSentences(text, timingData) {
      var list = null;
      if (timingData && Array.isArray(timingData.sentences) && timingData.sentences.length > 0) {
        var reconstructed = '';
        var valid = true;
        for (var i = 0; i < timingData.sentences.length; i++) {
          var item = timingData.sentences[i];
          if (typeof item.charStart !== 'number' || typeof item.charEnd !== 'number') {
            valid = false;
            break;
          }
          reconstructed += text.slice(item.charStart, item.charEnd);
        }
        if (valid && reconstructed === text) {
          list = timingData.sentences.map(function (s) {
            return {
              charStart: s.charStart,
              charEnd: s.charEnd,
              start: typeof s.start === 'number' ? s.start : null,
              end: typeof s.end === 'number' ? s.end : null,
              text: text.slice(s.charStart, s.charEnd)
            };
          });
        }
      }

      if (!list) {
        list = splitSentencesSpans(text).map(function (sp) {
          return {
            charStart: sp.charStart,
            charEnd: sp.charEnd,
            start: null,
            end: null,
            text: text.slice(sp.charStart, sp.charEnd)
          };
        });
      }

      state.sentences = list;
      state.sentenceEls = [];
      state.activeSentenceIdx = -1;
      readingTextEl.innerHTML = '';

      list.forEach(function (sent, idx) {
        var span = document.createElement('span');
        span.className = 'sentence';
        span.dataset.index = String(idx);
        span.textContent = sent.text;
        span.addEventListener('click', function () {
          jumpToSentence(idx);
        });
        readingTextEl.appendChild(span);
        state.sentenceEls.push(span);
      });
    }

    function computeActiveSentenceForTime(currentTime, duration) {
      var list = state.sentences;
      if (!list.length) return -1;

      var hasExact = list[0].start !== null;
      if (hasExact) {
        var active = 0;
        for (var i = 0; i < list.length; i++) {
          if (currentTime + 0.08 >= list[i].start) {
            active = i;
          } else {
            break;
          }
        }
        return active;
      }

      // Proportional fallback by sentence character length
      if (!duration || !isFinite(duration) || duration <= 0) return 0;
      var totalChars = 0;
      for (var j = 0; j < list.length; j++) {
        totalChars += Math.max(1, list[j].text.trim().length);
      }
      var target = (Math.min(currentTime, duration) / duration) * totalChars;
      var acc = 0;
      for (var k = 0; k < list.length; k++) {
        acc += Math.max(1, list[k].text.trim().length);
        if (target <= acc) return k;
      }
      return list.length - 1;
    }

    function syncHighlightLoop() {
      if (!state.isPlaying || state.mode !== 'mp3') {
        stopRaf();
        return;
      }
      var idx = computeActiveSentenceForTime(audio.currentTime, audio.duration);
      setActiveSentence(idx);
      state.rafId = requestAnimationFrame(syncHighlightLoop);
    }

    function handlePageFinishedReading() {
      state.isPlaying = false;
      stopRaf();
      updatePlayButtonUI();
      setActiveSentence(-1);
      state.speechSentenceIdx = 0;

      var lesson = getCurrentLesson();
      if (state.autoNext && state.pageIdx < lesson.trang.length - 1) {
        clearAutoTimer();
        state.autoNextTimer = setTimeout(function () {
          state.autoNextTimer = null;
          goToPage(state.pageIdx + 1, true);
        }, 700);
      }
    }

    /* ---------- Web Speech API Fallback ---------- */
    function pickVietnameseVoice() {
      if (!('speechSynthesis' in window)) return null;
      var voices = window.speechSynthesis.getVoices() || [];
      for (var i = 0; i < voices.length; i++) {
        if ((voices[i].lang || '').toLowerCase().indexOf('vi') === 0) {
          return voices[i];
        }
      }
      return null;
    }

    function startWebSpeech(startIndex) {
      if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance === 'undefined') {
        showNotice('Trình duyệt hiện chưa hỗ trợ đọc tự động. Em có thể đọc trực tiếp lời đọc bên dưới nhé.');
        state.isPlaying = false;
        updatePlayButtonUI();
        return;
      }

      var viVoice = pickVietnameseVoice();
      var allVoices = window.speechSynthesis.getVoices() || [];
      if (!viVoice && allVoices.length > 0) {
        showNotice('Thiết bị chưa có sẵn giọng đọc tiếng Việt. Em vẫn có thể đọc trực tiếp lời đọc bên dưới nhé.');
        state.isPlaying = false;
        updatePlayButtonUI();
        return;
      }

      showNotice('Đang đọc bằng giọng đọc của trình duyệt.');
      state.mode = 'speech';
      state.isPlaying = true;
      updatePlayButtonUI();

      var runId = ++state.speechRunId;
      state.speechSentenceIdx = typeof startIndex === 'number' ? startIndex : state.speechSentenceIdx;
      if (state.speechSentenceIdx >= state.sentences.length) {
        state.speechSentenceIdx = 0;
      }

      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        // Ignore
      }

      function speakNext() {
        if (runId !== state.speechRunId || !state.isPlaying) return;
        var idx = state.speechSentenceIdx;
        if (idx >= state.sentences.length) {
          handlePageFinishedReading();
          return;
        }
        var text = state.sentences[idx].text.trim();
        if (!text) {
          state.speechSentenceIdx++;
          speakNext();
          return;
        }

        var utt = new SpeechSynthesisUtterance(text);
        utt.lang = 'vi-VN';
        utt.rate = state.rate;
        var voiceNow = pickVietnameseVoice();
        if (voiceNow) utt.voice = voiceNow;

        utt.onstart = function () {
          if (runId !== state.speechRunId) return;
          setActiveSentence(idx);
        };

        utt.onend = function () {
          if (runId !== state.speechRunId) return;
          state.speechSentenceIdx = idx + 1;
          speakNext();
        };

        utt.onerror = function (ev) {
          if (runId !== state.speechRunId) return;
          if (ev && (ev.error === 'interrupted' || ev.error === 'canceled')) return;
          showNotice('Thiết bị chưa đọc được bằng giọng tiếng Việt. Em có thể đọc trực tiếp lời đọc bên dưới nhé.');
          state.isPlaying = false;
          updatePlayButtonUI();
          setActiveSentence(-1);
        };

        setActiveSentence(idx);
        window.speechSynthesis.speak(utt);
      }

      speakNext();
    }

    function startPlayback() {
      clearAutoTimer();
      showNotice('');

      if (state.mp3Failed) {
        startWebSpeech(state.speechSentenceIdx);
        return;
      }

      state.mode = 'mp3';
      audio.playbackRate = state.rate;

      if (audio.ended || (audio.duration && audio.currentTime >= audio.duration - 0.1)) {
        audio.currentTime = 0;
      }

      var playPromise;
      try {
        playPromise = audio.play();
      } catch (err) {
        state.mp3Failed = true;
        startWebSpeech(0);
        return;
      }

      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(function () {
            audio.playbackRate = state.rate;
            state.isPlaying = true;
            updatePlayButtonUI();
            syncHighlightLoop();
          })
          .catch(function (err) {
            if (err && err.name === 'NotAllowedError') {
              showNotice('Hãy bấm nút Nghe để bắt đầu nghe trang này.');
              state.isPlaying = false;
              updatePlayButtonUI();
              return;
            }
            if (err && err.name === 'AbortError') {
              return;
            }
            state.mp3Failed = true;
            startWebSpeech(0);
          });
      } else {
        state.isPlaying = true;
        updatePlayButtonUI();
        syncHighlightLoop();
      }
    }

    function togglePlay() {
      if (state.isPlaying) {
        stopPlayback(false);
      } else {
        startPlayback();
      }
    }

    function jumpToSentence(idx) {
      if (idx < 0 || idx >= state.sentences.length) return;
      if (!state.mp3Failed) {
        var sent = state.sentences[idx];
        var targetTime = null;
        if (sent.start !== null) {
          targetTime = sent.start;
        } else if (audio.duration && isFinite(audio.duration)) {
          var total = 0;
          var before = 0;
          for (var i = 0; i < state.sentences.length; i++) {
            var len = Math.max(1, state.sentences[i].text.trim().length);
            if (i < idx) before += len;
            total += len;
          }
          targetTime = (before / total) * audio.duration;
        }
        if (targetTime !== null) {
          try {
            audio.currentTime = targetTime;
          } catch (e) {
            // Ignore seek before metadata loaded
          }
          setActiveSentence(idx);
          if (!state.isPlaying) {
            startPlayback();
          }
        }
      } else {
        state.speechSentenceIdx = idx;
        startWebSpeech(idx);
      }
    }

    // Audio event listeners
    audio.addEventListener('loadedmetadata', function () {
      audio.playbackRate = state.rate;
    });

    audio.addEventListener('playing', function () {
      audio.playbackRate = state.rate;
    });

    audio.addEventListener('timeupdate', function () {
      if (state.isPlaying && state.mode === 'mp3') {
        var idx = computeActiveSentenceForTime(audio.currentTime, audio.duration);
        setActiveSentence(idx);
      }
    });

    audio.addEventListener('ended', function () {
      if (state.mode === 'mp3') {
        handlePageFinishedReading();
      }
    });

    audio.addEventListener('error', function () {
      if (state.mode === 'mp3' && state.isPlaying) {
        state.mp3Failed = true;
        startWebSpeech(0);
      } else {
        state.mp3Failed = true;
      }
    });

    /* ---------- Render current page ---------- */
    function renderPage(autoPlay) {
      var token = ++state.renderToken;
      stopPlayback(true);
      showNotice('');

      var lesson = getCurrentLesson();
      var total = lesson.trang.length;
      if (state.pageIdx < 0) state.pageIdx = 0;
      if (state.pageIdx >= total) state.pageIdx = total - 1;
      var page = getCurrentPage();

      // Theme
      document.body.classList.remove('theme-forest', 'theme-aqua');
      document.body.classList.add(isAquaLesson(lesson.so) ? 'theme-aqua' : 'theme-forest');

      // Header & progress
      lessonBadgeEl.textContent = 'Bài ' + lesson.so;
      lessonTitleEl.textContent = lesson.ten;
      document.title = 'Bài ' + lesson.so + ': ' + page.tieu_de + ' – Công nghệ 12';
      pageCounterEl.textContent = 'Trang ' + (state.pageIdx + 1) + ' / ' + total;
      progressBarEl.setAttribute('aria-valuemax', String(total));
      progressBarEl.setAttribute('aria-valuenow', String(state.pageIdx + 1));
      progressFillEl.style.width = ((state.pageIdx + 1) / total) * 100 + '%';

      // Illustration
      var stem = stemFor(lesson.so, state.pageIdx);
      pagePlaceholderEl.hidden = true;
      pageImageEl.hidden = false;
      pageMediaEl.hidden = false;
      placeholderCaptionEl.textContent = page.tieu_de;
      pageImageEl.alt = 'Hình minh hoạ: ' + page.tieu_de;
      pageImageEl.onerror = function () {
        pageImageEl.hidden = true;
        pagePlaceholderEl.hidden = true;
        pageMediaEl.hidden = true;
      };
      pageImageEl.onload = function () {
        pageImageEl.hidden = false;
        pagePlaceholderEl.hidden = true;
        pageMediaEl.hidden = false;
      };
      pageImageEl.src = 'hinh/' + stem + '.jpg';

      // Title (exact verbatim)
      pageTitleEl.textContent = page.tieu_de;

      // Key points (exact verbatim)
      keypointsListEl.innerHTML = '';
      page.y_chinh.forEach(function (point) {
        var li = document.createElement('li');
        li.className = 'keypoint-card';
        li.textContent = point;
        keypointsListEl.appendChild(li);
      });

      // Render sentences immediately (exact verbatim), then refine with timing JSON if present
      renderSentences(page.loi_doc, null);

      // Navigation buttons
      btnPrev.disabled = state.pageIdx <= 0;
      btnNext.disabled = state.pageIdx >= total - 1;

      // Neighbor lesson links
      var orderIdx = baiOrder.indexOf(lesson.so);
      if (orderIdx > 0) {
        var prevBai = baiBySo[baiOrder[orderIdx - 1]];
        prevLessonLink.href = 'doc.html#bai-' + prevBai.so;
        prevLessonLabel.textContent = 'Bài ' + prevBai.so + ': ' + prevBai.ten;
        prevLessonLink.hidden = false;
      } else {
        prevLessonLink.hidden = true;
      }

      if (orderIdx >= 0 && orderIdx < baiOrder.length - 1) {
        var nextBai = baiBySo[baiOrder[orderIdx + 1]];
        nextLessonLink.href = 'doc.html#bai-' + nextBai.so;
        nextLessonLabel.textContent = 'Bài ' + nextBai.so + ': ' + nextBai.ten;
        nextLessonLink.hidden = false;
      } else {
        nextLessonLink.hidden = true;
      }

      // Prepare MP3
      state.mp3Failed = false;
      audio.src = 'am-thanh/' + stem + '.mp3';
      audio.playbackRate = state.rate;
      audio.load();

      saveReadingProgress();

      // Load sentence timing JSON if available
      fetch('am-thanh/' + stem + '.json')
        .then(function (res) {
          if (!res.ok) return null;
          return res.json();
        })
        .then(function (timingData) {
          if (token !== state.renderToken) return;
          if (timingData) {
            renderSentences(page.loi_doc, timingData);
          }
          if (autoPlay) {
            startPlayback();
          }
        })
        .catch(function () {
          if (token !== state.renderToken) return;
          if (autoPlay) {
            startPlayback();
          }
        });
    }

    function goToPage(newIdx, autoPlay) {
      var lesson = getCurrentLesson();
      if (newIdx < 0 || newIdx >= lesson.trang.length) return;
      state.pageIdx = newIdx;
      renderPage(Boolean(autoPlay));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function openLessonFromHash() {
      var baiSo = parseBaiFromHash();
      state.baiSo = baiSo;
      var savedPages = readJsonStorage(STORAGE_PAGES, {});
      var savedIdx = savedPages[String(baiSo)];
      var lesson = getCurrentLesson();
      if (typeof savedIdx === 'number' && savedIdx >= 0 && savedIdx < lesson.trang.length) {
        state.pageIdx = savedIdx;
      } else {
        state.pageIdx = 0;
      }
      renderPage(false);
    }

    /* ---------- Controls & Events ---------- */
    btnPlay.addEventListener('click', togglePlay);
    btnPrev.addEventListener('click', function () {
      goToPage(state.pageIdx - 1, false);
    });
    btnNext.addEventListener('click', function () {
      goToPage(state.pageIdx + 1, false);
    });

    speedButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var newRate = parseFloat(btn.getAttribute('data-rate'));
        if (isNaN(newRate)) return;
        state.rate = newRate;
        storageSet(STORAGE_RATE, String(newRate));
        updateRateUI();
        audio.playbackRate = newRate;
        if (state.isPlaying && state.mode === 'speech') {
          startWebSpeech(state.speechSentenceIdx);
        }
      });
    });

    btnAutoNext.addEventListener('click', function () {
      state.autoNext = !state.autoNext;
      storageSet(STORAGE_AUTO, state.autoNext ? '1' : '0');
      updateAutoUI();
    });

    // Keyboard shortcuts: ArrowLeft / ArrowRight / Space
    document.addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPage(state.pageIdx - 1, false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToPage(state.pageIdx + 1, false);
      } else if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        togglePlay();
      }
    });

    // Touch swipe left / right on mobile
    var touchStartX = 0;
    var touchStartY = 0;
    var touchStartTime = 0;

    pageCardEl.addEventListener(
      'touchstart',
      function (e) {
        if (!e.touches || e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchStartTime = Date.now();
      },
      { passive: true }
    );

    pageCardEl.addEventListener(
      'touchend',
      function (e) {
        if (!e.changedTouches || e.changedTouches.length !== 1) return;
        var dx = e.changedTouches[0].clientX - touchStartX;
        var dy = e.changedTouches[0].clientY - touchStartY;
        var dt = Date.now() - touchStartTime;
        if (dt > 650) return;
        if (Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          if (dx < 0) {
            goToPage(state.pageIdx + 1, false);
          } else {
            goToPage(state.pageIdx - 1, false);
          }
        }
      },
      { passive: true }
    );

    window.addEventListener('hashchange', function () {
      openLessonFromHash();
      window.scrollTo({ top: 0, behavior: 'auto' });
    });

    window.addEventListener('pagehide', function () {
      stopPlayback(false);
    });

    if ('speechSynthesis' in window && typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
      window.speechSynthesis.onvoiceschanged = function () {
        // Warm up voices list
        window.speechSynthesis.getVoices();
      };
    }

    updateRateUI();
    updateAutoUI();
    updatePlayButtonUI();
    openLessonFromHash();
  }

  /* ---------- Bootstrap ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    loadBookData()
      .then(function (data) {
        if (document.body.classList.contains('page-index')) {
          initIndexPage(data);
        } else if (document.body.classList.contains('page-reader')) {
          initReaderPage(data);
        }
      })
      .catch(function () {
        var root = document.getElementById('catalog-root') || document.getElementById('reading-text');
        if (root) {
          root.innerHTML =
            '<div class="status-box">Không tải được nội dung sách. Vui lòng mở trang qua máy chủ web hoặc thử tải lại trang.</div>';
        }
      });
  });
})();
