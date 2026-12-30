(function () {
  'use strict';
  var D = window.MH;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var DSHORT = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  var byId = {}; D.branches.forEach(function (b) { byId[b.id] = b; });
  var GREET = 'היי הגעתי דרך האתר, אשמח לתאם תור';

  function waLink(num, text) { return 'https://wa.me/' + num + '?text=' + encodeURIComponent(text); }
  function wazeLink(b) { return 'https://waze.com/ul?q=' + encodeURIComponent(b.addr + ' ' + b.city) + '&navigate=yes'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var toastT;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('is-on'); }, 3600);
  }

  /* ================================================================ entrance and reveals */
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () {
    requestAnimationFrame(function () { document.body.classList.add('is-ready'); });
  });
  setTimeout(function () { document.body.classList.add('is-ready'); }, 1500); // never hold the page on a slow font

  $$('.rv').forEach(function (el) {
    var sib = $$(':scope > .rv', el.parentNode); el.style.setProperty('--i', Math.max(0, sib.indexOf(el)));
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  $$('.rv, .edge').forEach(function (el) { io.observe(el); });

  /* ================================================================ general links */
  var general = waLink(D.wa, GREET + '.');
  ['#footWa', '#dockWa', '#visitWa'].forEach(function (s) { $(s).href = general; });
  $$('[data-soon]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); toast('העמוד הזה ייכנס בגרסה הסופית של האתר.'); }); });

  /* ================================================================ reviews (verbatim, from data.js) */
  $('#moreReviews').innerHTML = D.reviews.filter(function (r) { return r.name !== 'מאיה בן חמו'; }).map(function (r) {
    return '<li class="rv"><q>' + esc(r.text) + '</q><span>' + esc(r.name) + ', סניף ' + esc(r.branch) + '</span></li>';
  }).join('');
  $$('#moreReviews .rv').forEach(function (el, i) { el.style.setProperty('--i', i); io.observe(el); });

  /* ================================================================ signature: the scroll combs the quote straight */
  var band = $('#voiceBand'), quote = $('#frizzText'), fmap = $('#frizzMap'), sheen = $('#sheen');
  var FRIZZ = 34, frizzOn = !reduce, lastScale = -1;
  if (frizzOn) quote.classList.add('is-frizzy');
  function combQuote(vh) {
    var r = band.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    // frizzy while the quote rises from the bottom edge, combed straight by the time its top reaches 30% of the screen
    var q = quote.getBoundingClientRect();
    var p = clamp((vh - q.top) / (vh * .7), 0, 1);
    var e = 1 - Math.pow(1 - p, 2);
    if (sheen) sheen.style.setProperty('--sp', clamp((vh - r.top) / (vh + r.height), 0, 1).toFixed(3));
    if (!frizzOn) return;
    var s = Math.round(FRIZZ * (1 - e) * 10) / 10;
    if (s === lastScale) return;
    lastScale = s;
    if (s <= 0.2) { quote.classList.remove('is-frizzy'); }
    else { quote.classList.add('is-frizzy'); fmap.setAttribute('scale', s); }
  }

  /* ================================================================ scroll: dock and the quote */
  var hero = $('#top'), dock = $('#dock'), photo = $('.hero__photo img'), ticking = false;
  function onScroll() {
    ticking = false;
    var y = scrollY, vh = innerHeight;
    dock.classList.toggle('is-on', y > hero.offsetHeight * .7);
    if (!reduce && y < hero.offsetHeight) photo.style.translate = '0 ' + (y * .18).toFixed(1) + 'px';
    combQuote(vh);
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ================================================================ location */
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
  function match(b, q) { return !q || (b.city + ' ' + b.addr).indexOf(q) > -1; }

  /* ================================================================ the selected branch, shared by every section */
  var sel = null;
  function select(id, opts) {
    sel = id;
    renderList(); renderPanel(true); renderMap(); renderRoute(); renderVisit();
    if (opts && opts.scroll) $('#brPanel').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
  }

  /* ---- 5. choice: list */
  var region = 'all';
  $('#brRegions').innerHTML = D.regions.map(function (r) {
    return '<button type="button" role="radio" aria-checked="' + (r.id === 'all') + '" data-r="' + r.id + '">' + r.name + '</button>';
  }).join('');
  $('#brRegions').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    region = b.getAttribute('data-r');
    $$('button', this).forEach(function (c) { c.setAttribute('aria-checked', c === b); });
    renderList();
  });
  $('#brSearch').addEventListener('input', renderList);
  function renderList() {
    var q = $('#brSearch').value.trim();
    var list = sorted(D.branches.filter(function (b) { return (region === 'all' || b.region === region) && match(b, q); }));
    $('#brList').innerHTML = list.map(function (b) {
      var d = km(b);
      return '<button type="button" role="radio" aria-checked="' + (sel === b.id) + '" data-id="' + b.id + '"><b>' + b.city + '</b><small>' + b.addr + '</small>' + (d != null ? '<span class="km">' + fmtKm(d) + '</span>' : '') + '</button>';
    }).join('') || '<p class="empty">לא מצאנו סניף בשם הזה. נסי עיר קרובה.</p>';
    var st = $('#brStatus');
    if (!list.length) st.textContent = '';
    else if (userLoc) st.textContent = 'הכי קרוב אלייך: ' + list[0].city + ', ' + fmtKm(km(list[0]));
    else st.textContent = list.length === D.branches.length ? 'מצפון לדרום' : list.length + ' סניפים';
  }
  $('#brList').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-id]'); if (!b) return;
    select(b.getAttribute('data-id'), { scroll: matchMedia('(max-width: 1000px)').matches });
  });

  /* ---- 5. choice: panel */
  function renderPanel(swap) {
    var p = $('#brPanel'), b = byId[sel];
    var photo = '<div class="panel__photo" aria-hidden="true"><img src="img/station-640.webp" alt="" width="640" height="801" loading="lazy"></div>';
    if (!b) {
      p.innerHTML = '<div class="panel">' + photo + '<span class="panel__city panel__city--ask">בחרי סניף מהרשימה</span><p class="panel__addr">או שהאתר ימצא את הקרוב אלייך.</p><div class="panel__acts"><button type="button" class="pill" data-near><svg class="ic" aria-hidden="true"><use href="#i-locate"/></svg>הקרוב אליי</button></div></div>';
      return;
    }
    var d = km(b);
    p.innerHTML = '<div class="panel' + (swap && !reduce ? ' swap' : '') + '">' + photo +
      '<h3 class="panel__city">' + b.city + '</h3>' +
      '<p class="panel__addr">' + b.addr + ', ' + b.city + (d != null ? ' · ' + fmtKm(d) + ' ממך' : '') + '</p>' +
      '<div class="panel__acts"><button type="button" class="ts-button" data-book="' + b.id + '">קביעת תור ב' + b.city + '</button>' +
      '<a class="pill" href="' + wazeLink(b) + '" target="_blank" rel="noopener"><svg class="ic" aria-hidden="true"><use href="#i-nav"/></svg>Waze</a>' +
      '<a class="pill" href="' + waLink(b.wa, GREET + ' לסניף ' + b.city) + '" target="_blank" rel="noopener" aria-label="וואטסאפ לסניף ' + b.city + '"><svg class="ic" aria-hidden="true"><use href="#i-wa"/></svg>וואטסאפ</a></div></div>';
  }

  /* ---- 8. route: a plot of the real coordinates, no invented outline */
  var LBL = { // which side the name sits on; the tight cluster around Tel Aviv shows a name only when chosen
    kiryatata: 'r', hadera: 'l', netanya: 'l', kfarsaba: 'r', telaviv: 'l', petahtikva: 0, ramatgan: 0, yehud: 0, holon: 0,
    rishon: 'l', ramla: 'r', rehovot: 'l', ashdod: 'l', ashkelon: 'l', jerusalem: 'r', beersheva: 'r'
  };
  var MAP = (function () {
    var la = D.branches.map(function (b) { return b.lat; }), lo = D.branches.map(function (b) { return b.lng; });
    var maxLa = Math.max.apply(0, la), minLa = Math.min.apply(0, la), minLo = Math.min.apply(0, lo), maxLo = Math.max.apply(0, lo);
    var H = 900, K = H / (maxLa - minLa), cx = Math.cos(31.9 * Math.PI / 180), pad = 175;
    var W = (maxLo - minLo) * cx * K;
    return { w: W + pad * 2, h: H + 80, x: function (b) { return pad + (b.lng - minLo) * cx * K; }, y: function (b) { return 40 + (maxLa - b.lat) * K; } };
  })();
  var mapEl = $('#map');
  mapEl.setAttribute('viewBox', '0 0 ' + MAP.w.toFixed(0) + ' ' + MAP.h.toFixed(0));
  // one strand through the branches from north to south: decoration, not a route
  var strand = (function () {
    var pts = D.branches.slice().sort(function (a, b) { return b.lat - a.lat; }).map(function (b) { return [MAP.x(b), MAP.y(b)]; });
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' +
        (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return '<path class="strand" d="' + d + '"/>';
  })();
  function renderMap() {
    var out = strand, sb = byId[sel], sSide = sb ? (LBL[sb.id] || 'r') : null, sY = sb ? MAP.y(sb) : 0;
    D.branches.forEach(function (b) {
      var x = MAP.x(b).toFixed(1), y = MAP.y(b).toFixed(1), on = b.id === sel, side = LBL[b.id];
      if (sb && !on && side === sSide && Math.abs(MAP.y(b) - sY) < 34) side = 0; // make room for the chosen name
      out += '<g data-id="' + b.id + '"><circle class="halo' + (on ? ' on' : '') + '" cx="' + x + '" cy="' + y + '" r="12"/>' +
        '<circle class="dot' + (on ? ' on' : '') + '" cx="' + x + '" cy="' + y + '" r="' + (on ? 11 : 7.5) + '"/>' +
        '<circle class="hit" cx="' + x + '" cy="' + y + '" r="20"/>';
      if (side || on) {
        var s = side || 'r', tx = +x + (s === 'r' ? 20 : -20);
        out += '<text class="' + (on ? 'on' : '') + '" x="' + tx.toFixed(1) + '" y="' + (+y + 9).toFixed(1) + '" text-anchor="' + (s === 'r' ? 'end' : 'start') + '" direction="rtl">' + b.city + '</text>';
      }
      out += '</g>';
    });
    mapEl.innerHTML = '<title>מפת 16 הסניפים</title>' + out;
  }
  mapEl.addEventListener('click', function (e) {
    var g = e.target.closest('g[data-id]'); if (g) select(g.getAttribute('data-id'));
  });
  function renderRoute() {
    var b = byId[sel], el = $('#routeDest');
    if (!b) { el.innerHTML = '<span>בחרי סניף ברשימה או במפה, והניווט יחכה כאן.</span><a class="textlink" href="#branches">לרשימת הסניפים</a>'; return; }
    el.innerHTML = '<b>' + b.city + '</b><span>' + b.addr + ', ' + b.city + '</span>' +
      '<a class="ts-button" href="' + wazeLink(b) + '" target="_blank" rel="noopener"><svg class="ic" aria-hidden="true"><use href="#i-nav"/></svg>ניווט ב-Waze</a>';
  }

  /* ---- 9. visit: bring the chosen branch back beside the last step */
  function renderVisit() {
    var b = byId[sel];
    $('#visitLine').textContent = b ? 'סניף ' + b.city + ', ' + b.addr + '.' : 'השיער החלק שחלמת עליו, במרחק תור אחד.';
    $('#visitSub').textContent = b ? 'נשאר לבחור יום ושעה. הבקשה תגיע לסניף בוואטסאפ.' : 'בחרי סניף, יום ושעה. הבקשה תגיע לסניף בוואטסאפ.';
    $('#visitBook').textContent = b ? 'קביעת תור ב' + b.city : 'קביעת תור';
    $('#visitBook').setAttribute('data-book', b ? b.id : '');
    $('#visitWa').href = b ? waLink(b.wa, GREET + ' לסניף ' + b.city) : general;
  }

  select(null);

  /* ---- "nearest to me", anywhere on the page */
  document.addEventListener('click', function (e) {
    var n = e.target.closest('[data-near]'); if (!n) return;
    var inBook = !!n.closest('#book');
    locate(function (ok) {
      if (!ok) return;
      region = 'all'; $$('#brRegions button').forEach(function (c) { c.setAttribute('aria-checked', c.getAttribute('data-r') === 'all'); });
      var near = sorted(D.branches)[0];
      if (inBook) { bk.branch = near.id; renderPick(); updateFoot(); select(near.id); return; }
      select(near.id);
      if (!n.closest('#branches')) $('#branches').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ================================================================ booking */
  var book = $('#book'), body = $('#bookBody'), steps = $$('.step', book), nextB = $('#bookNext'), backB = $('#bookBack'), skipB = $('#bookSkip');
  var Q = {
    len: [['short', 'קצר'], ['shoulder', 'עד הכתפיים'], ['long', 'ארוך'], ['xlong', 'ארוך מאוד']],
    tex: [['frizz', 'חלק עם פריז'], ['wavy', 'גלי'], ['curly', 'מתולתל'], ['kinky', 'קרזולי']],
    prev: [['no', 'לא'], ['yes', 'כן'], ['unsure', 'לא בטוחה']]
  };
  var bk, cur = 0;
  function fresh(branch) { return { branch: branch || null, len: null, tex: null, prev: null, date: null, time: null, name: '', phone: '', note: '' }; }
  bk = fresh();

  $$('.chips[data-q]', book).forEach(function (box) {
    var q = box.getAttribute('data-q');
    box.setAttribute('role', 'radiogroup');
    box.innerHTML = Q[q].map(function (o) { return '<button type="button" class="chip" role="radio" aria-checked="false" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      bk[q] = b.getAttribute('data-v');
      $$('.chip', box).forEach(function (c) { c.setAttribute('aria-checked', c === b); });
      updateFoot();
    });
  });

  function renderPick() {
    var q = $('#bkSearch').value.trim();
    var list = sorted(D.branches.filter(function (b) { return match(b, q); }));
    $('#bkBranches').innerHTML = list.map(function (b) {
      var d = km(b);
      return '<button type="button" class="opt" role="radio" aria-checked="' + (bk.branch === b.id) + '" data-id="' + b.id + '"><span><b>' + b.city + '</b><small>' + b.addr + '</small></span>' + (d != null ? '<span class="opt__km">' + fmtKm(d) + '</span>' : '') + '</button>';
    }).join('') || '<p class="slots__empty">לא מצאנו סניף בשם הזה.</p>';
  }
  $('#bkSearch').addEventListener('input', renderPick);
  $('#bkBranches').addEventListener('click', function (e) {
    var b = e.target.closest('.opt'); if (!b) return;
    bk.branch = b.getAttribute('data-id'); bk.date = bk.time = null;
    $$('.opt', this).forEach(function (o) { o.setAttribute('aria-checked', o === b); });
    updateFoot();
  });

  // PLACEHOLDER availability: stable per branch, day and hour, until a real calendar is connected.
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function parseIso(s) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
  function busy(id, ds, t) { var h = 2166136261, s = id + ds + t; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100) < 34; }
  function slotsFor(d) {
    var ds = iso(d), now = new Date(), isToday = ds === iso(now);
    return (D.hours[d.getDay()] || []).map(function (t) {
      var hh = +t.split(':')[0], past = isToday && hh <= now.getHours() + 1;
      return { t: t, off: past || busy(bk.branch, ds, t) };
    });
  }
  function renderDays() {
    var out = '', d0 = new Date(); d0.setHours(0, 0, 0, 0);
    for (var i = 0; i < 21; i++) {
      var d = new Date(d0); d.setDate(d0.getDate() + i);
      var free = slotsFor(d).some(function (s) { return !s.off; }), ds = iso(d);
      out += '<button type="button" class="day" role="radio" aria-checked="' + (bk.date === ds) + '" data-d="' + ds + '"' + (free ? '' : ' disabled') + ' aria-label="יום ' + DAYS[d.getDay()] + ' ' + d.getDate() + '.' + (d.getMonth() + 1) + (free ? '' : ', אין תורים') + '"><small>' + (i === 0 ? 'היום' : i === 1 ? 'מחר' : DSHORT[d.getDay()]) + '</small><b>' + d.getDate() + '</b><small>' + (d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2) + '</small></button>';
    }
    $('#bkDays').innerHTML = out;
    if (!bk.date) { var first = $('.day:not(:disabled)', book); if (first) bk.date = first.getAttribute('data-d'); }
    $$('.day', book).forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-d') === bk.date); });
    renderSlots();
  }
  function renderSlots() {
    var list = bk.date ? slotsFor(parseIso(bk.date)) : [];
    $('#bkSlots').innerHTML = list.length ? list.map(function (s) {
      return '<button type="button" class="slot" role="radio" aria-checked="' + (bk.time === s.t) + '" data-t="' + s.t + '"' + (s.off ? ' disabled aria-label="' + s.t + ' תפוס"' : '') + '>' + s.t + '</button>';
    }).join('') : '<p class="slots__empty">אין תורים ביום הזה.</p>';
  }
  $('#bkDays').addEventListener('click', function (e) {
    var b = e.target.closest('.day'); if (!b || b.disabled) return;
    bk.date = b.getAttribute('data-d'); bk.time = null;
    $$('.day', this).forEach(function (x) { x.setAttribute('aria-checked', x === b); });
    renderSlots(); updateFoot();
  });
  $('#bkSlots').addEventListener('click', function (e) {
    var b = e.target.closest('.slot'); if (!b || b.disabled) return;
    bk.time = b.getAttribute('data-t');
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
    var b = byId[bk.branch], bits = [];
    if (b) bits.push(b.city); if (bk.date) bits.push(whenText(bk)); if (bk.time) bits.push(bk.time);
    $('#bookSum').textContent = bits.join(' · ');
    nextB.disabled = (cur === 0 && !bk.branch) || (cur === 2 && !(bk.date && bk.time));
    nextB.textContent = cur === 3 ? 'הכנת הבקשה' : 'המשך';
    skipB.hidden = cur !== 1 || !!(bk.len || bk.tex || bk.prev);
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
    if (i === 2) { var b = byId[bk.branch]; $('#bkWhere').textContent = 'סניף ' + b.city + ', ' + b.addr; renderDays(); }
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
    bk.name = name.value.trim(); bk.note = $('#bkNote').value.trim();
    var digits = phone.value.replace(/\D/g, '');
    if (digits.indexOf('972') === 0) digits = '0' + digits.slice(3);
    name.setAttribute('aria-invalid', !bk.name); phone.setAttribute('aria-invalid', 'false');
    if (!bk.name) { err.textContent = 'איך קוראים לך?'; name.focus(); return false; }
    if (!/^05\d{8}$/.test(digits)) { phone.setAttribute('aria-invalid', 'true'); err.textContent = 'צריך מספר נייד תקין, למשל 050-1234567.'; phone.focus(); return false; }
    bk.phone = digits.slice(0, 3) + '-' + digits.slice(3); err.textContent = '';
    return true;
  }

  var KEY = 'mh-booking';
  function save() { try { localStorage.setItem(KEY, JSON.stringify(bk)); } catch (e) {} showMine(); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function message(s) {
    var b = byId[s.branch], lines = [GREET + ' לסניף ' + b.city + '.', whenText(s) + ' בשעה ' + s.time, 'שם: ' + s.name, 'טלפון: ' + s.phone];
    var h = hairText(s); if (h) lines.push('שיער: ' + h);
    if (s.note) lines.push('הערה: ' + s.note);
    return lines.join('\n');
  }
  function renderDone() {
    var b = byId[bk.branch], h = hairText(bk);
    var rows = [['סניף', b.city + ', ' + b.addr], ['מועד', whenText(bk) + ', ' + bk.time], ['שם', bk.name], ['טלפון', bk.phone]];
    if (h) rows.push(['שיער', h]);
    $('#bkTicket').innerHTML = rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('');
    $('#bkSend').href = waLink(b.wa, message(bk));
    $('#bkNav').href = wazeLink(b);
  }
  $('#bkSend').addEventListener('click', function () { bk.sent = true; save(); });
  $('#bkIcs').addEventListener('click', function () {
    var b = byId[bk.branch], d = bk.date.replace(/-/g, ''), hh = bk.time.replace(':', '');
    var endH = ('0' + (+bk.time.split(':')[0] + 2)).slice(-2) + bk.time.split(':')[1]; // PLACEHOLDER: 2 hours, treatment length not on the site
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
    if (!s || !s.date || !byId[s.branch] || parseIso(s.date) < new Date(new Date().toDateString())) { box.hidden = true; return; }
    $('#myBookText').textContent = 'בקשת התור שלך: ' + whenText(s) + ' בשעה ' + s.time + ', ' + byId[s.branch].city;
    box.hidden = false;
  }
  $('#myBookView').addEventListener('click', function () { var s = load(); if (!s) return; bk = s; openBook(); go(4, 1); });
  showMine();

  var opener = null;
  function openBook(branch) {
    if (!book.open) { opener = document.activeElement; book.showModal(); }
    if (branch === undefined) return;
    bk = fresh(branch || null);
    $('#bkSearch').value = ''; $('#bkName').value = ''; $('#bkPhone').value = ''; $('#bkNote').value = ''; $('#bkErr').textContent = '';
    $$('.chips[data-q] .chip', book).forEach(function (c) { c.setAttribute('aria-checked', 'false'); });
    go(branch ? 1 : 0, 1);
  }
  book.addEventListener('close', function () { if (opener && opener.focus && document.contains(opener)) opener.focus({ preventScroll: true }); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-book]'); if (!b) return;
    openBook(b.getAttribute('data-book') || sel || '');
  });
})();
