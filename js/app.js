(function () {
  'use strict';
  var D = window.MH;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var DSHORT = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  var byId = {}; D.branches.forEach(function (b) { byId[b.id] = b; });

  function waLink(num, text) { return 'https://wa.me/' + num + '?text=' + encodeURIComponent(text); }
  function wazeLink(b) { return 'https://waze.com/ul?q=' + encodeURIComponent(b.addr + ' ' + b.city) + '&navigate=yes'; }
  var GREET = 'היי הגעתי דרך האתר, אשמח לתאם תור';

  var toastT;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('is-on'); }, 3600);
  }

  /* =================================================================== HAIR
     Strands drawn as curves. Each strand holds a frizz value per segment;
     the comb (or the scroll) lowers it, and the strand settles into a line. */
  function Hair(canvas, o) {
    this.c = canvas; this.ctx = canvas.getContext('2d');
    this.o = Object.assign({
      locks: 60, per: 7, seg: 32, rgb: [40, 29, 22], hi: [214, 186, 140], alpha: .5, body: .085,
      frizz: [.75, 1], amp: 20, puff: .22, region: [0, .56], lenR: [.8, 1.04], lockW: [5, 13],
      grow: 1.6, width: [.5, 1.3], sheen: .5, sway: 3
    }, o || {});
    this.t = 0; this.born = performance.now(); this.locks = []; this.w = 0; this.h = 0;
    this.frizz = 1; this.lenK = 1; this.lenT = 1; this.fzT = 1; this.resetUntil = 0; this.grown = 0;
    this.resize();
  }
  Hair.prototype.resize = function () {
    var r = this.c.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.round(r.width), h = Math.round(r.height);
    if (!w || !h) return;
    this.c.width = w * dpr; this.c.height = h * dpr; this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var rebuild = Math.abs(w - this.w) > 2 || !this.locks.length;
    var sy = this.h ? h / this.h : 1;
    this.w = w; this.h = h;
    if (!rebuild) { this.locks.forEach(function (l) { l.len *= sy; }); return; }
    var o = this.o, n = o.seg, a = o.region[0] * w, b = o.region[1] * w, cx = (a + b) / 2;
    this.cx = cx; this.locks = []; this.f0sum = 0;
    for (var i = 0; i < o.locks; i++) {
      var u = (Math.random() + Math.random()) / 2; // fuller in the middle of the fall
      var x0 = a + (b - a) * (u * 1.24 - .12);
      var fz = rand(o.frizz[0], o.frizz[1]), f = new Float32Array(n + 1), f0 = new Float32Array(n + 1), s0 = 0;
      for (var k = 0; k <= n; k++) { f0[k] = f[k] = fz * (.22 + .78 * k / n); s0 += f0[k]; }
      this.f0sum += s0 / (n + 1);
      var lock = {
        x0: x0, y0: -14 - Math.random() * h * .04, len: h * rand(o.lenR[0], o.lenR[1]),
        curve: (x0 - cx) * rand(.04, .2) + rand(-12, 12), f: f, f0: f0,
        ph: rand(0, 6.3), ph2: rand(0, 6.3), freq: rand(.016, .03), amp: o.amp * rand(.6, 1.35), wd: rand(o.lockW[0], o.lockW[1]),
        px: new Float32Array(n + 1), py: new Float32Array(n + 1), avg: 1, strands: []
      };
      for (var s = 0; s < o.per; s++) {
        var j = new Float32Array(n + 1); for (k = 0; k <= n; k++) j[k] = rand(-1, 1);
        lock.strands.push({ off: rand(-1, 1) * lock.wd, j: j, ph: rand(0, 6.3), w: rand(o.width[0], o.width[1]), a: rand(.5, 1), hl: Math.random() < .12, m: Math.round(n * rand(.8, 1)) });
      }
      this.locks.push(lock);
    }
  };
  Hair.prototype.comb = function (px, py, dx, dy) {
    var n = this.o.seg, sp = Math.min(1, Math.hypot(dx, dy) / 26), down = dy > 0 ? 1 : .6;
    var str = (.05 + sp * .26) * down, R = 64;
    for (var i = 0; i < this.locks.length; i++) {
      var l = this.locks[i], L = l.len * this.grown * this.lenK;
      var k = Math.round((py - l.y0) / L * n);
      if (k < 0 || k > n) continue;
      var d = Math.abs(l.px[k] - px);
      if (d > R + l.wd) continue;
      var fall = 1 - clamp(d - l.wd, 0, R) / R; fall *= fall;
      for (var kk = Math.max(0, k - 3); kk <= Math.min(n, k + 9); kk++) {
        l.f[kk] = Math.max(0, l.f[kk] - str * fall * (1 - Math.abs(kk - k) / 11));
      }
    }
  };
  Hair.prototype.cap = function (c) { // straighten everything to at most (1 - c) of its frizz
    if (c <= 0) return;
    for (var i = 0; i < this.locks.length; i++) {
      var l = this.locks[i];
      for (var k = 0; k < l.f.length; k++) { var m = l.f0[k] * (1 - c); if (l.f[k] > m) l.f[k] = m; }
    }
  };
  Hair.prototype.reset = function () { this.resetUntil = performance.now() + 1600; };
  function curvePath(xs, ys, n) {
    var p = new Path2D(); p.moveTo(xs[0], ys[0]);
    for (var k = 1; k < n; k++) p.quadraticCurveTo(xs[k], ys[k], (xs[k] + xs[k + 1]) / 2, (ys[k] + ys[k + 1]) / 2);
    p.lineTo(xs[n], ys[n]); return p;
  }
  var SX = new Float32Array(64), SY = new Float32Array(64);
  Hair.prototype.draw = function (now) {
    var o = this.o, ctx = this.ctx, w = this.w, h = this.h, n = o.seg;
    if (!w) return;
    var g = reduce ? 1 : clamp((now - this.born) / (o.grow * 1000), 0, 1);
    this.grown = 1 - Math.pow(1 - g, 3);
    this.lenK += (this.lenT - this.lenK) * .1;
    var resetting = now < this.resetUntil, t = reduce ? 0 : now / 1000, i, k, l;
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var rgb = o.rgb.join(','), hirgb = o.hi.join(','), sum = 0;
    // 1. lock centres
    for (i = 0; i < this.locks.length; i++) {
      l = this.locks[i];
      var L = l.len * this.grown * this.lenK, fs = 0;
      for (k = 0; k <= n; k++) {
        if (resetting) l.f[k] += (l.f0[k] - l.f[k]) * .07;
        else if (o.mini) l.f[k] += (l.f0[k] * this.fzT - l.f[k]) * .1;
        var v = k / n, y = l.y0 + v * L, fk = l.f[k];
        fs += fk;
        var wob = Math.sin(y * l.freq + l.ph + t * .7) * .7 + Math.sin(y * l.freq * 2.7 + l.ph2 - t * .4) * .3;
        l.px[k] = l.x0 + l.curve * v * v + wob * l.amp * fk * (.25 + v) + fk * o.puff * (l.x0 - this.cx) * v + Math.sin(t * .6 + l.ph) * o.sway * v * (1 - fk);
        l.py[k] = y;
      }
      l.avg = fs / (n + 1); sum += l.avg;
    }
    // 2. body: a soft wide stroke per lock gives the fall its volume
    if (o.body) {
      var bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, 'rgba(' + rgb + ',' + o.body + ')'); bg.addColorStop(.55, 'rgba(' + rgb + ',' + (o.body * .8) + ')'); bg.addColorStop(.92, 'rgba(' + rgb + ',0)');
      ctx.strokeStyle = bg; ctx.lineCap = 'butt';
      for (i = 0; i < this.locks.length; i++) { l = this.locks[i]; ctx.lineWidth = l.wd * 1.9 * (1 + l.avg * 1.3); ctx.stroke(curvePath(l.px, l.py, Math.round(n * .86))); }
      ctx.lineCap = 'round';
    }
    // 3. strands, then the sheen that travels down straight hair
    var sheenY = ((t * .09) % 1.5 - .25) * h;
    var lg = ctx.createLinearGradient(0, sheenY - h * .16, 0, sheenY + h * .16);
    lg.addColorStop(0, 'rgba(' + hirgb + ',0)'); lg.addColorStop(.5, 'rgba(' + hirgb + ',' + o.sheen + ')'); lg.addColorStop(1, 'rgba(' + hirgb + ',0)');
    var fmax = Math.max(.001, o.frizz[1]);
    for (i = 0; i < this.locks.length; i++) {
      l = this.locks[i];
      var straight = 1 - l.avg / fmax;
      for (var s = 0; s < l.strands.length; s++) {
        var st = l.strands[s];
        for (k = 0; k <= n; k++) {
          var f2 = l.f[k];
          SX[k] = l.px[k] + st.off * (1 + f2 * 1.8) + f2 * st.j[k] * 4 + Math.sin(l.py[k] * l.freq * 1.6 + st.ph) * f2 * l.amp * .3;
          SY[k] = l.py[k];
        }
        var p = curvePath(SX, SY, st.m);
        ctx.lineWidth = st.w;
        ctx.strokeStyle = 'rgba(' + (st.hl ? hirgb : rgb) + ',' + (o.alpha * st.a) + ')';
        ctx.stroke(p);
        if (o.sheen && straight > .35) { ctx.globalAlpha = (straight - .35) / .65; ctx.strokeStyle = lg; ctx.stroke(p); ctx.globalAlpha = 1; }
      }
    }
    this.frizz = this.f0sum ? sum / this.f0sum : 0; // 1 = as frizzy as it started, 0 = combed straight
  };

  /* ---- hero hair */
  var hero = $('#hero'), hairC = $('#hair'), comb = $('#comb'), hint = $('#hairHint'), done = $('#hairDone');
  var hair = new Hair(hairC, matchMedia('(max-width: 760px)').matches
    ? { region: [-.1, 1.1], locks: 46, per: 5, alpha: .24, body: .045, amp: 16, lenR: [.72, 1.02] }
    : { region: [-.04, .5] });
  var heroVis = true, combed = false, doneShown = false, last = null;
  if (reduce) hair.cap(1);
  hairC.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    var r = hairC.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    comb.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    comb.classList.add('is-on');
    if (last) { hair.comb(x, y, x - last.x, y - last.y); if (!combed) { combed = true; hint.style.opacity = '0'; } }
    last = { x: x, y: y };
  });
  hairC.addEventListener('pointerleave', function () { comb.classList.remove('is-on'); last = null; });
  function showDone() {
    doneShown = true;
    done.innerHTML = '<span>ככה מרגישה החלקה.</span><button type="button" class="btn btn--ink" data-book>לקבוע תור</button><button type="button" class="btn btn--ghost" id="refrizz">שוב</button>';
    done.classList.add('is-on'); hint.style.opacity = '0';
  }
  done.addEventListener('click', function (e) {
    if (e.target.id !== 'refrizz') return;
    hair.reset(); done.classList.remove('is-on');
    setTimeout(function () { doneShown = false; combed = false; hint.style.opacity = ''; }, 1700);
  });

  /* ---- closing hair: cream, already straight, swaying on dark */
  var closeC = $('#hairClose'), closeHair = new Hair(closeC, { region: [-.05, 1.05], locks: 64, per: 4, rgb: [245, 239, 230], hi: [216, 194, 156], alpha: .14, body: .025, frizz: [0, 0], lenR: [.45, 1.05], sway: 7, sheen: .55, grow: 2.4 });
  var closeVis = false;

  /* ---- booking preview hair */
  var miniC = $('#hairMini'), mini = null;

  /* =================================================================== reveal, counters, header */
  $$('.rv').forEach(function (el) {
    var sib = $$('.rv', el.parentNode); el.style.setProperty('--i', Math.max(0, sib.indexOf(el)));
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in'); io.unobserve(e.target);
      $$('.num', e.target).concat(e.target.matches('.num') ? [e.target] : []).forEach(countUp);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach(function (el) { io.observe(el); });
  function countUp(el) {
    var to = +el.getAttribute('data-count'), t0 = performance.now();
    if (reduce) return;
    (function step(now) {
      var p = clamp((now - t0) / 1400, 0, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  new IntersectionObserver(function (es) { es.forEach(function (e) {
    if (e.target === hero) heroVis = e.isIntersecting;
    if (e.target === closeC.parentNode) closeVis = e.isIntersecting;
  }); }).observe(hero);
  new IntersectionObserver(function (es) { closeVis = es[0].isIntersecting; }).observe(closeC.parentNode);

  // ribbon of cities, doubled for a seamless loop
  var rib = D.branches.map(function (b) { return '<span>' + b.city + '</span>'; }).join('');
  $('#ribbon').innerHTML = rib + rib;
  $('#faqCities').textContent = D.branches.map(function (b) { return b.city; }).join(', ') + '. כל הכתובות ברשימת הסניפים למעלה.';

  var general = waLink(D.wa, GREET + '.');
  ['#closeWa', '#footWa', '#dockWa'].forEach(function (s) { $(s).href = general; });
  $$('[data-soon]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); toast('העמוד הזה ייכנס בגרסה הסופית של האתר.'); }); });

  /* =================================================================== scroll-driven bits */
  var top = $('#top'), dock = $('#dock'), how = $('.how'), howSteps = $$('#howSteps li'), howFill = $('#howFill');
  function onScroll() {
    var y = scrollY, vh = innerHeight;
    top.classList.toggle('is-solid', y > 20);
    dock.classList.toggle('is-on', y > hero.offsetHeight * .6);
    // on touch screens the scroll does the combing
    if (!fine && !reduce) hair.cap(clamp(y / (hero.offsetHeight * .55), 0, 1));
    var r = how.getBoundingClientRect(), p = clamp((vh * .75 - r.top) / (r.height * .7), 0, 1);
    howFill.style.setProperty('--p', p.toFixed(3));
    howSteps.forEach(function (li, i) { li.classList.toggle('lit', p >= i / 4 + .05); });
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  addEventListener('resize', function () { hair.resize(); closeHair.resize(); if (mini) mini.resize(); });

  function frame(now) {
    if (heroVis) {
      hair.draw(now);
      if (!doneShown && hair.grown >= 1 && hair.frizz < .1 && fine && combed) showDone();
    }
    if (closeVis) closeHair.draw(now);
    if (mini && book.open) mini.draw(now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { document.body.classList.add('is-ready'); hair.resize(); });

  /* =================================================================== location */
  var userLoc = null;
  function km(b) {
    if (!userLoc) return null;
    var R = 6371, t = Math.PI / 180, dLa = (b.lat - userLoc.lat) * t, dLo = (b.lng - userLoc.lng) * t;
    var a = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(userLoc.lat * t) * Math.cos(b.lat * t) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
    return 2 * R * Math.asin(Math.sqrt(a));
  }
  function fmtKm(d) { return d < 1 ? 'פחות מק״מ' : Math.round(d) + ' ק״מ'; }
  function locate(cb) {
    if (userLoc) { cb(true); return; }
    if (!navigator.geolocation) { toast('הדפדפן לא תומך באיתור מיקום. אפשר לחפש עיר.'); cb(false); return; }
    toast('מאתרים את המיקום שלך...');
    navigator.geolocation.getCurrentPosition(function (p) {
      userLoc = { lat: p.coords.latitude, lng: p.coords.longitude }; cb(true);
    }, function () { toast('לא הצלחנו לאתר מיקום. אפשר לחפש עיר.'); cb(false); }, { timeout: 9000, maximumAge: 600000 });
  }
  function sorted(list) {
    if (!userLoc) return list.slice().sort(function (a, b) { return b.lat - a.lat; }); // north to south
    return list.slice().sort(function (a, b) { return km(a) - km(b); });
  }

  /* =================================================================== branches section */
  var region = 'all', grid = $('#brGrid'), status = $('#brStatus');
  $('#brRegions').innerHTML = D.regions.map(function (r) {
    return '<button type="button" class="chip" role="radio" aria-checked="' + (r.id === 'all') + '" data-r="' + r.id + '">' + r.name + '</button>';
  }).join('');
  $('#brRegions').addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    region = b.getAttribute('data-r');
    $$('.chip', this).forEach(function (c) { c.setAttribute('aria-checked', c === b); });
    renderBranches();
  });
  $('#brSearch').addEventListener('input', renderBranches);
  function match(b, q) { return !q || (b.city + ' ' + b.addr).indexOf(q) > -1; }
  function renderBranches() {
    var q = $('#brSearch').value.trim();
    var list = sorted(D.branches.filter(function (b) { return (region === 'all' || b.region === region) && match(b, q); }));
    grid.innerHTML = list.map(function (b, i) {
      var d = km(b);
      return '<li class="br" style="--i:' + i + '">' +
        (d != null ? '<span class="br__km">' + fmtKm(d) + '</span>' : '') +
        '<h3>' + b.city + '</h3><p class="br__addr"><svg class="ic"><use href="#i-pin"/></svg>' + b.addr + ', ' + b.city + '</p>' +
        '<div class="br__acts"><button type="button" class="btn btn--soft" data-book="' + b.id + '">קביעת תור כאן</button>' +
        '<a class="btn btn--ghost ico" href="' + wazeLink(b) + '" target="_blank" rel="noopener" aria-label="ניווט לסניף ' + b.city + '"><svg class="ic"><use href="#i-nav"/></svg></a>' +
        '<a class="btn btn--ghost ico" href="' + waLink(b.wa, GREET + ' לסניף ' + b.city) + '" target="_blank" rel="noopener" aria-label="וואטסאפ לסניף ' + b.city + '"><svg class="ic"><use href="#i-wa"/></svg></a></div></li>';
    }).join('');
    if (!list.length) status.textContent = 'לא מצאנו סניף בשם הזה. נסי עיר קרובה.';
    else if (userLoc) status.textContent = 'הסניף הקרוב אלייך: ' + list[0].city + ', ' + list[0].addr + ' (' + fmtKm(km(list[0])) + ')';
    else status.textContent = list.length === 16 ? '' : list.length + ' סניפים';
  }
  renderBranches();

  document.addEventListener('click', function (e) {
    var n = e.target.closest('[data-near]');
    if (!n) return;
    var inBook = !!n.closest('#book');
    locate(function (ok) {
      if (!ok) return;
      region = 'all'; $$('#brRegions .chip').forEach(function (c) { c.setAttribute('aria-checked', c.getAttribute('data-r') === 'all'); });
      renderBranches();
      if (inBook) { st.branch = sorted(D.branches)[0].id; renderPick(); updateFoot(); }
      else if (!n.closest('#branches')) $('#branches').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* =================================================================== reviews */
  var rail = $('#rvRail');
  rail.innerHTML = D.reviews.map(function (r) {
    return '<li class="rv-card"><blockquote>' + r.text + '</blockquote><footer><span class="rv-av" aria-hidden="true">' + r.name.charAt(0) + '</span><span><b>' + r.name + '</b><small>סניף ' + r.branch + '</small></span></footer></li>';
  }).join('');
  function railStep() { var c = $('.rv-card', rail); return c ? c.offsetWidth + 18 : 300; }
  $('#rvNext').addEventListener('click', function () { rail.scrollBy({ left: -railStep(), behavior: reduce ? 'auto' : 'smooth' }); });
  $('#rvPrev').addEventListener('click', function () { rail.scrollBy({ left: railStep(), behavior: reduce ? 'auto' : 'smooth' }); });

  /* =================================================================== booking */
  var book = $('#book'), body = $('#bookBody'), steps = $$('.step', book), nextB = $('#bookNext'), backB = $('#bookBack'), skipB = $('#bookSkip');
  var Q = {
    len: [['short', 'קצר'], ['shoulder', 'עד הכתפיים'], ['long', 'ארוך'], ['xlong', 'ארוך מאוד']],
    tex: [['frizz', 'חלק עם פריז'], ['wavy', 'גלי'], ['curly', 'מתולתל'], ['kinky', 'קרזולי']],
    prev: [['no', 'לא'], ['yes', 'כן'], ['unsure', 'לא בטוחה']]
  };
  var LOOK = { len: { short: .42, shoulder: .6, long: .84, xlong: 1.02 }, tex: { frizz: .35, wavy: .6, curly: .85, kinky: 1.05 } };
  var st, cur = 0;
  function fresh(branch) { return { branch: branch || null, len: null, tex: null, prev: null, date: null, time: null, name: '', phone: '', note: '' }; }
  st = fresh();

  $$('.chips[data-q]', book).forEach(function (box) {
    var q = box.getAttribute('data-q');
    box.setAttribute('role', 'radiogroup');
    box.innerHTML = Q[q].map(function (o) { return '<button type="button" class="chip" role="radio" aria-checked="false" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      st[q] = b.getAttribute('data-v');
      $$('.chip', box).forEach(function (c) { c.setAttribute('aria-checked', c === b); });
      lookMini(); updateFoot();
    });
  });
  function lookMini() {
    if (!mini) return;
    mini.lenT = LOOK.len[st.len || 'long'];
    mini.fzT = LOOK.tex[st.tex || 'wavy'];
  }

  function renderPick() {
    var q = $('#bkSearch').value.trim();
    var list = sorted(D.branches.filter(function (b) { return match(b, q); }));
    $('#bkBranches').innerHTML = list.map(function (b) {
      var d = km(b);
      return '<button type="button" class="opt" role="radio" aria-checked="' + (st.branch === b.id) + '" data-id="' + b.id + '"><span class="opt__dot"></span><span class="opt__t"><b>' + b.city + '</b><small>' + b.addr + '</small></span>' + (d != null ? '<span class="opt__km">' + fmtKm(d) + '</span>' : '') + '</button>';
    }).join('') || '<p class="slots__empty">לא מצאנו סניף בשם הזה.</p>';
  }
  $('#bkSearch').addEventListener('input', renderPick);
  $('#bkBranches').addEventListener('click', function (e) {
    var b = e.target.closest('.opt'); if (!b) return;
    st.branch = b.getAttribute('data-id'); st.date = st.time = null;
    $$('.opt', this).forEach(function (o) { o.setAttribute('aria-checked', o === b); });
    updateFoot();
  });

  // dates and slots. PLACEHOLDER availability: stable per branch, day and hour, until a real calendar is connected.
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function parseIso(s) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
  function busy(id, ds, t) { var h = 2166136261; var s = id + ds + t; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100) < 34; }
  function slotsFor(d) {
    var ds = iso(d), now = new Date(), isToday = ds === iso(now);
    return (D.hours[d.getDay()] || []).map(function (t) {
      var hh = +t.split(':')[0], past = isToday && hh <= now.getHours() + 1;
      return { t: t, off: past || busy(st.branch, ds, t) };
    });
  }
  function renderDays() {
    var out = '', d0 = new Date(); d0.setHours(0, 0, 0, 0);
    for (var i = 0; i < 21; i++) {
      var d = new Date(d0); d.setDate(d0.getDate() + i);
      var free = slotsFor(d).some(function (s) { return !s.off; }), ds = iso(d);
      out += '<button type="button" class="day" role="radio" aria-checked="' + (st.date === ds) + '" data-d="' + ds + '"' + (free ? '' : ' disabled') + ' aria-label="יום ' + DAYS[d.getDay()] + ' ' + d.getDate() + '.' + (d.getMonth() + 1) + (free ? '' : ', אין תורים') + '"><small>' + (i === 0 ? 'היום' : i === 1 ? 'מחר' : DSHORT[d.getDay()]) + '</small><b>' + d.getDate() + '</b><small>' + (d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2) + '</small></button>';
    }
    $('#bkDays').innerHTML = out;
    if (!st.date) { var first = $('.day:not(:disabled)', book); if (first) st.date = first.getAttribute('data-d'); }
    $$('.day', book).forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-d') === st.date); });
    renderSlots();
  }
  function renderSlots() {
    var list = st.date ? slotsFor(parseIso(st.date)) : [];
    $('#bkSlots').innerHTML = list.length ? list.map(function (s, i) {
      return '<button type="button" class="slot" role="radio" style="--i:' + i + '" aria-checked="' + (st.time === s.t) + '" data-t="' + s.t + '"' + (s.off ? ' disabled aria-label="' + s.t + ' תפוס"' : '') + '>' + s.t + '</button>';
    }).join('') : '<p class="slots__empty">אין תורים ביום הזה.</p>';
  }
  $('#bkDays').addEventListener('click', function (e) {
    var b = e.target.closest('.day'); if (!b || b.disabled) return;
    st.date = b.getAttribute('data-d'); st.time = null;
    $$('.day', this).forEach(function (x) { x.setAttribute('aria-checked', x === b); });
    renderSlots(); updateFoot();
  });
  $('#bkSlots').addEventListener('click', function (e) {
    var b = e.target.closest('.slot'); if (!b || b.disabled) return;
    st.time = b.getAttribute('data-t');
    $$('.slot', this).forEach(function (x) { x.setAttribute('aria-checked', x === b); });
    updateFoot();
  });

  function label(q, v) { var o = (Q[q] || []).filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : ''; }
  function whenText(s) { if (!s.date) return ''; var d = parseIso(s.date); return 'יום ' + DAYS[d.getDay()] + ' ' + d.getDate() + '.' + (d.getMonth() + 1); }
  function hairText(s) {
    var p = [];
    if (s.len) p.push('אורך ' + label('len', s.len));
    if (s.tex) p.push(label('tex', s.tex));
    if (s.prev) p.push('החלקה או צבע בחצי שנה האחרונה: ' + label('prev', s.prev));
    return p.join(', ');
  }
  function updateFoot() {
    var b = byId[st.branch], bits = [];
    if (b) bits.push(b.city); if (st.date) bits.push(whenText(st)); if (st.time) bits.push(st.time);
    $('#bookSum').textContent = bits.join(' · ');
    nextB.disabled = (cur === 0 && !st.branch) || (cur === 2 && !(st.date && st.time));
    nextB.textContent = cur === 3 ? 'הכנת הבקשה' : 'המשך';
    skipB.hidden = cur !== 1 || !!(st.len || st.tex || st.prev);
  }

  function go(i, dir) {
    cur = i;
    steps.forEach(function (s) {
      var on = +s.getAttribute('data-step') === i; s.hidden = !on;
      if (on) { s.classList.toggle('back', dir < 0); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; }
    });
    $$('#bookSteps li').forEach(function (li, j) { li.classList.toggle('on', j === i); li.classList.toggle('done', j < i); });
    $('#bookBar').style.setProperty('--p', Math.min(1, (i + 1) / 4));
    backB.classList.toggle('is-on', i > 0 && i < 4);
    $('#bookFoot').hidden = i === 4;
    $('#bookTitle').textContent = i === 4 ? 'הבקשה שלך' : 'קביעת תור';
    if (i === 0) renderPick();
    if (i === 1) {
      if (!mini) { mini = new Hair(miniC, { region: [.22, .78], locks: 30, per: 5, seg: 26, amp: 13, puff: .34, lockW: [3, 8], lenR: [.86, 1], frizz: [.8, 1], grow: .8, sheen: .45, body: .07, alpha: .55, mini: true }); }
      requestAnimationFrame(function () { mini.resize(); lookMini(); });
    }
    if (i === 2) { var b = byId[st.branch]; $('#bkWhere').textContent = 'סניף ' + b.city + ', ' + b.addr; renderDays(); }
    if (i === 4) renderDone();
    body.scrollTop = 0;
    updateFoot();
    var h = $('.step:not([hidden]) .step__h', book); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }
  nextB.addEventListener('click', function () {
    if (cur === 3) { if (!validate()) return; save(); go(4, 1); return; }
    go(cur + 1, 1);
  });
  skipB.addEventListener('click', function () { go(2, 1); });
  backB.addEventListener('click', function () { if (cur > 0) go(cur - 1, -1); });
  $('#bookClose').addEventListener('click', function () { book.close(); });
  book.addEventListener('click', function (e) { if (e.target === book) book.close(); });

  function validate() {
    var name = $('#bkName'), phone = $('#bkPhone'), err = $('#bkErr');
    st.name = name.value.trim(); st.note = $('#bkNote').value.trim();
    var digits = phone.value.replace(/\D/g, '');
    if (digits.indexOf('972') === 0) digits = '0' + digits.slice(3);
    name.setAttribute('aria-invalid', !st.name); phone.setAttribute('aria-invalid', 'false');
    if (!st.name) { err.textContent = 'איך קוראים לך?'; name.focus(); return false; }
    if (!/^05\d{8}$/.test(digits)) { phone.setAttribute('aria-invalid', 'true'); err.textContent = 'צריך מספר נייד תקין, למשל 050-1234567.'; phone.focus(); return false; }
    st.phone = digits.slice(0, 3) + '-' + digits.slice(3); err.textContent = '';
    return true;
  }

  var KEY = 'mh-booking';
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} showMine(); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function message(s) {
    var b = byId[s.branch], lines = [GREET + ' לסניף ' + b.city + '.', whenText(s) + ' בשעה ' + s.time, 'שם: ' + s.name, 'טלפון: ' + s.phone];
    var h = hairText(s); if (h) lines.push('שיער: ' + h);
    if (s.note) lines.push('הערה: ' + s.note);
    return lines.join('\n');
  }
  function renderDone() {
    var b = byId[st.branch], h = hairText(st);
    var rows = [['סניף', b.city + ', ' + b.addr], ['מועד', whenText(st) + ', ' + st.time], ['שם', st.name], ['טלפון', st.phone]];
    if (h) rows.push(['שיער', h]);
    $('#bkTicket').innerHTML = rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('');
    $('#bkSend').href = waLink(b.wa, message(st));
    $('#bkNav').href = wazeLink(b);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  $('#bkSend').addEventListener('click', function () { st.sent = true; save(); });
  $('#bkIcs').addEventListener('click', function () {
    var b = byId[st.branch], d = st.date.replace(/-/g, ''), hh = st.time.replace(':', '');
    var endH = ('0' + (+st.time.split(':')[0] + 2)).slice(-2) + st.time.split(':')[1]; // PLACEHOLDER: 2 hours, treatment length not on the site
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//merkazahlakot//booking//HE', 'BEGIN:VEVENT',
      'UID:' + Date.now() + '@merkazahlakot.co.il', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z',
      'DTSTART:' + d + 'T' + hh + '00', 'DTEND:' + d + 'T' + endH + '00',
      'SUMMARY:החלקה - רשת מרכז ההחלקות, ' + b.city, 'LOCATION:' + b.addr + '\\, ' + b.city,
      'DESCRIPTION:בקשת תור. הסניף יאשר בוואטסאפ.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'tor-merkaz-hahlakot.ics';
    document.body.appendChild(a); a.click(); a.remove();
    toast('קובץ היומן ירד. פתחי אותו כדי להוסיף את התור.');
  });
  $('#bkCancel').addEventListener('click', function () {
    var was = load(); try { localStorage.removeItem(KEY); } catch (e) {}
    book.close(); showMine();
    toast(was && was.sent ? 'הבקשה נמחקה מהמכשיר. אם כבר שלחת אותה, כתבי לסניף בוואטסאפ.' : 'הבקשה בוטלה.');
  });

  function showMine() {
    var s = load(), box = $('#myBook');
    if (!s || !s.date || parseIso(s.date) < new Date(new Date().toDateString())) { box.hidden = true; return; }
    $('#myBookText').textContent = 'בקשת התור שלך: ' + whenText(s) + ' בשעה ' + s.time + ', ' + byId[s.branch].city;
    box.hidden = false;
  }
  $('#myBookView').addEventListener('click', function () { var s = load(); if (!s) return; st = s; openBook(); go(4, 1); });
  showMine();

  function openBook(branch) {
    if (!book.open) book.showModal();
    if (branch === undefined) return;
    st = fresh(branch || null);
    $('#bkSearch').value = ''; $('#bkName').value = ''; $('#bkPhone').value = ''; $('#bkNote').value = ''; $('#bkErr').textContent = '';
    $$('.chips[data-q] .chip', book).forEach(function (c) { c.setAttribute('aria-checked', 'false'); });
    go(branch ? 1 : 0, 1);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-book]'); if (!b) return;
    openBook(b.getAttribute('data-book') || '');
  });
})();
