/* Waymark: shared data, fare rules, ride simulation, map and icons.
   Everything lives in localStorage, so the rider, driver and operations
   pages stay in step across browser tabs. No backend. */
(function () {
  'use strict';

  var KEY = 'waymark.v1';
  var PRESENCE = 'waymark.driverSeen';

  var PLACES = [
    { id: 'station', name: 'Central Station', i: 5, j: 4 },
    { id: 'airport', name: 'Airport Terminal', i: 11, j: 0 },
    { id: 'market', name: 'Harbour Market', i: 1, j: 7 },
    { id: 'hospital', name: 'City Hospital', i: 8, j: 2 },
    { id: 'tech', name: 'Tech Park', i: 10, j: 6 },
    { id: 'square', name: 'Old Town Square', i: 3, j: 3 },
    { id: 'stadium', name: 'Stadium', i: 2, j: 1 },
    { id: 'mall', name: 'Riverside Mall', i: 7, j: 7 },
    { id: 'campus', name: 'University Gate', i: 9, j: 4 },
    { id: 'museum', name: 'Museum Quarter', i: 4, j: 6 }
  ];

  var TIERS = {
    standard: { name: 'Standard', note: '4 seats, everyday car', mult: 1, wait: 3 },
    comfort: { name: 'Comfort', note: 'Newer car, more legroom', mult: 1.3, wait: 5 },
    xl: { name: 'XL', note: '6 seats, room for luggage', mult: 1.65, wait: 8 }
  };

  var RATE = { base: 2.5, km: 1.2, min: 0.25, minimum: 6, commission: 0.18 };
  var SIM = { match: 4000, approach: 12000, board: 4000, trip: 18000, request: 15000 };
  var ME = 'd1'; /* the driver you control on the driver page */

  /* ---------- helpers */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) { return '$' + (Math.round(n * 100) / 100).toFixed(2); }
  function round(n) { return Math.round(n * 100) / 100; }
  function place(id) { return PLACES.filter(function (p) { return p.id === id; })[0]; }
  function clock(t) { return new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
  function day(t) { return new Date(t).toLocaleDateString([], { day: 'numeric', month: 'short' }); }
  function sameDay(a, b) { return new Date(a).toDateString() === new Date(b).toDateString(); }

  function trip(from, to) {
    var a = place(from), b = place(to);
    var km = round(Math.abs(a.i - b.i) * 0.7 + Math.abs(a.j - b.j) * 0.6);
    return { km: km, min: Math.round(km * 2.4 + 3) };
  }

  function quote(from, to, tier, surge) {
    var t = trip(from, to), m = TIERS[tier].mult;
    var base = RATE.base * m, dist = t.km * RATE.km * m, time = t.min * RATE.min * m;
    var sub = Math.max(base + dist + time, RATE.minimum * m);
    var total = round(sub * surge);
    return {
      km: t.km, min: t.min, surge: surge, total: total,
      lines: [
        ['Base fare', round(base)],
        ['Distance, ' + t.km.toFixed(1) + ' km', round(dist)],
        ['Time, ' + t.min + ' min', round(time)]
      ].concat(sub > base + dist + time + 0.001 ? [['Minimum fare top-up', round(sub - base - dist - time)]] : [])
        .concat(surge > 1 ? [['Busy-time pricing ×' + surge.toFixed(1), round(total - sub)]] : [])
    };
  }

  function driverShare(r) {
    if (r.status !== 'completed' || r.refunded) return 0;
    return round(r.fare * (1 - RATE.commission) + (r.tip || 0));
  }

  /* ---------- seed data */
  function seed() {
    var n = 7;
    function rnd() { n = (n * 16807) % 2147483647; return n / 2147483647; }
    function pick(a) { return a[Math.floor(rnd() * a.length)]; }

    var drivers = [
      ['d1', 'Sam Carter', 'Grey hybrid sedan', 'WM-4821', 'standard', 4.9, 'active', 1284],
      ['d2', 'Priya Nair', 'White electric hatchback', 'WM-1170', 'standard', 4.8, 'active', 903],
      ['d3', 'Leon Weber', 'Black executive sedan', 'WM-3306', 'comfort', 4.9, 'active', 1511],
      ['d4', 'Amara Okafor', 'Silver seven-seater', 'WM-7742', 'xl', 4.7, 'active', 642],
      ['d5', 'Mateo Silva', 'Blue hybrid sedan', 'WM-2958', 'standard', 4.6, 'active', 388],
      ['d6', 'Hana Sato', 'Black electric SUV', 'WM-6014', 'comfort', 5.0, 'active', 211],
      ['d7', 'Omar Haddad', 'White van, 6 seats', 'WM-8850', 'xl', 0, 'pending', 0],
      ['d8', 'Nina Kowalski', 'Red hatchback', 'WM-5527', 'standard', 0, 'pending', 0]
    ].map(function (d) {
      return {
        id: d[0], name: d[1], car: d[2], plate: d[3], tier: d[4], rating: d[5], status: d[6], trips: d[7],
        docs: { licence: true, insurance: true, background: d[6] !== 'pending' || d[0] === 'd7', inspection: true }
      };
    });

    var riders = ['Alex Morgan', 'Jordan Lee', 'Riya Sharma', 'Chris Adeyemi', 'Taylor Brooks', 'Dana Petrov', 'Kim Nguyen'];
    var rides = [], now = Date.now(), num = 1000;
    for (var d = 6; d >= 0; d--) {
      var count = 5 + Math.floor(rnd() * 5);
      for (var k = 0; k < count; k++) {
        var from = pick(PLACES).id, to = pick(PLACES).id;
        if (from === to) to = from === 'station' ? 'airport' : 'station';
        var tier = pick(['standard', 'standard', 'standard', 'comfort', 'xl']);
        var q = quote(from, to, tier, rnd() > 0.8 ? 1.3 : 1);
        var at = now - d * 86400000 - Math.floor(rnd() * 8 * 3600000) - 1800000;
        var cancelled = rnd() > 0.92;
        var drv = pick(drivers.filter(function (x) { return x.status === 'active' && x.tier === tier; }));
        if (rnd() > 0.65 && tier === 'standard') drv = drivers[0];
        rides.push({
          id: 'WM-' + (num++), rider: k === 0 && d % 2 === 0 ? 'Alex Morgan' : pick(riders.slice(1)),
          from: from, to: to, tier: tier, fare: q.total, km: q.km, min: q.min, surge: q.surge, lines: q.lines,
          pay: pick(['card', 'card', 'wallet', 'cash']), status: cancelled ? 'cancelled' : 'completed',
          driverId: drv.id, human: false, t: { requested: at, completed: cancelled ? null : at + q.min * 60000, cancelled: cancelled ? at + 90000 : null },
          rating: cancelled ? 0 : pick([5, 5, 5, 4, 4, 3]), tip: !cancelled && rnd() > 0.7 ? pick([1, 2, 3]) : 0, refunded: false
        });
      }
    }
    rides.sort(function (a, b) { return a.t.requested - b.t.requested; });
    rides.forEach(function (r, i) { r.id = 'WM-' + (1000 + i); });

    return {
      surge: 1.2, next: 1000 + rides.length, drivers: drivers, rides: rides,
      payouts: [{ at: now - 7 * 86400000, amount: 2184.6, drivers: 6 }, { at: now - 14 * 86400000, amount: 1972.15, drivers: 5 }],
      paidUpTo: now - 7 * 86400000,
      log: [
        { at: now - 5400000, text: 'Nina Kowalski sent a driver application' },
        { at: now - 3600000, text: 'Omar Haddad sent a driver application' }
      ]
    };
  }

  /* ---------- store */
  var memory = null;
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* storage blocked or corrupt: fall through */ }
    if (!memory) memory = seed();
    save(memory);
    return memory;
  }
  function save(s) {
    memory = s;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* keep in memory */ }
  }
  function update(fn) {
    var s = load();
    var out = fn(s);
    save(s);
    return out;
  }
  function note(s, text) {
    s.log.push({ at: Date.now(), text: text });
    if (s.log.length > 40) s.log.shift();
  }
  function reset() {
    try { localStorage.removeItem(KEY); localStorage.removeItem(PRESENCE); } catch (e) { }
    memory = null;
    load();
  }

  /* ---------- presence of a real (you) driver */
  function heartbeat(on) {
    try {
      if (on) localStorage.setItem(PRESENCE, String(Date.now()));
      else localStorage.removeItem(PRESENCE);
    } catch (e) { }
  }
  function driverIsHere() {
    try { return Date.now() - Number(localStorage.getItem(PRESENCE) || 0) < 4000; } catch (e) { return false; }
  }

  /* ---------- rides */
  var LIVE = ['requested', 'accepted', 'arrived', 'riding'];
  function isLive(r) { return LIVE.indexOf(r.status) >= 0; }
  function ride(s, id) { return s.rides.filter(function (r) { return r.id === id; })[0]; }
  function driver(s, id) { return s.drivers.filter(function (d) { return d.id === id; })[0]; }
  function busy(s, id) { return s.rides.some(function (r) { return isLive(r) && r.driverId === id; }); }

  function createRide(s, o) {
    var q = quote(o.from, o.to, o.tier, s.surge);
    var r = {
      id: 'WM-' + (s.next++), rider: o.rider, from: o.from, to: o.to, tier: o.tier,
      fare: q.total, km: q.km, min: q.min, surge: q.surge, lines: q.lines, pay: o.pay,
      status: 'requested', driverId: null, human: false, declinedByYou: false,
      t: { requested: Date.now() }, rating: 0, tip: 0, refunded: false, demo: !!o.demo
    };
    s.rides.push(r);
    note(s, r.rider + ' requested ' + r.id + ', ' + place(r.from).name + ' to ' + place(r.to).name);
    return r;
  }

  function advance(s, r, status) {
    r.status = status;
    r.t[status] = Date.now();
    var d = r.driverId ? driver(s, r.driverId) : null;
    var who = d ? d.name : 'System';
    var words = { accepted: ' accepted ', arrived: ' arrived for ', riding: ' started ', completed: ' completed ', cancelled: ' cancelled ' };
    if (status === 'cancelled') note(s, r.id + ' was cancelled');
    else if (words[status]) note(s, who + words[status] + r.id);
    if (status === 'completed' && d) d.trips++;
  }

  function assign(s, r, driverId, human) {
    r.driverId = driverId;
    r.human = human;
    advance(s, r, 'accepted');
  }

  /* Moves simulated rides forward. Safe to call from any page, any number of times. */
  function tick() {
    var s = load(), now = Date.now(), changed = false;
    s.rides.forEach(function (r) {
      if (!isLive(r)) return;
      if (r.status === 'requested') {
        var youCanTakeIt = driverIsHere() && !r.declinedByYou && !busy(s, ME) && driver(s, ME).status === 'active';
        var wait = youCanTakeIt ? SIM.request : SIM.match;
        var since = r.declinedByYou ? r.t.declined : r.t.requested;
        if (now - since < wait || r.demo) {
          if (r.demo && now - r.t.requested > SIM.request) { advance(s, r, 'cancelled'); changed = true; }
          return;
        }
        var free = s.drivers.filter(function (d) {
          return d.id !== ME && d.status === 'active' && d.tier === r.tier && !busy(s, d.id);
        });
        if (free.length) assign(s, r, free[0].id, false);
        else { advance(s, r, 'cancelled'); r.noDriver = true; }
        changed = true;
        return;
      }
      if (r.human && driverIsHere()) return; /* you press the buttons */
      if (r.status === 'accepted' && now - r.t.accepted > SIM.approach) { advance(s, r, 'arrived'); changed = true; }
      else if (r.status === 'arrived' && now - r.t.arrived > SIM.board) { advance(s, r, 'riding'); changed = true; }
      else if (r.status === 'riding' && now - r.t.riding > SIM.trip) { advance(s, r, 'completed'); changed = true; }
    });
    if (changed) save(s);
    return changed;
  }

  /* ---------- map: a straight-grid city */
  function X(i) { return 60 + i * 80; }
  function Y(j) { return 60 + j * 72; }
  var calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function route(a, b) {
    var mi = Math.round((a.i + b.i) / 2);
    return [[X(a.i), Y(a.j)], [X(mi), Y(a.j)], [X(mi), Y(b.j)], [X(b.i), Y(b.j)]];
  }
  /* where a driver starts from before reaching the pickup */
  function approachFrom(p) { return { i: p.i > 5 ? p.i - 3 : p.i + 3, j: p.j > 4 ? p.j - 2 : p.j + 2 }; }

  function along(pts, f) {
    var seg = [], total = 0, i;
    for (i = 1; i < pts.length; i++) {
      var len = Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
      seg.push(len); total += len;
    }
    var left = Math.max(0, Math.min(1, f)) * total;
    for (i = 0; i < seg.length; i++) {
      if (seg[i] === 0) continue;
      if (left <= seg[i] || i === seg.length - 1) {
        var k = Math.min(1, left / seg[i]);
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
      }
      left -= seg[i];
    }
    return pts[pts.length - 1];
  }

  function carPosition(r) {
    var a = place(r.from), b = place(r.to), now = Date.now();
    var inbound = route(approachFrom(a), a);
    if (r.status === 'accepted') return along(inbound, (now - r.t.accepted) / SIM.approach);
    if (r.status === 'arrived') return [X(a.i), Y(a.j)];
    if (r.status === 'riding') return along(route(a, b), (now - r.t.riding) / SIM.trip);
    return null;
  }

  var baseCache = null;
  function baseMap() {
    if (baseCache) return baseCache;
    var h = '<rect x="-600" y="-600" width="2200" height="1900" class="m-land"/>';
    var i, j, n = 3;
    for (i = -4; i <= 14; i++) for (j = -4; j <= 11; j++) {
      n = (n * 9301 + 49297) % 233280;
      h += '<rect class="m-block b' + (n % 3) + '" x="' + (X(i) + 7) + '" y="' + (Y(j) + 7) + '" width="66" height="58" rx="7"/>';
    }
    h += '<polygon points="-600,470 250,470 330,560 640,560 760,700 1600,700 1600,760 735,760 615,620 305,620 225,530 -600,530" class="m-water"/>';
    [[1, 2, 2, 1], [6, 0, 1, 2], [8, 5, 1, 1], [3, 4, 1, 1]].forEach(function (p) {
      h += '<rect class="m-park" rx="10" x="' + (X(p[0]) + 7) + '" y="' + (Y(p[1]) + 7) + '" width="' + (p[2] * 80 - 14) + '" height="' + (p[3] * 72 - 14) + '"/>';
    });
    for (i = -4; i <= 15; i++) h += '<path class="m-road' + (i === 5 || i === 9 ? ' m-main' : '') + '" d="M' + X(i) + ' -600V1300"/>';
    for (j = -4; j <= 12; j++) h += '<path class="m-road' + (j === 4 ? ' m-main' : '') + '" d="M-600 ' + Y(j) + 'H1600"/>';
    baseCache = h;
    return h;
  }

  function line(pts, cls, extra) {
    return '<polyline class="' + cls + '" points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '"' + (extra || '') + '/>';
  }
  function carBody(extra) {
    return '<g class="m-body' + (extra ? ' ' + extra : '') + '"><rect x="-13" y="-13" width="26" height="26" rx="9"/><path d="M-7 3v-4l2-5h10l2 5v4zM-7 -1h14M-5 3v3M5 3v3"/></g>';
  }
  var IDLE = [[2.5, 4], [6, 3], [9, 1.5], [7, 5], [4, 1], [10.5, 4], [1, 5], [11, 2.5]];
  function pin(x, y, cls, label) {
    var w = label.length * 8.2 + 20;
    return '<g class="' + cls + '">' +
      (cls.indexOf('from') >= 0 ? '<rect class="ring" x="' + (x - 8) + '" y="' + (y - 8) + '" width="16" height="16" rx="8"/>' : '') +
      '<rect class="dot" x="' + (x - 8) + '" y="' + (y - 8) + '" width="16" height="16" rx="8"/>' +
      '<rect class="tag" x="' + (x - w / 2) + '" y="' + (y - 42) + '" width="' + w + '" height="25" rx="12.5"/>' +
      '<text x="' + x + '" y="' + (y - 25) + '">' + label + '</text></g>';
  }

  function setBox(svg, b) { svg.setAttribute('viewBox', [b.x, b.y, b.w, b.h].map(function (v) { return v.toFixed(1); }).join(' ')); }

  /* opts: from, to (place ids), rides (live rides to draw), idle, many, focus, searching */
  function drawMap(svg, opts) {
    if (!svg.dataset.ready) {
      svg.innerHTML = '<g>' + baseMap() + '</g><g class="m-over"></g><g class="m-cars"></g><g class="m-top"></g>';
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      svg.dataset.ready = '1';
    }
    var a = opts.from && place(opts.from), b = opts.to && place(opts.to), rides = opts.rides || [], focus = [];
    if (a && b) focus = focus.concat(route(a, b));
    rides.forEach(function (r) {
      if (!opts.many && r.status === 'accepted') focus = focus.concat(route(approachFrom(place(r.from)), place(r.from)));
    });

    /* static layer: only rebuilt when something on it changes, so CSS animations keep running */
    var key = JSON.stringify([opts.from, opts.to, !!opts.idle, !!opts.many, !!opts.searching, rides.map(function (r) { return r.id + r.status; })]);
    if (svg._key !== key) {
      var rk = a && b ? a.id + '>' + b.id : '';
      var fresh = rk && rk !== svg._route && !calm;
      svg._route = rk; svg._key = key;
      var h = '', top = '';
      if (a && b) {
        var pts = route(a, b);
        h += line(pts, 'm-route-case' + (fresh ? ' draw' : ''), ' pathLength="1"') + line(pts, 'm-route' + (fresh ? ' draw' : ''), ' pathLength="1"');
      }
      PLACES.forEach(function (p) {
        var on = (a && p.id === a.id) || (b && p.id === b.id);
        if (!on) h += '<rect class="m-poi" x="' + (X(p.i) - 4) + '" y="' + (Y(p.j) - 4) + '" width="8" height="8" rx="4"/>' +
          '<text class="m-label" x="' + X(p.i) + '" y="' + (Y(p.j) - 11) + '">' + p.name + '</text>';
      });
      if (opts.idle) {
        IDLE.forEach(function (c, k) {
          h += '<g class="m-car idle" transform="translate(' + X(c[0]) + ' ' + Y(c[1]) + ')">' +
            carBody((c[0] % 1 === 0 ? 'dy' : 'dx') + (k % 2 ? ' slow' : '')) + '</g>';
        });
      }
      rides.forEach(function (r) {
        var ra = place(r.from), rb = place(r.to);
        if (opts.many) {
          h += line(route(ra, rb), 'm-route thin');
          h += '<rect class="m-end" x="' + (X(rb.i) - 6) + '" y="' + (Y(rb.j) - 6) + '" width="12" height="12" rx="6"/>';
        } else if (r.status === 'accepted') {
          h += line(route(approachFrom(ra), ra), 'm-route dash');
        }
      });
      if (opts.searching && a) {
        [0, 0.6, 1.2].forEach(function (d) {
          top += '<rect class="radar" style="animation-delay:' + d + 's" x="' + (X(a.i) - 10) + '" y="' + (Y(a.j) - 10) + '" width="20" height="20" rx="10"/>';
        });
      }
      if (a) top += pin(X(a.i), Y(a.j), 'm-pin from' + (fresh ? ' drop' : ''), a.name);
      if (b) top += pin(X(b.i), Y(b.j), 'm-pin to' + (fresh ? ' drop late' : ''), b.name);
      svg.querySelector('.m-over').innerHTML = h;
      svg.querySelector('.m-top').innerHTML = top;
    }

    /* moving cars are kept between calls and glide to each new position */
    var layer = svg.querySelector('.m-cars'), seen = {}, now = Date.now();
    var gap = svg._last ? Math.min(1000, now - svg._last) : 300;
    svg._last = now;
    svg.style.setProperty('--glide', (gap / 1000).toFixed(2) + 's');
    rides.forEach(function (r) {
      var pos = carPosition(r);
      if (!pos) return;
      seen[r.id] = 1;
      var tf = 'translate(' + pos[0].toFixed(1) + 'px,' + pos[1].toFixed(1) + 'px)';
      var el = layer.querySelector('[data-k="' + r.id + '"]');
      if (!el) layer.insertAdjacentHTML('beforeend', '<g class="m-car live" data-k="' + r.id + '" style="transform:' + tf + '">' + carBody() + '</g>');
      else el.style.transform = tf;
    });
    Array.prototype.slice.call(layer.children).forEach(function (el) { if (!seen[el.getAttribute('data-k')]) layer.removeChild(el); });

    /* frame: fit the route (never crop it), or fill the box when there is nothing to fit */
    var box = { x: 0, y: 0, w: 1000, h: 696 }, fit = opts.focus && focus.length;
    if (fit) {
      var xs = focus.map(function (p) { return p[0]; }), ys = focus.map(function (p) { return p[1]; });
      var x0 = Math.min.apply(null, xs) - 110, x1 = Math.max.apply(null, xs) + 110;
      var y0 = Math.min.apply(null, ys) - 90, y1 = Math.max.apply(null, ys) + 70;
      var w = Math.max(x1 - x0, 460), hh = Math.max(y1 - y0, 360);
      box = { x: (x0 + x1 - w) / 2, y: (y0 + y1 - hh) / 2, w: w, h: hh };
    }
    var cw = svg.clientWidth, ch = svg.clientHeight;
    if (cw > 0 && ch > 0) {
      var A = cw / ch, cx = box.x + box.w / 2, cy = box.y + box.h / 2;
      if ((box.w / box.h > A) === !!fit) box.h = box.w / A; else box.w = box.h * A;
      box.x = cx - box.w / 2; box.y = cy - box.h / 2;
    }
    svg._target = box;
    if (!svg._box || calm) { svg._box = { x: box.x, y: box.y, w: box.w, h: box.h }; setBox(svg, box); return; }
    if (svg._anim) return;
    svg._anim = true;
    requestAnimationFrame(function step() {
      var c = svg._box, t = svg._target, d = 0;
      ['x', 'y', 'w', 'h'].forEach(function (k) { c[k] += (t[k] - c[k]) * 0.1; d = Math.max(d, Math.abs(t[k] - c[k])); });
      if (d < 0.4) { svg._box = { x: t.x, y: t.y, w: t.w, h: t.h }; setBox(svg, t); svg._anim = false; return; }
      setBox(svg, c);
      requestAnimationFrame(step);
    });
  }

  /* replaces a panel's content; animates it in only when the view itself changes */
  function swap(el, html, key) {
    var fresh = key !== el._vk;
    el._vk = key;
    el.classList.toggle('enter', fresh && !calm);
    el.innerHTML = html;
    paintIcons(el);
    clearTimeout(el._t);
    if (fresh) el._t = setTimeout(function () { el.classList.remove('enter'); }, 900);
  }
  /* ---------- icons: one hand-drawn set, square ends */
  var ICONS = {
    car: 'M3 17v-5l2.5-6h13L21 12v5zM3 12h18M6 17v3M18 17v3M7 14.5h2M15 14.5h2',
    pin: 'M12 21l-6-8V4h12v9zM10 8h4v4h-4z',
    clock: 'M12 3a9 9 0 1 1 0 18a9 9 0 0 1 0-18zM12 7v5h4',
    user: 'M8 4h8v8H8zM4 21v-5h16v5',
    shield: 'M12 3l8 3v6l-3 6l-5 3l-5-3l-3-6V6zM8.5 12l2.5 2.5l4.5-5',
    card: 'M3 6h18v12H3zM3 10h18M6 15h4',
    cash: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5zM6 12h.5M17.5 12h.5',
    wallet: 'M4 8V5h13v3M4 8h16v11H4zM15 12h5v4h-5z',
    star: 'M12 3l2.7 5.8l6.3.8l-4.6 4.4l1.2 6.3L12 17.2l-5.6 3.1l1.2-6.3L3 9.600l6.3-.8z',
    arrow: 'M4 12h15M13 6l6 6l-6 6',
    back: 'M20 12H5M11 6l-6 6l6 6',
    check: 'M4 12.5l5 5L20 6.5',
    x: 'M5 5l14 14M19 5L5 19',
    phone: 'M5 4h4l2 5l-3 2l5 5l2-3l5 2v4h-3C10 19 5 12 5 7z',
    share: 'M12 15V4M7.5 8.500L12 4l4.500 4.500M5 13v7h14v-7',
    search: 'M10.5 4a6.5 6.5 0 1 1 0 13a6.5 6.5 0 0 1 0-13zM15.5 15.5L21 21',
    power: 'M12 3v9M7 6.5a8 8 0 1 0 10 0',
    bell: 'M6 17V9l3-4h6l3 4v8M4 17h16M10 20h4',
    bolt: 'M13 3L5 13.5h6L10 21l9-11.500h-6z',
    doc: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
    grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    list: 'M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1',
    chart: 'M4 4v16h16M8 16v-5M12.500 16V8M17 16v-8',
    reset: 'M5 5v5h5M5.500 10a7.500 7.500 0 1 1-.5 5',
    users: 'M6 5h6v6H6zM3 20v-5h12v5M15 5h4v6h-4M18 15h3v5h-3'
  };
  function icon(name) {
    return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS[name] + '"/></svg>';
  }
  function paintIcons(root) {
    (root || document).querySelectorAll('[data-i]').forEach(function (el) {
      el.insertAdjacentHTML('afterbegin', icon(el.getAttribute('data-i')));
      el.removeAttribute('data-i');
    });
  }

  var toastTimer;
  function toast(text) {
    var el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, 3200);
  }

  /* runs fn now, on a timer, and whenever another tab changes the data */
  function live(fn, every) {
    function run() { tick(); fn(load()); }
    run();
    setInterval(run, every || 500);
    window.addEventListener('storage', function () { fn(load()); });
    return run;
  }

  /* text beside the phone on desktop; n = [eyebrow, title, text, [things to try]] */
  function sidenote(key, n) {
    var el = document.getElementById('note');
    if (!el || !n || el._k === key) return;
    el._k = key;
    el.innerHTML = '<span class="eyebrow">' + esc(n[0]) + '</span><h2>' + esc(n[1]) + '</h2><p>' + esc(n[2]) + '</p>' +
      (n[3] && n[3].length ? '<div class="tries">' + n[3].map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '');
    el.classList.remove('swap');
    void el.offsetWidth;
    if (!calm) el.classList.add('swap');
  }

  /* floating bar that links the four demo pages (hidden inside the website's previews) */
  function demobar(current) {
    if (window.top !== window) return;
    var items = [['index.html', 'Website', 'site'], ['rider.html', 'Rider', 'rider'], ['driver.html', 'Driver', 'driver'], ['admin.html', 'Console', 'admin']];
    var el = document.createElement('nav');
    el.className = 'demobar';
    el.setAttribute('aria-label', 'Demo pages');
    el.innerHTML = '<span class="tag">DEMO</span>' + items.map(function (i) {
      return '<a href="' + i[0] + '"' + (i[2] === current ? ' class="on" aria-current="page"' : '') + '>' + i[1] + '</a>';
    }).join('') + '<button type="button">' + icon('reset') + 'Reset</button>';
    document.body.appendChild(el);
    el.querySelector('button').addEventListener('click', function () {
      reset();
      try { sessionStorage.removeItem('waymark.online'); } catch (e) { }
      location.reload();
    });
  }

  window.WM = {
    PLACES: PLACES, TIERS: TIERS, RATE: RATE, SIM: SIM, ME: ME,
    esc: esc, money: money, round: round, place: place, clock: clock, day: day, sameDay: sameDay,
    quote: quote, driverShare: driverShare, load: load, update: update, note: note, reset: reset,
    heartbeat: heartbeat, driverIsHere: driverIsHere, isLive: isLive, ride: ride, driver: driver, busy: busy,
    createRide: createRide, advance: advance, assign: assign, drawMap: drawMap, swap: swap, calm: calm,
    icon: icon, paintIcons: paintIcons, toast: toast, live: live, demobar: demobar, sidenote: sidenote
  };
})();
