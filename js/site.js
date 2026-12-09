// Church Hairdressing: small, dependency-free behaviour.
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Hero entrance, once ----------
  var heroImg = document.querySelector('.hero__img');
  var readyDone = false;
  function ready() {
    if (readyDone) return; readyDone = true;
    requestAnimationFrame(function () { root.classList.add('is-ready'); });
    startVideo();
  }

  // ---------- Living portrait video ----------
  // Starts on her exact photo, so it can fade in over the still without a jump.
  var VIDEO = { lg: 'assets/video/hero-1920.mp4', sm: 'assets/video/hero-m3.mp4' };
  var video = document.querySelector('[data-hero-video]');
  var toggle = document.querySelector('[data-video-toggle]');
  var userPaused = false;

  function startVideo() {
    if (!video || reduceMotion) return;
    var saveData = navigator.connection && navigator.connection.saveData;
    if (saveData) return;
    video.src = window.matchMedia('(max-width: 767px)').matches ? VIDEO.sm : VIDEO.lg;
    video.loop = true;
    video.addEventListener('playing', function () {
      video.classList.add('is-live');
      if (toggle) toggle.hidden = false;
    }, { once: true });
    var p = video.play();
    if (p && p.catch) p.catch(function () { /* autoplay blocked: the still photo stays */ });
  }

  if (toggle && video) {
    toggle.addEventListener('click', function () {
      userPaused = !video.paused;
      if (userPaused) video.pause(); else video.play();
      toggle.setAttribute('aria-pressed', String(userPaused));
      toggle.setAttribute('aria-label', userPaused ? 'Play the background video' : 'Pause the background video');
    });
  }

  // Pause when the hero is off screen or the tab is hidden.
  var hero = document.querySelector('[data-hero]');
  var heroVisible = true;
  function syncVideo() {
    if (!video || !video.src || userPaused) return;
    if (heroVisible && !document.hidden) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
    else video.pause();
  }
  document.addEventListener('visibilitychange', syncVideo);

  // ---------- Header turns solid past the hero ----------
  var header = document.querySelector('[data-header]');
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting;
      syncVideo();
    }).observe(hero);
    if (header) {
      new IntersectionObserver(function (entries) {
        header.classList.toggle('is-solid', !entries[0].isIntersecting);
      }, { rootMargin: '-80px 0px 0px 0px' }).observe(hero);
    }
  }

  // ---------- Menu overlay ----------
  var menu = document.querySelector('[data-menu]');
  var openBtn = document.querySelector('[data-menu-open]');
  var closeBtn = document.querySelector('[data-menu-close]');
  function setMenu(open) {
    if (!menu) return;
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(function () { menu.classList.add('is-open'); });
      document.body.classList.add('menu-open');
      closeBtn && closeBtn.focus();
    } else {
      menu.classList.remove('is-open');
      document.body.classList.remove('menu-open');
      setTimeout(function () { menu.hidden = true; }, reduceMotion ? 0 : 500);
      openBtn && openBtn.focus();
    }
    openBtn && openBtn.setAttribute('aria-expanded', String(open));
  }
  openBtn && openBtn.addEventListener('click', function () { setMenu(true); });
  closeBtn && closeBtn.addEventListener('click', function () { setMenu(false); });
  menu && menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu && !menu.hidden) setMenu(false); });

  // ---------- Open now (her Fresha hours, UK time) ----------
  // [open, close] in minutes after midnight; null = closed. Index 0 = Sunday.
  var HOURS = [null, null, [600, 1050], [600, 1140], [660, 1200], [600, 1050], [540, 1020]];
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function fmt(m) {
    var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'pm' : 'am', h12 = h % 12 || 12;
    return h12 + (mm ? ':' + (mm < 10 ? '0' : '') + mm : '') + ap;
  }
  function londonNow() {
    var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    var o = {}; parts.forEach(function (p) { o[p.type] = p.value; });
    return { day: DAYS.indexOf(o.weekday), mins: parseInt(o.hour, 10) * 60 + parseInt(o.minute, 10) };
  }
  function updateStatus() {
    var el = document.querySelector('[data-open-status]');
    if (!el) return;
    try {
      var now = londonNow(), today = HOURS[now.day];
      if (today && now.mins >= today[0] && now.mins < today[1]) {
        el.textContent = 'Open now until ' + fmt(today[1]);
        el.classList.add('is-open');
        return;
      }
      el.classList.remove('is-open');
      if (today && now.mins < today[0]) { el.textContent = 'Opens today at ' + fmt(today[0]); return; }
      for (var i = 1; i <= 7; i++) {
        var d = (now.day + i) % 7;
        if (HOURS[d]) { el.textContent = 'Closed · Opens ' + (i === 1 ? 'tomorrow' : DAYS[d]) + ' ' + fmt(HOURS[d][0]); return; }
      }
    } catch (e) { /* keep the fallback text */ }
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  // ---------- The church: arch opens with scroll (reversible) ----------
  var church = document.querySelector("[data-church]");
  if (church && !reduceMotion) {
    var ticking = false;
    function churchFrame() {
      ticking = false;
      var r = church.getBoundingClientRect();
      var run = r.height - window.innerHeight;
      var p = run > 0 ? Math.min(1, Math.max(0, -r.top / (run * 0.8))) : 1;
      var e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; // ease in-out
      church.style.setProperty("--p", e.toFixed(4));
      church.style.setProperty("--t", Math.min(1, Math.max(0, (p - .62) / .3)).toFixed(4));
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(churchFrame); } }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    churchFrame();
  }

  // ---------- Price tabs (arrow keys move between tabs) ----------
  var tabs = [].slice.call(document.querySelectorAll("[data-tabs] [role=tab]"));
  function selectTab(t, focus) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute("aria-selected", String(on));
      x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { selectTab(t); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); selectTab(tabs[(i + 1) % tabs.length], true); }
      if (e.key === "ArrowLeft") { e.preventDefault(); selectTab(tabs[(i - 1 + tabs.length) % tabs.length], true); }
    });
  });

  // ---------- Today in the hours table, footer year ----------
  try {
    var today = londonNow().day;
    var row = document.querySelector("[data-hours] tr[data-day=\"" + today + "\"]");
    if (row) row.classList.add("is-today");
  } catch (e) {}
  var yr = document.querySelector("[data-year]");
  if (yr) yr.textContent = new Date().getFullYear();

  // ---------- Phone: Call / Book bar shows once you are past the hero ----------
  var mbar = document.querySelector("[data-mbar]");
  if (mbar) {
    var mbarSync = function () { mbar.classList.toggle("is-on", window.scrollY > window.innerHeight * 0.7); };
    window.addEventListener("scroll", mbarSync, { passive: true });
    mbarSync();
  }

  // Start last, so every variable above is set.
  if (heroImg && !heroImg.complete) {
    heroImg.addEventListener('load', ready, { once: true });
    heroImg.addEventListener('error', ready, { once: true });
    setTimeout(ready, 1500);
  } else { ready(); }
})();
