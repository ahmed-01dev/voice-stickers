/* استيكرات بتتكلم — interactions.
   One shared Audio element. Transform and opacity only for motion. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Scroll reveals (B7, IntersectionObserver) ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------- Tagline word reveal (B11) ---------- */
  var tagline = document.getElementById("tagline");
  if (tagline) {
    var words = tagline.textContent.trim().split(/\s+/);
    tagline.textContent = "";
    var spans = words.map(function (word) {
      var span = document.createElement("span");
      span.className = "tagline-word";
      span.textContent = word;
      tagline.appendChild(span);
      tagline.appendChild(document.createTextNode(" "));
      return span;
    });
    if (reduceMotion || !("IntersectionObserver" in window)) {
      spans.forEach(function (s) { s.classList.add("lit"); });
    } else {
      var wordObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("lit");
            wordObserver.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px -40% 0px", threshold: 0 });
      spans.forEach(function (s) { wordObserver.observe(s); });
    }
  }

  /* ---------- Mobile menu (B7) ---------- */
  var navToggle = document.querySelector(".nav-toggle");
  var mobileMenu = document.querySelector(".mobile-menu");
  if (navToggle && mobileMenu) {
    var menuLinks = mobileMenu.querySelectorAll("a");
    menuLinks.forEach(function (link, i) {
      link.style.transitionDelay = Math.min(i * 60, 400) + "ms";
    });
    navToggle.addEventListener("click", function () {
      var open = mobileMenu.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      var icon = navToggle.querySelector("i");
      if (icon) icon.className = open ? "ph ph-x" : "ph ph-list";
      document.body.style.overflow = open ? "hidden" : "";
    });
    menuLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        mobileMenu.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
        var icon = navToggle.querySelector("i");
        if (icon) icon.className = "ph ph-list";
        document.body.style.overflow = "";
      });
    });
  }

  /* ---------- Audio playback ---------- */
  var audio = new Audio();
  audio.preload = "auto";
  var currentBtn = null;
  var playAllState = null;

  function setBtnPlaying(btn, playing) {
    var icon = btn.querySelector("i");
    var label = btn.querySelector("span");
    if (icon) icon.className = playing ? "ph ph-pause" : "ph ph-play";
    if (label) label.textContent = playing ? "وقف" : "اسمع";
    var card = btn.closest(".sticker");
    if (card) card.classList.toggle("is-playing", playing);
  }

  function stopCurrent() {
    if (currentBtn) {
      setBtnPlaying(currentBtn, false);
      currentBtn = null;
    }
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }

  function stopPlayAll() {
    if (playAllState) {
      var btn = playAllState.btn;
      var label = btn.querySelector("span");
      if (label) label.textContent = "شغل الباكدج";
      playAllState = null;
    }
  }

  document.querySelectorAll(".btn-play").forEach(function (btn) {
    btn.addEventListener("click", function () {
      stopPlayAll();
      if (currentBtn === btn && !audio.paused) {
        audio.pause();
        setBtnPlaying(btn, false);
        currentBtn = null;
        return;
      }
      stopCurrent();
      audio.src = btn.getAttribute("data-audio");
      currentBtn = btn;
      setBtnPlaying(btn, true);
      audio.play().catch(function () {
        setBtnPlaying(btn, false);
        currentBtn = null;
      });
    });
  });

  audio.addEventListener("ended", function () {
    if (currentBtn) {
      setBtnPlaying(currentBtn, false);
      currentBtn = null;
    }
    if (playAllState) {
      if (playAllState.card) playAllState.card.classList.remove("is-playing");
      advancePlayAll();
    }
  });
  audio.addEventListener("error", function () {
    if (!audio.getAttribute("src")) return;
    if (currentBtn) {
      setBtnPlaying(currentBtn, false);
      currentBtn = null;
    }
    if (playAllState) {
      if (playAllState.card) playAllState.card.classList.remove("is-playing");
      advancePlayAll();
    }
  });

  /* ---------- Play all (per pack) ---------- */
  function advancePlayAll() {
    if (!playAllState) return;
    playAllState.index += 1;
    if (playAllState.index >= playAllState.files.length) {
      stopPlayAll();
      return;
    }
    playPackFile(playAllState);
  }

  function playPackFile(state) {
    var item = state.files[state.index];
    var card = document.querySelector('.sticker[data-phrase="' + item.phrase.replace(/"/g, "") + '"]');
    stopCurrent();
    audio.src = item.audio;
    currentBtn = null;
    if (card) card.classList.add("is-playing");
    state.card = card;
    audio.play().catch(function () { advancePlayAll(); });
  }

  document.querySelectorAll(".btn-play-all").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (playAllState && playAllState.btn === btn) {
        if (playAllState.card) playAllState.card.classList.remove("is-playing");
        stopCurrent();
        stopPlayAll();
        return;
      }
      stopCurrent();
      stopPlayAll();
      var packId = btn.getAttribute("data-pack");
      var section = document.getElementById("pack-" + packId);
      var files = [];
      section.querySelectorAll(".btn-play").forEach(function (playBtn) {
        var card = playBtn.closest(".sticker");
        files.push({
          audio: playBtn.getAttribute("data-audio"),
          phrase: card ? card.getAttribute("data-phrase") : ""
        });
      });
      if (!files.length) return;
      var label = btn.querySelector("span");
      if (label) label.textContent = "وقف التشغيل";
      playAllState = { btn: btn, files: files, index: 0, card: null };
      playPackFile(playAllState);
    });
  });

  /* ---------- Download all (per pack, JSZip) ---------- */
  document.querySelectorAll(".btn-download-all").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var packId = btn.getAttribute("data-pack");
      var status = document.querySelector('[data-status-for="' + packId + '"]');
      var label = btn.querySelector("span");
      function say(msg) { if (status) status.textContent = msg; }
      if (typeof JSZip === "undefined") {
        say("تعذر تجهيز التنزيل. تحقق من الاتصال وحاول تاني.");
        return;
      }
      var section = document.getElementById("pack-" + packId);
      var links = section.querySelectorAll('a[download]');
      btn.disabled = true;
      if (label) label.textContent = "بيجهز الباكدج...";
      say("بيجهز الباكدج...");
      var zip = new JSZip();
      var jobs = [];
      links.forEach(function (link) {
        var url = link.getAttribute("href");
        var name = link.getAttribute("download");
        jobs.push(fetch(url).then(function (r) {
          if (!r.ok) throw new Error("fetch failed");
          return r.blob();
        }).then(function (blob) { zip.file(name, blob); }));
      });
      Promise.all(jobs).then(function () {
        return zip.generateAsync({ type: "blob" });
      }).then(function (blob) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = packId + "-pack.zip";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        say("الباكدج نزلت.");
      }).catch(function () {
        say("تعذر تنزيل الباكدج. حاول تاني.");
      }).finally(function () {
        btn.disabled = false;
        if (label) label.textContent = "نزل الباكدج";
      });
    });
  });

  /* ---------- Copy phrase ---------- */
  document.querySelectorAll(".btn-copy").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy") || "";
      function done() {
        btn.classList.add("copied");
        var icon = btn.querySelector("i");
        if (icon) icon.className = "ph ph-check";
        setTimeout(function () {
          btn.classList.remove("copied");
          if (icon) icon.className = "ph ph-copy";
        }, 1500);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
      } else {
        fallbackCopy(text, done);
      }
    });
  });

  function fallbackCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* ignore */ }
    ta.remove();
    done();
  }

  /* ---------- WhatsApp share links ---------- */
  document.querySelectorAll(".btn-wa").forEach(function (link) {
    var phrase = link.getAttribute("data-wa") || "";
    var text = phrase + " اسمعها هنا: " + window.location.href;
    link.href = "https://wa.me/?text=" + encodeURIComponent(text);
  });

  /* ---------- Search + pack filter ---------- */
  var searchInput = document.getElementById("search");
  var emptyState = document.getElementById("empty-state");
  var chips = document.querySelectorAll(".chip");
  var activeFilter = "all";

  function applyFilters() {
    var q = searchInput ? searchInput.value.trim() : "";
    var visibleCount = 0;
    document.querySelectorAll(".pack").forEach(function (pack) {
      var packId = pack.getAttribute("data-pack-section");
      var packVisible = false;
      pack.querySelectorAll(".sticker").forEach(function (card) {
        var phrase = card.getAttribute("data-phrase") || "";
        var okPack = activeFilter === "all" || activeFilter === packId;
        var okQuery = !q || phrase.indexOf(q) !== -1;
        var show = okPack && okQuery;
        card.hidden = !show;
        if (show) { packVisible = true; visibleCount += 1; }
      });
      pack.hidden = !packVisible;
    });
    if (emptyState) emptyState.hidden = visibleCount !== 0;
  }

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      stopCurrent();
      stopPlayAll();
      applyFilters();
    });
  }
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) { c.classList.remove("is-active"); });
      chip.classList.add("is-active");
      activeFilter = chip.getAttribute("data-filter");
      stopCurrent();
      stopPlayAll();
      applyFilters();
    });
  });
})();
