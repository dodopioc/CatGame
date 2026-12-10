/* Capy Onsen — logique du jeu, interface et effets. */
(function () {
  'use strict';
  var Art = window.CapyArt, Lv = window.CapyLevels, Snd = window.CapyAudio;
  var TYPES = Art.TYPES, ICONS = Art.ICONS;

  /* ================= Utilitaires ================= */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function hydrateIcons(root) { $$('[data-icon]', root).forEach(function (e) { if (!e.firstChild) e.innerHTML = ICONS[e.dataset.icon] || ''; }); }
  function fmtTime(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  var app = $('#app'), fx = $('#fx'), board = $('#board'), modal = $('#modal'), modalCard = $('#modal-card');
  function appRect() { return app.getBoundingClientRect(); }
  function relRect(e) { var r = e.getBoundingClientRect(), a = appRect(); return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height }; }

  /* ================= Sauvegarde ================= */
  var SAVE_KEY = 'capyOnsen.save.v1';
  var BOOST_COST = { undo: 30, shuffle: 50, shelf: 60, freeze: 40 };
  var BOOST_NAME = { undo: 'Sieste', shuffle: 'Éclaboussure', shelf: 'Serviette', freeze: 'Thé chaud' };
  var BOOST_DESC = {
    undo: 'Annule le dernier déplacement.',
    shuffle: 'Mélange tous les capys visibles.',
    shelf: 'Ajoute une étagère bonus de 3 places pour ce niveau.',
    freeze: 'Met le minuteur en pause pendant 15 secondes (en énigme : +3 coups).'
  };
  function defaults() {
    return {
      unlocked: 1, stars: {}, best: {}, leaves: 60,
      boosters: { undo: 3, shuffle: 2, shelf: 2, freeze: 2 },
      settings: { music: true, sfx: true, vib: true, relaxed: false },
      tut: {}
    };
  }
  function loadSave() {
    var d = defaults();
    try {
      var s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!s) return d;
      return {
        unlocked: s.unlocked || 1, stars: s.stars || {}, best: s.best || {}, leaves: typeof s.leaves === 'number' ? s.leaves : d.leaves,
        boosters: Object.assign(d.boosters, s.boosters || {}), settings: Object.assign(d.settings, s.settings || {}), tut: s.tut || {}
      };
    } catch (e) { return d; }
  }
  var save = loadSave();
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* stockage indisponible */ } }

  function vib(ms) { if (save.settings.vib && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* */ } } }
  function sfx(name, arg) { Snd.play(name, arg); }

  /* ================= Toast ================= */
  var toastT = 0;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, msg.length > 45 ? 3400 : 2000);
  }

  /* ================= Écrans ================= */
  var screen = 'title';
  function show(name) {
    ['title', 'map', 'game'].forEach(function (n) { $('#scr-' + n).classList.toggle('hidden', n !== name); });
    var s = $('#scr-' + name); s.classList.remove('enter'); void s.offsetWidth; s.classList.add('enter');
    screen = name;
    updateLeaves();
    if (name !== 'game') clearFx();
  }
  function clearFx() { fx.innerHTML = ''; }
  function updateLeaves() { $$('.leaves-val').forEach(function (e) { e.textContent = save.leaves; }); }

  /* ================= Décor ================= */
  (function petals() {
    var box = $('#petals');
    for (var i = 0; i < 11; i++) {
      var p = el('div', 'petal');
      var sc = rand(0.7, 1.3);
      p.style.left = rand(-5, 95) + '%';
      p.style.animationDuration = rand(10, 18) + 's';
      p.style.animationDelay = (-rand(0, 18)) + 's';
      p.style.width = (12 * sc) + 'px'; p.style.height = (9 * sc) + 'px';
      p.style.opacity = rand(0.5, 0.9);
      box.appendChild(p);
    }
  })();
  $('.ts-capy').innerHTML = Art.capySVG(0);
  $('.ts-capy2').innerHTML = Art.capySVG(1);
  hydrateIcons(document);

  /* ================= Modales ================= */
  var modalOpen = false, modalHandlers = {};
  function openModal(html, handlers) {
    modalCard.innerHTML = html;
    hydrateIcons(modalCard);
    modalHandlers = handlers || {};
    modal.classList.remove('hidden');
    modalCard.style.animation = 'none'; void modalCard.offsetWidth; modalCard.style.animation = '';
    modalOpen = true;
  }
  function closeModal() { modal.classList.add('hidden'); modalOpen = false; modalHandlers = {}; }
  modalCard.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    sfx('click');
    var h = modalHandlers[b.dataset.act];
    if (h) h(b);
  });

  function settingsHTML() {
    var st = save.settings;
    function tg(key, ico, lbl, sub) {
      return '<button class="toggle' + (st[key] ? ' on' : '') + '" data-act="tg" data-k="' + key + '"><span class="t-ico" data-icon="' + ico + '"></span><span class="t-lbl">' + lbl + (sub ? '<small>' + sub + '</small>' : '') + '</span><span class="sw"></span></button>';
    }
    return '<h2>Paramètres</h2><div class="settings-list">' +
      tg('music', 'music', 'Musique') + tg('sfx', 'sound', 'Effets sonores') + tg('vib', 'vibe', 'Vibrations') +
      tg('relaxed', 'zen', 'Mode détente', 'Pas de minuteur, juste le plaisir') +
      '</div><div class="actions"><button class="btn btn-mint" data-act="close">OK</button></div>' +
      '<button class="link-btn" data-act="reset">Réinitialiser la progression</button>';
  }
  function openSettings(onClose) {
    openModal(settingsHTML(), {
      tg: function (b) {
        var k = b.dataset.k; save.settings[k] = !save.settings[k]; persist();
        b.classList.toggle('on', save.settings[k]);
        if (k === 'music') Snd.setMusic(save.settings.music);
        if (k === 'sfx') Snd.setSfx(save.settings.sfx);
        if (k === 'vib') vib(30);
        if (k === 'relaxed' && G) updateTimer(true);
      },
      close: function () { closeModal(); if (onClose) onClose(); },
      reset: function () {
        openModal('<h2>Tout effacer ?</h2><p>Tes étoiles, tes feuilles et tes niveaux débloqués seront perdus.</p><div class="actions"><button class="btn" data-act="yes">Oui, effacer</button><button class="btn btn-ghost" data-act="no">Annuler</button></div>', {
          yes: function () {
            try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* */ }
            save = defaults(); persist(); closeModal(); G = null; show('title'); toast('Progression réinitialisée');
          },
          no: function () { openSettings(onClose); }
        });
      }
    });
  }

  /* ================= Titre ================= */
  $('#btn-play').addEventListener('click', function () { sfx('click'); openMap(); });
  $('#btn-title-settings').addEventListener('click', function () { sfx('click'); openSettings(); });
  $('#btn-map-back').addEventListener('click', function () { sfx('click'); show('title'); });
  $('#btn-map-settings').addEventListener('click', function () { sfx('click'); openSettings(); });

  /* Audio : démarre après le premier geste */
  function firstGesture() {
    Snd.init(); Snd.setMusic(save.settings.music); Snd.setSfx(save.settings.sfx);
  }
  window.addEventListener('pointerdown', firstGesture, { capture: true });
  window.addEventListener('keydown', firstGesture, { capture: true });

  /* ================= Carte ================= */
  function openMap() {
    pregen(save.unlocked);
    show('map');
    renderMap();
  }
  function renderMap() {
    var scroll = $('#map-scroll'), inner = $('#map-inner');
    inner.innerHTML = '';
    var count = Math.max(Lv.MAIN_LEVELS + 6, save.unlocked + 8);
    var gap = 100, top = 120, W = scroll.clientWidth || 360;
    var H = count * gap + top + 60;
    inner.style.height = H + 'px';
    var pts = [];
    for (var i = 0; i < count; i++) {
      var x = W * (0.5 + Math.sin(i * 0.82) * 0.27);
      var y = H - 110 - i * gap;
      pts.push([x, y]);
    }
    var d = 'M' + pts[0][0] + ' ' + (pts[0][1] + 60);
    d += ' L' + pts[0][0] + ' ' + pts[0][1];
    for (i = 1; i < pts.length; i++) {
      var p0 = pts[i - 1], p1 = pts[i];
      var my = (p0[1] + p1[1]) / 2;
      d += ' C' + p0[0] + ' ' + my + ' ' + p1[0] + ' ' + my + ' ' + p1[0] + ' ' + p1[1];
    }
    var svg = '<svg class="path" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' +
      '<path d="' + d + '" stroke="#F1D9C8" stroke-width="26" fill="none" stroke-linecap="round"/>' +
      '<path d="' + d + '" stroke="#FFF6EC" stroke-width="18" fill="none" stroke-linecap="round"/>' +
      '<path d="' + d + '" stroke="#F3D3BC" stroke-width="5" fill="none" stroke-dasharray="2 18" stroke-linecap="round"/></svg>';
    inner.insertAdjacentHTML('beforeend', svg);
    // décorations
    var decos = ['map-tree', 'map-lantern', 'map-pond', 'map-tree', 'map-lantern'];
    for (i = 1; i < count; i += 2) {
      var side = Math.sin(i * 0.82) > 0 ? 0.13 : 0.8;
      var dc = el('div', 'map-deco ' + decos[i % decos.length]);
      dc.style.left = (W * side + rand(-12, 12) - 30) + 'px';
      dc.style.top = (pts[i][1] - 30 + rand(-10, 10)) + 'px';
      inner.appendChild(dc);
    }
    if (count > Lv.MAIN_LEVELS) {
      var bn = el('div', 'map-banner', '✦ Mode infini ✦');
      bn.style.top = (pts[Lv.MAIN_LEVELS - 1][1] - gap / 2 - 16) + 'px';
      inner.appendChild(bn);
    }
    for (i = 0; i < count; i++) {
      var n = i + 1;
      var node = el('button', 'node');
      node.style.left = pts[i][0] + 'px'; node.style.top = pts[i][1] + 'px';
      node.dataset.n = n;
      var st = save.stars[n] || 0;
      if (n > save.unlocked) { node.classList.add('locked'); node.innerHTML = '<span class="n-lock" data-icon="lock"></span>'; node.setAttribute('aria-label', 'Niveau ' + n + ' verrouillé'); }
      else {
        node.textContent = n;
        node.setAttribute('aria-label', 'Niveau ' + n);
        if (st) node.classList.add('done');
        if (n === save.unlocked) { node.classList.add('current'); node.insertAdjacentHTML('beforeend', '<span class="n-capy">' + Art.capySVG(0) + '</span>'); }
        if (n > Lv.MAIN_LEVELS) node.classList.add('endless');
        if (Lv.isPuzzle(n)) { node.classList.add('puzzle'); node.insertAdjacentHTML('beforeend', '<span class="n-tag" data-icon="paw"></span>'); }
        var stars = '<span class="n-stars">';
        for (var k = 0; k < 3; k++) stars += '<span data-icon="star"' + (k < st ? ' class="on"' : '') + '></span>';
        node.insertAdjacentHTML('beforeend', stars + '</span>');
      }
      inner.appendChild(node);
    }
    hydrateIcons(inner);
    var cur = pts[Math.min(save.unlocked, count) - 1];
    scroll.scrollTop = Math.max(0, cur[1] - scroll.clientHeight * 0.55);
  }
  $('#map-inner').addEventListener('click', function (e) {
    var node = e.target.closest('.node'); if (!node) return;
    var n = +node.dataset.n;
    if (n > save.unlocked) { sfx('error'); node.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 250); toast('Termine d\'abord le niveau ' + save.unlocked + ' !'); return; }
    sfx('click'); startLevel(n);
  });

  /* ================= État de jeu ================= */
  var G = null;
  var elMap = new Map();      // id -> élément capy
  var shelfEls = [];          // éléments d'étagères
  var poolEls = [];

  /* ===== Calculs en arrière-plan (Web Worker) =====
     Génère à l'avance les niveaux du mode infini et cherche les impasses
     sans bloquer l'écran. Si le navigateur refuse le worker, le jeu marche quand même. */
  var worker = null;
  try {
    var wsrc = 'var Lv=(' + window.CapyLevelsFactory.toString() + ')();' +
      'onmessage=function(e){var d=e.data;try{' +
      'if(d.type==="gen"){postMessage({type:"gen",n:d.n,lv:Lv.makeLevel(d.n)});}' +
      'else{postMessage({type:"check",id:d.id,res:Lv.analyze(d.lv,d.limit)});}' +
      '}catch(err){postMessage({type:d.type,id:d.id,n:d.n,err:String(err)});}};';
    worker = new Worker(URL.createObjectURL(new Blob([wsrc], { type: 'text/javascript' })));
    worker.onmessage = function (e) {
      var d = e.data;
      if (d.type === 'gen') { genBusy[d.n] = false; if (d.lv) Lv.prime(d.n, d.lv); return; }
      chk.busy = false;
      if (d.res && d.res.status === 'dead' && d.id === chk.seq && G && !G.over && !G.busy) declareDead(null);
      pumpCheck();
    };
    worker.onerror = function () { worker = null; };
  } catch (e) { worker = null; }
  var genBusy = {};
  function pregen(n) {
    if (!worker || n < 2 || Lv.isCached(n) || genBusy[n]) return;
    genBusy[n] = true; worker.postMessage({ type: 'gen', n: n });
  }
  /* État courant au format « niveau » pour le solveur (caisses décomptées, portillons ouverts retirés) */
  function solverState() {
    return { shelves: G.shelves.map(function (sh) {
      var c = clone(sh);
      if (c.crate) c.crate = Math.max(0, c.crate - G.matches);
      if (c.gate != null && ((G.cleared >> c.gate) & 1)) delete c.gate;
      return c;
    }) };
  }
  var chk = { seq: 0, busy: false, pending: false };
  function invalidateCheck() { chk.seq++; chk.pending = false; }
  function requestDeadCheck() { chk.pending = true; pumpCheck(); }
  function pumpCheck() {
    if (!worker || chk.busy || !chk.pending || !G || G.over) return;
    chk.pending = false;
    // la preuve complète n'aboutit qu'en fin de partie : inutile de chauffer le téléphone avant
    if (totalCells() > 33) return;
    chk.busy = true;
    worker.postMessage({ type: 'check', id: chk.seq, lv: solverState(), limit: 25000 });
  }
  function declareDead(why) {
    if (!G || G.over) return;
    G.over = true; G.deadWhy = why;
    setTimeout(function () { loseModal('dead'); }, 650);
  }

  function startLevel(n) {
    closeModal();
    clearFx();
    invalidateCheck();
    var lv = Lv.makeLevel(n);
    var orders = pickInitialOrders(lv);
    G = {
      n: n, lv: lv, shelves: lv.shelves, pools: orders, matches: 0, score: 0, moves: 0,
      timeTotal: lv.time, timeLeft: lv.time, freezeUntil: 0, combo: 0, lastMatch: -1e9,
      undo: [], busy: false, over: false, started: false, selected: null, extra: false, lastTimeText: '',
      cleared: 0, puzzle: !!lv.puzzle, movesLeft: lv.moveLimit || 0, boosted: false, deadWhy: null
    };
    elMap.forEach(function (e) { e.remove(); }); elMap.clear();
    board.innerHTML = ''; shelfEls = [];
    show('game');
    $('#hud-level').textContent = n > Lv.MAIN_LEVELS ? n + ' ∞' : n;
    $('#scr-game').classList.toggle('puzzle', G.puzzle);
    $('#hud-timer > span').innerHTML = ICONS[G.puzzle ? 'paw' : 'timer'];
    buildPools();
    layoutBoard();
    renderBoard(null, true);
    updateBoosters();
    updateTimer(true);
    setTimeout(function () { runTutorials(); }, 350);
    pregen(n + 1);
  }

  function remainingCounts() {
    var c = {};
    G.shelves.forEach(function (sh) { sh.layers.forEach(function (row) { row.forEach(function (x) { if (x) c[x.t] = (c[x.t] || 0) + 1; }); }); });
    return c;
  }
  function pickInitialOrders(lv) {
    var c = {};
    Lv.cellsOf(lv).forEach(function (x) { c[x.t] = (c[x.t] || 0) + 1; });
    // privilégie les types visibles à l'avant
    var front = {};
    lv.shelves.forEach(function (sh) { sh.layers[0].forEach(function (x) { if (x) front[x.t] = (front[x.t] || 0) + 1; }); });
    var types = Object.keys(c).map(Number).sort(function (a, b) { return (front[b] || 0) - (front[a] || 0) + rand(-1.5, 1.5); });
    return [types[0], types[1], types[2]].map(function (t) { return t === undefined ? null : t; });
  }
  function chooseOrder(pi) {
    var c = remainingCounts();
    var others = G.pools.filter(function (_, i) { return i !== pi; });
    var cand = Object.keys(c).map(Number).filter(function (t) { return others.indexOf(t) < 0; });
    if (!cand.length) return null;
    return cand[Math.floor(Math.random() * cand.length)];
  }
  function isOpen(s) {
    var sh = G.shelves[s];
    return !(sh.crate > G.matches) && !(sh.gate != null && !((G.cleared >> sh.gate) & 1));
  }
  function totalCells() { var n = 0; G.shelves.forEach(function (sh) { sh.layers.forEach(function (r) { r.forEach(function (x) { if (x) n++; }); }); }); return n; }
  function findCell(id) {
    for (var s = 0; s < G.shelves.length; s++) {
      var f = G.shelves[s].layers[0];
      for (var k = 0; k < 3; k++) if (f[k] && f[k].id === id) return { s: s, k: k, cell: f[k] };
    }
    return null;
  }
  function canMove(pos) { return pos && isOpen(pos.s) && !pos.cell.sleep && !pos.cell.anchor && !G.shelves[pos.s].oneway; }
  function freeSlot(s, pref) {
    var f = G.shelves[s].layers[0];
    if (pref >= 0 && !f[pref]) return pref;
    for (var k = 0; k < 3; k++) if (!f[k]) return k;
    return -1;
  }
  function slideIfEmpty(s) {
    var sh = G.shelves[s];
    if (sh.layers.length > 1 && !sh.layers[0].some(Boolean)) { sh.layers.shift(); return true; }
    return false;
  }
  function hasLegalMove() {
    var srcs = [], dsts = [];
    G.shelves.forEach(function (sh, s) {
      if (!isOpen(s)) return;
      sh.layers[0].forEach(function (c) { if (c && !c.sleep && !c.anchor && !sh.oneway) srcs.push(s); else if (!c) dsts.push(s); });
    });
    for (var i = 0; i < srcs.length; i++) for (var j = 0; j < dsts.length; j++) if (srcs[i] !== dsts[j]) return true;
    return false;
  }

  /* ================= Bassins ================= */
  function buildPools() {
    var box = $('#pools'); box.innerHTML = ''; poolEls = [];
    for (var i = 0; i < 3; i++) {
      var p = el('div', 'pool');
      p.innerHTML = '<div class="p-rim"></div><div class="p-water"></div><div class="p-capy"></div><div class="p-front"></div><div class="steam"><i></i><i></i><i></i></div><div class="p-tag"></div>';
      box.appendChild(p); poolEls.push(p);
      renderPool(i, G.pools[i], false);
    }
  }
  function renderPool(i, t, pop) {
    var p = poolEls[i]; if (!p) return;
    var cap = $('.p-capy', p), tag = $('.p-tag', p);
    p.dataset.t = t == null ? '' : t;
    if (t == null) {
      cap.innerHTML = '<div class="p-empty">♨</div>'; tag.textContent = 'Libre';
      tag.style.background = 'rgba(255,255,255,.9)';
    } else {
      cap.innerHTML = Art.capySVG(t); tag.textContent = TYPES[t].name;
      tag.style.background = TYPES[t].color;
    }
    if (pop) { cap.classList.remove('pop'); void cap.offsetWidth; cap.classList.add('pop'); }
  }

  /* ================= Plateau ================= */
  function layoutBoard() {
    var n = G.shelves.length, rows = Math.ceil(n / 2);
    var W = board.clientWidth, H = board.clientHeight;
    var gapY = rows > 4 ? 4 : 8;
    var colW = (W - 10) / 2;
    var csW = (colW - 10) / 3.12;
    var csH = ((H - gapY * (rows - 1)) / rows - 16) / 1.3;
    var cs = Math.max(28, Math.min(74, csW, csH));
    var rowh = cs * 1.3 + 16;
    // répartit l'espace restant entre les rangées (plateau plus aéré)
    gapY = Math.max(gapY, Math.min(30, (H - rows * rowh) / (rows + 1)));
    board.style.setProperty('--cs', cs.toFixed(1) + 'px');
    board.style.setProperty('--rowh', rowh.toFixed(1) + 'px');
    board.style.rowGap = gapY.toFixed(1) + 'px';
  }
  function ensureShelves() {
    if (shelfEls.length === G.shelves.length) return;
    // retire les anciennes étagères (les capys sont replacés ensuite)
    elMap.forEach(function (e) { if (e.parentNode) e.parentNode.removeChild(e); });
    board.innerHTML = ''; shelfEls = [];
    G.shelves.forEach(function (sh, s) {
      var se = el('div', 'shelf' + (sh.extra ? ' extra' : '') + (sh.oneway ? ' oneway' : ''));
      se.dataset.s = s;
      if (s === G.shelves.length - 1 && G.shelves.length % 2 === 1) { se.style.gridColumn = '1 / -1'; se.style.width = 'calc(50% - 5px)'; se.style.justifySelf = 'center'; }
      se.innerHTML = '<div class="alcove"></div><div class="back-row"><div class="bslot"></div><div class="bslot"></div><div class="bslot"></div></div>' +
        '<div class="plank"></div><div class="front-row"><div class="slot" data-k="0"></div><div class="slot" data-k="1"></div><div class="slot" data-k="2"></div></div><div class="more-badge hidden"></div>' +
        (sh.oneway ? '<div class="ow-sign"><span data-icon="slide"></span>Toboggan</div>' : '');
      hydrateIcons(se);
      board.appendChild(se);
      shelfEls.push({ root: se, slots: $$('.slot', se), bslots: $$('.bslot', se), more: $('.more-badge', se), crate: null });
    });
  }
  function capySig(c) { return c.t + '|' + (c.anchor ? 1 : 0) + (c.sleep ? 1 : 0) + (c.myst ? 1 : 0); }
  function makeCapyEl(c) {
    var e = el('div', 'capy');
    e.dataset.id = c.id;
    e.style.setProperty('--d', (-rand(0, 5)).toFixed(2) + 's');
    paintCapy(e, c);
    return e;
  }
  function paintCapy(e, c) {
    var wasMyst = e.dataset.sig && e.dataset.sig.slice(-1) === '1';
    e.dataset.sig = capySig(c);
    e.dataset.t = c.myst ? '?' : c.t;
    e.classList.toggle('sleep', !!c.sleep);
    e.classList.toggle('anchor', !!c.anchor);
    e.innerHTML = '<div class="capy-in">' + Art.capySVG(c.t, { sleep: c.sleep, myst: c.myst, anchor: c.anchor }) + '</div>' + (c.sleep ? '<div class="zzz">Zzz</div>' : '');
    e.setAttribute('aria-label', c.myst ? 'Capy mystère' : 'Capy ' + TYPES[c.t].name + (c.sleep ? ' endormi' : '') + (c.anchor ? ' en bouée' : ''));
    if (wasMyst && !c.myst) { e.classList.remove('reveal'); void e.offsetWidth; e.classList.add('reveal'); }
  }
  function renderBoard(overrides, noAnim) {
    var first = new Map();
    if (!noAnim) elMap.forEach(function (e, id) { if (e.isConnected) first.set(id, (overrides && overrides[id]) || e.getBoundingClientRect()); });
    ensureShelves();
    var live = new Set();
    function place(c, slot, kind) {
      if (!c) return;
      var e = elMap.get(c.id);
      if (!e) { e = makeCapyEl(c); elMap.set(c.id, e); }
      else if (e.dataset.sig !== capySig(c)) paintCapy(e, c);
      e.classList.toggle('front', kind === 'front');
      e.classList.toggle('back', kind === 'back');
      if (e.parentNode !== slot) slot.appendChild(e);
      live.add(c.id);
    }
    G.shelves.forEach(function (sh, s) {
      var se = shelfEls[s], front = sh.layers[0], back = sh.layers[1];
      for (var k = 0; k < 3; k++) { place(front[k], se.slots[k], 'front'); place(back ? back[k] : null, se.bslots[k], 'back'); }
      var hidden = 0; sh.layers.slice(2).forEach(function (r) { r.forEach(function (x) { if (x) hidden++; }); });
      var rem = sh.crate - G.matches, locked = !isOpen(s);
      se.more.textContent = '+' + hidden; se.more.classList.toggle('hidden', !hidden || locked);
      if (locked) {
        if (!se.crate) {
          se.crate = sh.gate != null
            ? el('div', 'crate gate', '<span class="c-lbl"><span data-icon="lock"></span><span class="g-capy">' + Art.capySVG(sh.gate) + '</span></span><i class="gf f1"></i><i class="gf f2"></i><i class="gf f3"></i>')
            : el('div', 'crate', '<span class="c-lbl"><span data-icon="lock"></span><b></b></span>');
          hydrateIcons(se.crate); se.root.appendChild(se.crate);
        }
        var bb = $('b', se.crate); if (bb) bb.textContent = rem;
      } else if (se.crate) {
        var cr = se.crate; se.crate = null; cr.classList.add('open');
        if (!noAnim) { sfx('wake'); woodBits(se.root); }
        setTimeout(function () { cr.remove(); }, 600);
      }
    });
    elMap.forEach(function (e, id) { if (!live.has(id)) { e.remove(); elMap.delete(id); } });
    if (noAnim) return;
    live.forEach(function (id) {
      var e = elMap.get(id), f = first.get(id), l = e.getBoundingClientRect();
      if (f) {
        var dx = f.left - l.left, dy = f.top - l.top, sc = l.width ? f.width / l.width : 1;
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5 || Math.abs(sc - 1) > 0.01) {
          e.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')' }, { transform: 'none' }],
            { duration: 280, easing: 'cubic-bezier(.25,1.25,.45,1)' });
        }
      } else {
        e.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.3,1.6,.5,1)' });
      }
    });
  }

  /* ================= HUD ================= */
  function updateTimer(force) {
    if (!G) return;
    var pill = $('#hud-timer'), b = $('#hud-time');
    if (G.puzzle) {
      var mt = G.movesLeft + (G.movesLeft > 1 ? ' coups' : ' coup');
      if (mt !== G.lastTimeText || force) { b.textContent = mt; G.lastTimeText = mt; }
      pill.classList.add('moves'); pill.classList.remove('relax', 'frozen');
      pill.classList.toggle('low', G.movesLeft <= 3);
      return;
    }
    pill.classList.remove('moves');
    var relaxed = save.settings.relaxed;
    var frozen = !relaxed && performance.now() < G.freezeUntil;
    var txt = relaxed ? '∞' : fmtTime(G.timeLeft);
    if (txt !== G.lastTimeText || force) { b.textContent = txt; G.lastTimeText = txt; }
    pill.classList.toggle('relax', relaxed);
    pill.classList.toggle('frozen', frozen);
    pill.classList.toggle('low', !relaxed && !frozen && G.timeLeft <= 10 && G.started);
  }
  function updateBoosters() {
    $$('.booster').forEach(function (b) {
      var k = b.dataset.b, n = save.boosters[k] || 0, c = $('.b-count', b);
      if (n > 0) { c.textContent = n; c.classList.remove('buy'); }
      else { c.textContent = '+'; c.classList.add('buy'); }
      b.setAttribute('aria-label', BOOST_NAME[k] + ' (' + n + ')');
      b.classList.toggle('active', k === 'freeze' && G && !G.puzzle && performance.now() < G.freezeUntil);
    });
  }

  /* ================= Entrées ================= */
  var down = null, drag = null;
  function canInteract() { return G && screen === 'game' && !G.over && !modalOpen; }
  function select(pos) {
    deselect(true);
    G.selected = { s: pos.s, k: pos.k, id: pos.cell.id };
    if (pos.cell.myst) { pos.cell.myst = false; paintCapy(elMap.get(pos.cell.id), pos.cell); }
    var e = elMap.get(pos.cell.id); if (e) e.classList.add('sel');
    clearHint();
    highlightTargets(true);
    sfx('pick'); vib(8);
    startClock();
  }
  function deselect(silent) {
    if (!G) return;
    if (G.selected) { var e = elMap.get(G.selected.id); if (e) e.classList.remove('sel'); }
    G.selected = null;
    highlightTargets(false);
  }
  function highlightTargets(on) {
    shelfEls.forEach(function (se, s) { se.root.classList.toggle('drop-ok', !!(on && G.selected && s !== G.selected.s && isOpen(s) && freeSlot(s, -1) >= 0)); });
  }
  function startClock() { if (G && !G.started) { G.started = true; } }
  function shakeShelf(s) { var r = shelfEls[s] && shelfEls[s].root; if (!r) return; r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); }

  board.addEventListener('pointerdown', function (e) {
    if (!canInteract() || down) return;
    if (e.button !== undefined && e.button > 0) return;
    var shelfEl = e.target.closest('.shelf');
    if (!shelfEl) { deselect(); return; }
    var capyEl = e.target.closest('.capy.front');
    var slotEl = e.target.closest('.slot');
    down = { x: e.clientX, y: e.clientY, s: +shelfEl.dataset.s, k: slotEl ? +slotEl.dataset.k : -1, capyEl: capyEl, id: capyEl ? +capyEl.dataset.id : null, pid: e.pointerId };
    e.preventDefault();
  });
  window.addEventListener('pointermove', function (e) {
    if (!down || e.pointerId !== down.pid) return;
    var dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!drag && down.capyEl && Math.hypot(dx, dy) > 10) {
      var pos = findCell(down.id);
      if (pos && canMove(pos) && !G.busy) {
        if (!G.selected || G.selected.id !== pos.cell.id) select(pos);
        drag = { pos: pos, el: down.capyEl, inner: $('.capy-in', down.capyEl) };
        drag.el.classList.add('drag');
      } else down.capyEl = null;
    }
    if (drag) {
      drag.inner.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.12)';
      var t = shelfAt(e.clientX, e.clientY);
      shelfEls.forEach(function (se, s) { se.root.classList.toggle('drop-ok', t && t.s === s && s !== drag.pos.s && isOpen(s) && freeSlot(s, -1) >= 0); });
    }
  });
  function shelfAt(x, y) {
    var hit = document.elementFromPoint(x, y);
    var se = hit && hit.closest && hit.closest('.shelf');
    if (!se) {
      // tolérance : étagère la plus proche
      var best = null, bd = 40;
      shelfEls.forEach(function (o, s) {
        var r = o.root.getBoundingClientRect();
        var ddx = Math.max(r.left - x, 0, x - r.right), ddy = Math.max(r.top - y, 0, y - r.bottom);
        var dd = Math.hypot(ddx, ddy);
        if (dd < bd) { bd = dd; best = s; }
      });
      return best == null ? null : { s: best, k: -1 };
    }
    var slot = hit.closest('.slot');
    return { s: +se.dataset.s, k: slot ? +slot.dataset.k : -1 };
  }
  function endDrag(e, cancel) {
    var d = drag; drag = null;
    var innerRect = d.inner.getBoundingClientRect();
    var t = cancel ? null : shelfAt(e.clientX, e.clientY);
    d.el.classList.remove('drag');
    var cur = d.inner.style.transform;
    d.inner.style.transform = '';
    var pos = findCell(d.pos.cell.id);
    if (t && pos && t.s !== pos.s && isOpen(t.s) && G && !G.busy && !G.over) {
      var k = freeSlot(t.s, t.k);
      if (k >= 0) {
        var ov = {}; ov[pos.cell.id] = innerRect;
        doMove(pos.s, pos.k, t.s, k, ov);
        return;
      }
      shakeShelf(t.s); sfx('error');
    }
    // retour en place
    d.inner.animate([{ transform: cur }, { transform: 'translateY(-16%) scale(1.08)' }], { duration: 220, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    highlightTargets(true);
  }
  window.addEventListener('pointerup', function (e) {
    if (!down || e.pointerId !== down.pid) return;
    var d = down; down = null;
    if (drag) { endDrag(e); return; }
    if (!canInteract()) return;
    handleTap(d);
  });
  window.addEventListener('pointercancel', function (e) {
    if (!down || e.pointerId !== down.pid) return;
    down = null;
    if (drag) endDrag(e, true);
  });
  $('#scr-game').addEventListener('pointerdown', function (e) {
    if (!G || e.target.closest('#board') || e.target.closest('.booster')) return;
    if (G.selected) deselect();
  });

  function handleTap(d) {
    if (G.busy) return;
    var sel = G.selected;
    var pos = d.id != null ? findCell(d.id) : null;
    if (sel) {
      if (pos && pos.cell.id === sel.id) { deselect(); return; }
      if (d.s !== sel.s) {
        var k = isOpen(d.s) ? freeSlot(d.s, d.k) : -1;
        if (k >= 0) { doMove(sel.s, sel.k, d.s, k); return; }
        if (pos && canMove(pos)) { select(pos); return; }
        shakeShelf(d.s); sfx('error'); vib(15);
        if (!isOpen(d.s)) toast(lockMsg(d.s));
        else toast('Plus de place ici');
        return;
      }
      if (pos && canMove(pos)) { select(pos); return; }
      deselect(); return;
    }
    if (pos) {
      if (canMove(pos)) { select(pos); return; }
      var why = pos.cell.sleep ? 'Chut… il fait la sieste. Fais un trio à côté !'
        : pos.cell.anchor ? 'Il ne quitte pas sa bouée ! Amène-lui deux copains ' + TYPES[pos.cell.t].name + '.'
        : G.shelves[pos.s].oneway && isOpen(pos.s) ? 'Toboggan : on peut y glisser des capys, pas les reprendre !' : null;
      if (why) {
        var e = elMap.get(pos.cell.id);
        if (e) { e.classList.remove('nudge'); void e.offsetWidth; e.classList.add('nudge'); }
        sfx('error'); toast(why);
        return;
      }
    }
    if (!isOpen(d.s)) { shakeShelf(d.s); sfx('error'); toast(lockMsg(d.s)); }
  }
  function lockMsg(s) {
    var sh = G.shelves[s];
    if (sh.crate > G.matches) return 'Encore ' + (sh.crate - G.matches) + ' trio(s) pour ouvrir la caisse';
    return 'Fais un trio ' + TYPES[sh.gate].name + ' pour ouvrir le portillon';
  }

  /* ================= Déplacements & trios ================= */
  function snapshot() {
    return { shelves: clone(G.shelves), pools: G.pools.slice(), matches: G.matches, score: G.score, moves: G.moves, cleared: G.cleared, movesLeft: G.movesLeft };
  }
  function doMove(fs, fk, ts, tk, overrides) {
    invalidateCheck();
    G.undo.push(snapshot()); if (G.undo.length > 40) G.undo.shift();
    var c = G.shelves[fs].layers[0][fk];
    G.shelves[fs].layers[0][fk] = null;
    c.myst = false;
    G.shelves[ts].layers[0][tk] = c;
    G.moves++;
    if (G.puzzle) { G.movesLeft--; updateTimer(true); }
    startClock();
    deselect(true);
    slideIfEmpty(fs);
    renderBoard(overrides);
    G.busy = true;
    setTimeout(function () { sfx('drop'); vib(6); }, 120);
    setTimeout(function () { if (!G) return; G.busy = false; resolve(); }, 230);
  }
  function findTrios() {
    var res = [];
    G.shelves.forEach(function (sh, s) {
      if (!isOpen(s)) return;
      var f = sh.layers[0];
      if (f[0] && f[1] && f[2] && f[0].t === f[1].t && f[1].t === f[2].t) res.push(s);
    });
    return res;
  }
  function resolve() {
    if (!G || G.over) return;
    var any = false, guard = 0, trios;
    while ((trios = findTrios()).length && guard++ < 10) {
      any = true;
      trios.forEach(doMatch);
      renderBoard();
    }
    if (any) highlightTargets(!!G.selected);
    afterSettle();
  }
  function doMatch(s) {
    var sh = G.shelves[s];
    var cells = sh.layers[0].slice(), t = cells[0].t;
    var els = cells.map(function (c) { return extract(c.id); });
    sh.layers[0] = [null, null, null];
    G.matches++;
    G.cleared |= 1 << t;
    var now = performance.now();
    G.combo = (now - G.lastMatch < 4000) ? G.combo + 1 : 1;
    G.lastMatch = now;
    // réveil + révélation sur l'étagère et ses voisines
    var woke = false;
    G.shelves.forEach(function (sh2, s2) {
      if (s2 !== s && !Lv.adjacent(s, s2)) return;
      sh2.layers[0].forEach(function (c) { if (!c) return; if (c.sleep) { c.sleep = false; woke = true; } if (c.myst) c.myst = false; });
    });
    if (woke) setTimeout(function () { sfx('wake'); }, 250);
    slideIfEmpty(s);
    if (G.selected && !findCell(G.selected.id)) G.selected = null;
    var pi = G.pools.indexOf(t), pts;
    var sr = relRect(shelfEls[s].root);
    if (pi >= 0) {
      pts = 100 * G.combo;
      if (G.puzzle) { G.movesLeft++; updateTimer(true); }
      else if (!save.settings.relaxed) G.timeLeft += 5;
      G.pools[pi] = chooseOrder(pi);
      flyToPool(els, pi, t);
    } else {
      pts = 40 * G.combo;
      poofAway(els, t);
    }
    G.score += pts;
    floater(sr.x + sr.w / 2, sr.y + sr.h * 0.3, '+' + pts, '');
    sfx('match', Math.min(G.combo - 1, 6));
    vib(G.combo > 1 ? [15, 40, 25] : 20);
    if (G.combo >= 2) showCombo(G.combo);
  }
  function extract(id) {
    var e = elMap.get(id);
    if (!e) return null;
    var r = relRect(e);
    e.getAnimations().forEach(function (a) { a.cancel(); });
    elMap.delete(id);
    e.classList.remove('sel', 'front', 'back', 'drag');
    e.classList.add('fly');
    e.style.cssText = 'inset:auto;left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;transform-origin:50% 50%;';
    fx.appendChild(e);
    e._r = r;
    return e;
  }
  function bezier(p0, p1, p2, t) { var u = 1 - t; return { x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y }; }
  function flyToPool(els, pi, t) {
    var pr = relRect($('.p-water', poolEls[pi]));
    var target = { x: pr.x + pr.w / 2, y: pr.y + pr.h * 0.4 };
    var color = TYPES[t].color;
    poolEls[pi].classList.add('target-hi');
    var landed = 0;
    els.forEach(function (e, i) {
      if (!e) { landed++; return; }
      var r = e._r, s0 = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
      var ctrl = { x: (s0.x + target.x) / 2 + rand(-50, 50), y: Math.min(s0.y, target.y) - rand(90, 140) };
      var delay = 260 + i * 90, dur = 640;
      e.animate([{ transform: 'none' }, { transform: 'translateY(-14%) scale(1.15,.9)' }, { transform: 'translateY(-20%) scale(.94,1.08)' }, { transform: 'none' }], { duration: 260, delay: i * 40 });
      var frames = [], N = 14, endScale = Math.min(1, 46 / r.w);
      for (var k = 0; k <= N; k++) {
        var tt = k / N, p = bezier(s0, ctrl, target, tt);
        frames.push({ transform: 'translate(' + (p.x - s0.x).toFixed(1) + 'px,' + (p.y - s0.y).toFixed(1) + 'px) scale(' + (1 + (endScale - 1) * tt).toFixed(3) + ') rotate(' + (Math.sin(tt * Math.PI) * (i - 1) * 25).toFixed(1) + 'deg)', opacity: k === N ? 0 : 1 });
      }
      var a = e.animate(frames, { duration: dur, delay: delay + 260 * 0, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
      for (var q = 1; q <= 6; q++) {
        (function (tt) {
          setTimeout(function () { var p = bezier(s0, ctrl, target, tt); spark(p.x, p.y, color); }, delay + dur * tt);
        })(q / 7);
      }
      a.onfinish = function () {
        e.remove(); landed++;
        if (landed === 3) landPool(pi, t);
      };
    });
  }
  function landPool(pi, t) {
    var p = poolEls[pi]; if (!p) return;
    p.classList.remove('splash', 'target-hi'); void p.offsetWidth; p.classList.add('splash');
    var r = relRect($('.p-water', p)), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    for (var i = 0; i < 8; i++) drop(cx, cy, i);
    for (i = 0; i < 4; i++) puff(cx + rand(-20, 20), cy - 10);
    sfx('splash'); vib(12);
    if (G && G.puzzle) floater(cx, r.y - 6, '+1 coup', 'time');
    else if (!save.settings.relaxed && G && !G.over) floater(cx, r.y - 6, '+5 s', 'time');
    setTimeout(function () { if (G) renderPool(pi, G.pools[pi], true); }, 380);
  }
  function poofAway(els, t) {
    els.forEach(function (e, i) {
      if (!e) return;
      var r = e._r, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      var a = e.animate([
        { transform: 'none' }, { transform: 'translateY(-14%) scale(1.15,.9)', offset: 0.25 },
        { transform: 'translateY(-40%) scale(1.1)', offset: 0.6 }, { transform: 'translateY(-50%) scale(0)', opacity: 0 }
      ], { duration: 620, delay: i * 70, easing: 'ease-out', fill: 'forwards' });
      a.onfinish = function () {
        e.remove();
        for (var k = 0; k < 3; k++) heart(cx + rand(-14, 14), cy - r.h * 0.4);
        puff(cx, cy - r.h * 0.3);
        if (i === 2) sfx('poof');
      };
    });
  }
  function afterSettle() {
    if (!G || G.over) return;
    if (totalCells() === 0) {
      G.over = true;
      setTimeout(win, 1250);
      return;
    }
    if (G.puzzle && G.movesLeft <= 0) {
      G.over = true;
      setTimeout(function () { loseModal('moves'); }, 700);
      return;
    }
    if (!hasLegalMove()) {
      G.over = true;
      setTimeout(function () { loseModal('stuck'); }, 700);
      return;
    }
    // Impasse ? règles instantanées, puis preuve complète en arrière-plan en fin de partie
    var why = Lv.deadReason(solverState());
    if (why) { declareDead(why); return; }
    requestDeadCheck();
  }

  /* ================= Particules ================= */
  function fxCount() { return fx.childElementCount; }
  var SPARK_SVG = function (c) { return '<svg viewBox="0 0 20 20"><path d="M10 0 Q11.5 8.5 20 10 Q11.5 11.5 10 20 Q8.5 11.5 0 10 Q8.5 8.5 10 0Z" fill="' + c + '" stroke="#fff" stroke-width="1.2"/></svg>'; };
  function spark(x, y, c) {
    if (fxCount() > 140) return;
    var s = el('div', 'spark', SPARK_SVG(c)); s.style.left = x + 'px'; s.style.top = y + 'px'; fx.appendChild(s);
    var a = s.animate([{ transform: 'scale(0) rotate(0)', opacity: 1 }, { transform: 'translate(' + rand(-10, 10) + 'px,' + rand(-6, 14) + 'px) scale(1.2) rotate(90deg)', opacity: 1, offset: 0.3 }, { transform: 'translate(' + rand(-16, 16) + 'px,' + rand(8, 22) + 'px) scale(0) rotate(180deg)', opacity: 0 }], { duration: 600, easing: 'ease-out' });
    a.onfinish = function () { s.remove(); };
  }
  function heart(x, y) {
    if (fxCount() > 140) return;
    var h = el('div', 'heart', '♥'); h.style.left = x + 'px'; h.style.top = y + 'px'; h.style.color = ['#FF7FA8', '#FFB3D1', '#FF9AA6'][Math.floor(rand(0, 3))]; fx.appendChild(h);
    var a = h.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'translate(' + rand(-12, 12) + 'px,-18px) scale(1.2)', opacity: 1, offset: 0.3 }, { transform: 'translate(' + rand(-24, 24) + 'px,-56px) scale(.8)', opacity: 0 }], { duration: 900, easing: 'ease-out' });
    a.onfinish = function () { h.remove(); };
  }
  function puff(x, y) {
    if (fxCount() > 140) return;
    var p = el('div', 'puff'); p.style.left = x + 'px'; p.style.top = y + 'px'; fx.appendChild(p);
    var a = p.animate([{ transform: 'scale(.4)', opacity: 0.9 }, { transform: 'translate(' + rand(-14, 14) + 'px,' + rand(-40, -20) + 'px) scale(1.8)', opacity: 0 }], { duration: 800, easing: 'ease-out' });
    a.onfinish = function () { p.remove(); };
  }
  function drop(x, y, i) {
    if (fxCount() > 140) return;
    var d = el('div', 'drop'); d.style.left = x + 'px'; d.style.top = y + 'px'; fx.appendChild(d);
    var ang = -Math.PI / 2 + (i / 7 - 0.5) * 2.2, v = rand(26, 46);
    var a = d.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(' + (Math.cos(ang) * v) + 'px,' + (Math.sin(ang) * v) + 'px)', opacity: 1, offset: 0.5 }, { transform: 'translate(' + (Math.cos(ang) * v * 1.4) + 'px,' + (Math.sin(ang) * v + 30) + 'px)', opacity: 0 }], { duration: 650, easing: 'ease-out' });
    a.onfinish = function () { d.remove(); };
  }
  function woodBits(shelfRoot) {
    var r = relRect(shelfRoot);
    for (var i = 0; i < 6; i++) {
      var b = el('div', 'drop'); b.style.background = '#C68B52'; b.style.borderRadius = '2px';
      b.style.left = (r.x + r.w / 2) + 'px'; b.style.top = (r.y + r.h / 2) + 'px'; fx.appendChild(b);
      var a = b.animate([{ transform: 'none' }, { transform: 'translate(' + rand(-70, 70) + 'px,' + rand(-50, 20) + 'px) rotate(' + rand(-300, 300) + 'deg)', opacity: 0 }], { duration: 700, easing: 'ease-out' });
      a.onfinish = (function (bb) { return function () { bb.remove(); }; })(b);
    }
    puff(r.x + r.w / 2, r.y + r.h / 2);
  }
  function floater(x, y, txt, cls) {
    var f = el('div', 'floater ' + (cls || ''), txt); f.style.left = x + 'px'; f.style.top = y + 'px'; fx.appendChild(f);
    var a = f.animate([{ transform: 'translate(-50%,-50%) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-80%) scale(1.15)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%,-190%) scale(1)', opacity: 0 }], { duration: 1100, easing: 'ease-out' });
    a.onfinish = function () { f.remove(); };
  }
  function showCombo(n) {
    var c = $('#combo'); c.textContent = 'Combo x' + n + ' !';
    c.classList.remove('show'); void c.offsetWidth; c.classList.add('show');
    sfx('combo', n);
  }
  function confetti() {
    var colors = ['#FF9EB8', '#FFE38A', '#9FD8F7', '#8FDDB0', '#CDB8FF', '#FFC46B'];
    var W = app.clientWidth, H = app.clientHeight;
    for (var i = 0; i < 46; i++) {
      var c = el('div', 'confetti');
      c.style.left = rand(0, W) + 'px'; c.style.background = colors[i % colors.length];
      if (i % 3 === 0) c.style.borderRadius = '50%';
      fx.appendChild(c);
      var a = c.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: 'translate(' + rand(-60, 60) + 'px,' + (H * 0.5) + 'px) rotate(' + rand(200, 500) + 'deg)', offset: 0.5 }, { transform: 'translate(' + rand(-90, 90) + 'px,' + (H + 30) + 'px) rotate(' + rand(500, 900) + 'deg)' }], { duration: rand(2200, 3600), delay: rand(0, 700), easing: 'cubic-bezier(.3,.2,.6,1)' });
      a.onfinish = (function (cc) { return function () { cc.remove(); }; })(c);
    }
  }

  /* ================= Boosters ================= */
  $('#boosters').addEventListener('click', function (e) {
    var b = e.target.closest('.booster'); if (!b || !G) return;
    if (modalOpen) return;
    useBooster(b.dataset.b);
  });
  function useBooster(k, fromModal) {
    if (!G || G.busy) return false;
    if (G.over && !fromModal) return false;
    if ((save.boosters[k] || 0) <= 0) { shopModal(k, fromModal); return false; }
    var ok = applyBooster(k);
    if (ok) {
      G.boosted = true;
      save.boosters[k]--; persist(); updateBoosters(); sfx('booster'); vib(20);
      if (k === 'undo' || k === 'shelf') { invalidateCheck(); setTimeout(afterSettle, 350); }
    }
    return ok;
  }
  function applyBooster(k) {
    if (k === 'undo') {
      if (!G.undo.length) { toast('Rien à annuler pour l\'instant'); return false; }
      var snap = G.undo.pop();
      deselect(true);
      G.shelves = snap.shelves; G.pools = snap.pools; G.matches = snap.matches; G.score = snap.score; G.moves = snap.moves;
      G.cleared = snap.cleared || 0; G.movesLeft = snap.movesLeft; updateTimer(true);
      G.over = false;
      for (var i = 0; i < 3; i++) renderPool(i, G.pools[i], false);
      renderBoard();
      toast('Petite sieste… retour en arrière !');
      return true;
    }
    if (k === 'shuffle') {
      var spots = [];
      G.shelves.forEach(function (sh, s) { if (!isOpen(s) || sh.oneway) return; sh.layers[0].forEach(function (c, kk) { if (c && !c.sleep && !c.anchor) spots.push({ s: s, k: kk, c: c }); }); });
      if (spots.length < 2) { toast('Pas assez de capys à mélanger'); return false; }
      G.undo.push(snapshot());
      var cells = spots.map(function (p) { return p.c; }), best = null, bestScore = -1;
      for (var tr = 0; tr < 16; tr++) {
        var perm = cells.slice();
        for (var q = perm.length - 1; q > 0; q--) { var j = Math.floor(Math.random() * (q + 1)); var tmp = perm[q]; perm[q] = perm[j]; perm[j] = tmp; }
        // score : nombre de paires sur une même étagère
        var by = {}; spots.forEach(function (p, idx) { var key = p.s + ':' + perm[idx].t; by[key] = (by[key] || 0) + 1; });
        var sc = 0; Object.keys(by).forEach(function (kk) { if (by[kk] >= 2) sc += by[kk] - 1; });
        sc += Math.random() * 0.5;
        if (sc > bestScore) { bestScore = sc; best = perm; }
      }
      spots.forEach(function (p, idx) { G.shelves[p.s].layers[0][p.k] = best[idx]; });
      deselect(true);
      renderBoard();
      shelfEls.forEach(function (se) { var r = relRect(se.root); drop(r.x + r.w / 2, r.y + r.h / 2, Math.floor(rand(0, 8))); });
      G.over = false;
      G.busy = true;
      setTimeout(function () { if (!G) return; G.busy = false; resolve(); }, 320);
      return true;
    }
    if (k === 'shelf') {
      if (G.extra) { toast('Une seule serviette par niveau !'); return false; }
      G.extra = true;
      var ns = { layers: [[null, null, null]], crate: 0, extra: true };
      G.shelves.push(ns);
      G.undo.forEach(function (sn) { sn.shelves.push(clone(ns)); });
      deselect(true);
      layoutBoard();
      renderBoard();
      G.over = false;
      toast('Une étagère bonus apparaît !');
      return true;
    }
    if (k === 'freeze' && G.puzzle) {
      G.movesLeft += 3; updateTimer(true);
      floater(app.clientWidth * 0.62, 70, '+3 coups', 'time');
      toast('Une tasse de thé… +3 coups pour réfléchir');
      return true;
    }
    if (k === 'freeze') {
      if (save.settings.relaxed) { toast('Pas de minuteur en mode détente'); return false; }
      G.freezeUntil = Math.max(performance.now(), G.freezeUntil) + 15000;
      updateTimer(true); updateBoosters();
      setTimeout(updateBoosters, 15100);
      toast('Une tasse de thé… le temps s\'arrête 15 s');
      return true;
    }
    return false;
  }
  function shopModal(k, fromModal) {
    var cost = BOOST_COST[k], can = save.leaves >= cost;
    var resume = function () { closeModal(); if (fromModal) fromModal(); };
    openModal('<div class="m-capy" style="width:90px;height:90px" data-icon="' + k + '"></div><h2>' + BOOST_NAME[k] + '</h2><p>' + BOOST_DESC[k] + '<br>Tu n\'en as plus.</p>' +
      '<div class="actions"><button class="btn btn-mint" data-act="buy"' + (can ? '' : ' disabled') + '><span class="shop-price">Acheter — ' + cost + ' <span class="mini-ico" data-icon="leaf"></span></span></button>' +
      (can ? '' : '<p style="margin:0">Il te manque ' + (cost - save.leaves) + ' feuilles.</p>') +
      '<button class="btn btn-ghost" data-act="no">Plus tard</button></div>', {
      buy: function () {
        if (save.leaves < cost) return;
        save.leaves -= cost; save.boosters[k] = (save.boosters[k] || 0) + 1; persist(); updateLeaves(); updateBoosters(); sfx('coin');
        closeModal();
        if (fromModal) fromModal(k); else useBooster(k);
      },
      no: resume
    });
  }

  /* ================= Pause / victoire / défaite ================= */
  $('#btn-pause').addEventListener('click', function () { if (!G || G.over) return; sfx('click'); pauseModal(); });
  function pauseModal() {
    deselect(true);
    openModal('<div class="m-capy">' + Art.capySVG(2, { sleep: true }) + '</div><h2>Pause</h2><p>Les capys se prélassent en t\'attendant.</p><p class="goal">3 étoiles : ' + starGoal() + '.</p><div class="actions">' +
      '<button class="btn btn-mint" data-act="resume"><span class="mini-ico" data-icon="play"></span>Reprendre</button>' +
      '<div class="row"><button class="btn btn-sky" data-act="retry"><span class="mini-ico" data-icon="retry"></span>Rejouer</button><button class="btn btn-lilac" data-act="map"><span class="mini-ico" data-icon="map"></span>Carte</button></div>' +
      '<button class="btn btn-ghost" data-act="settings"><span class="mini-ico" data-icon="gear"></span>Paramètres</button></div>', {
      resume: closeModal,
      retry: function () { startLevel(G.n); },
      map: function () { closeModal(); G = null; openMap(); },
      settings: function () { openSettings(pauseModal); }
    });
  }
  /* Étoiles (plus exigeant) : 3 étoiles = objectif atteint ET aucun coup de pouce.
     Un coup de pouce (bonus, temps ou coups achetés) plafonne à 2 étoiles. */
  var STAR_TIME = 0.55;
  function parMoves() { return Math.max(2, G.lv.solutionLength || Math.ceil(G.lv.items * 0.7)); }
  function computeStars() {
    var s;
    if (G.puzzle) {
      var sl = G.lv.solutionLength, slack = G.lv.moveLimit - sl;
      s = G.moves <= sl ? 3 : G.moves <= sl + Math.ceil(slack / 2) ? 2 : 1;
    } else if (save.settings.relaxed) {
      var par = parMoves();
      s = G.moves <= par ? 3 : G.moves <= Math.ceil(par * 1.35) ? 2 : 1;
    } else {
      var ratio = G.timeLeft / G.timeTotal;
      s = ratio >= STAR_TIME ? 3 : ratio >= 0.3 ? 2 : 1;
    }
    return G.boosted ? Math.min(2, s) : s;
  }
  function starGoal() {
    if (G.puzzle) return 'finir en ' + G.lv.solutionLength + ' coups maximum, sans coup de pouce';
    if (save.settings.relaxed) return 'finir en ' + parMoves() + ' coups maximum, sans coup de pouce';
    return 'finir avec au moins ' + fmtTime(G.timeTotal * STAR_TIME) + ' restantes, sans coup de pouce';
  }
  function win() {
    if (!G) return;
    var n = G.n, stars = computeStars();
    var firstClear = !save.stars[n];
    var reward = 8 + stars * 4 + Math.floor(n / 4) + (firstClear ? 10 : 0);
    save.stars[n] = Math.max(save.stars[n] || 0, stars);
    save.best[n] = Math.max(save.best[n] || 0, G.score);
    save.unlocked = Math.max(save.unlocked, n + 1);
    save.leaves += reward;
    persist(); updateLeaves();
    sfx('win'); vib([30, 60, 30]);
    confetti();
    var html = '<div class="m-capy dance">' + Art.capySVG(G.lv.types[0]) + '</div><h2>Bravo !</h2>' +
      '<div class="stars"><span data-icon="star"></span><span data-icon="star"></span><span data-icon="star"></span></div>' +
      '<div class="reward">+<b id="rw">0</b><span data-icon="leaf"></span></div>' +
      '<p class="score-line">Score : ' + G.score + ' · ' + G.moves + ' coups' + (firstClear ? '<br>Bonus première victoire !' : '') + '</p>' +
      (stars < 3 ? '<p class="goal">3 étoiles : ' + starGoal() + '.</p>' : '') +
      '<div class="actions"><button class="btn btn-mint" data-act="next">Niveau suivant</button><div class="row"><button class="btn btn-sky" data-act="retry">Rejouer</button><button class="btn btn-lilac" data-act="map">Carte</button></div></div>';
    openModal(html, {
      next: function () { startLevel(n + 1); },
      retry: function () { startLevel(n); },
      map: function () { closeModal(); G = null; openMap(); }
    });
    var spans = $$('.stars span', modalCard);
    for (var i = 0; i < stars; i++) {
      (function (i) { setTimeout(function () { if (spans[i]) { spans[i].classList.add('on'); sfx('star', i); vib(15); } }, 450 + i * 380); })(i);
    }
    var rw = $('#rw', modalCard), cur = 0;
    var iv = setInterval(function () { cur = Math.min(reward, cur + Math.ceil(reward / 18)); if (rw) rw.textContent = cur; if (cur >= reward) clearInterval(iv); }, 45);
  }
  function loseModal(kind) {
    if (!G) return;
    G.over = true;
    deselect(true);
    sfx('lose'); vib([40, 80, 40]);
    var title, text, acts = '';
    var b = save.boosters;
    if (kind === 'time') {
      title = 'Le temps est écoulé…'; text = 'L\'eau a refroidi ! Encore un petit effort ?';
      acts += b.freeze > 0 ? '<button class="btn btn-sky" data-act="tea">Thé chaud +15 s ×' + b.freeze + '</button>' : '';
      acts += '<button class="btn btn-lemon" data-act="more"' + (save.leaves >= 40 ? '' : ' disabled') + '><span class="shop-price">+20 s — 40 <span class="mini-ico" data-icon="leaf"></span></span></button>';
    } else if (kind === 'moves') {
      title = 'Plus de coups !'; text = 'Les capys attendent encore leur bain… Réfléchis bien à l\'ordre de tes trios !';
      acts += b.freeze > 0 ? '<button class="btn btn-sky" data-act="tea3">Thé chaud +3 coups ×' + b.freeze + '</button>' : '';
      acts += '<button class="btn btn-lemon" data-act="more5"' + (save.leaves >= 40 ? '' : ' disabled') + '><span class="shop-price">+5 coups — 40 <span class="mini-ico" data-icon="leaf"></span></span></button>';
    } else if (kind === 'dead') {
      title = 'Plus de solution…';
      text = (G.deadWhy || 'Quoi que tu fasses, ces capys ne pourront plus tous rejoindre le bain.') + ' Un retour en arrière ?';
      acts += '<button class="btn btn-lemon" data-act="undo">' + (b.undo > 0 ? 'Sieste (annuler) ×' + b.undo : 'Sieste — ' + BOOST_COST.undo + ' 🍃') + '</button>';
      if (!G.extra) acts += '<button class="btn btn-sky" data-act="shelf">' + (b.shelf > 0 ? 'Serviette +1 étagère ×' + b.shelf : 'Serviette — ' + BOOST_COST.shelf + ' 🍃') + '</button>';
    } else {
      title = 'Plus de place !'; text = 'Les étagères sont pleines. Un coup de pouce ?';
      acts += '<button class="btn btn-sky" data-act="shelf">' + (b.shelf > 0 && !G.extra ? 'Serviette +1 étagère ×' + b.shelf : G.extra ? 'Serviette déjà utilisée' : 'Serviette — ' + BOOST_COST.shelf + ' 🍃') + '</button>';
      acts += '<button class="btn btn-lemon" data-act="undo">' + (b.undo > 0 ? 'Sieste (annuler) ×' + b.undo : 'Sieste — ' + BOOST_COST.undo + ' 🍃') + '</button>';
    }
    openModal('<div class="m-capy sad">' + Art.capySVG(G.lv.types[0], { sleep: true }) + '</div><h2>' + title + '</h2><p>' + text + '</p><div class="actions">' + acts +
      '<div class="row"><button class="btn" data-act="retry">Recommencer</button><button class="btn btn-lilac" data-act="map">Carte</button></div></div>', {
      tea: function () {
        if (save.boosters.freeze <= 0) return;
        G.boosted = true; save.boosters.freeze--; persist(); G.timeLeft = 15; G.over = false; closeModal(); updateBoosters(); updateTimer(true); sfx('booster');
      },
      tea3: function () {
        if (save.boosters.freeze <= 0) return;
        G.boosted = true; save.boosters.freeze--; persist(); G.movesLeft += 3; G.over = false; closeModal(); updateBoosters(); updateTimer(true); sfx('booster');
      },
      more5: function () {
        if (save.leaves < 40) return;
        G.boosted = true; save.leaves -= 40; persist(); updateLeaves(); G.movesLeft += 5; G.over = false; closeModal(); updateTimer(true); sfx('coin');
      },
      more: function () {
        if (save.leaves < 40) return;
        G.boosted = true; save.leaves -= 40; persist(); updateLeaves(); G.timeLeft = 20; G.over = false; closeModal(); updateTimer(true); sfx('coin');
      },
      shelf: function () {
        if (G.extra) { toast('Serviette déjà utilisée sur ce niveau'); return; }
        tryBoosterFromModal('shelf', kind);
      },
      undo: function () { tryBoosterFromModal('undo', kind); },
      retry: function () { startLevel(G.n); },
      map: function () { closeModal(); G = null; openMap(); }
    });
  }
  function tryBoosterFromModal(k, kind) {
    closeModal();
    var back = function (bought) { if (bought) { useNow(); } else loseModal(kind); };
    function useNow() {
      if (save.boosters[k] > 0) {
        G.busy = false;
        var ok = applyBooster(k);
        if (ok) { G.boosted = true; save.boosters[k]--; persist(); updateBoosters(); sfx('booster'); G.over = false; invalidateCheck(); setTimeout(afterSettle, 400); }
        else loseModal(kind);
      } else shopModal(k, back);
    }
    useNow();
  }
  function timeUp() {
    if (!G || G.over) return;
    G.over = true;
    loseModal('time');
  }

  /* ================= Tutoriels ================= */
  var TUTS = {
    basic: function () {
      return {
        title: 'Bienvenue à l\'onsen !',
        fig: '<div class="tc">' + Art.capySVG(0) + '</div><div class="tc">' + Art.capySVG(0) + '</div><div class="tc">' + Art.capySVG(0) + '</div>',
        text: 'Touche un capybara, puis une étagère libre pour l\'y déplacer (tu peux aussi le glisser).<br><b>3 capys identiques</b> sur une étagère = un trio, hop, au bain !'
      };
    },
    pools: function () {
      return {
        title: 'Les bassins',
        fig: '<div class="tc">' + Art.capySVG(3) + '</div><div class="arrow">♨</div><div class="tc">' + Art.capySVG(5) + '</div>',
        text: 'Les 3 bassins en haut montrent les capys attendus. Un trio qui correspond file dans le bain : <b>plus de points et +5 s</b> !<br>Enchaîne vite les trios pour faire des combos.'
      };
    },
    boost: function () {
      return {
        title: 'Coups de pouce',
        fig: '<div class="tc small" data-icon="undo"></div><div class="tc small" data-icon="shuffle"></div><div class="tc small" data-icon="shelf"></div><div class="tc small" data-icon="freeze"></div>',
        text: '<b>Sieste</b> annule un coup, <b>Éclaboussure</b> mélange, <b>Serviette</b> ajoute une étagère, <b>Thé chaud</b> arrête le temps 15 s. Achète-en avec tes feuilles 🍃.'
      };
    },
    layers: function () {
      return {
        title: 'Ça se bouscule !',
        fig: '<div class="tc small" style="opacity:.55;filter:saturate(.5)">' + Art.capySVG(4) + '</div><div class="arrow">→</div><div class="tc">' + Art.capySVG(4) + '</div>',
        text: 'Des capys attendent <b>derrière</b> certaines étagères. Vide complètement la rangée de devant pour les faire avancer.'
      };
    },
    crate: function () {
      return {
        title: 'Caisse en bois',
        fig: '<div class="crate-mini"><div class="crate"><span class="c-lbl"><span data-icon="lock"></span><b>2</b></span></div></div>',
        text: 'Cette étagère est bloquée par une caisse. Elle s\'ouvre après le nombre de <b>trios</b> indiqué, n\'importe où.'
      };
    },
    sleep: function () {
      return {
        title: 'Chut… sieste !',
        fig: '<div class="tc">' + Art.capySVG(6, { sleep: true }) + '</div>',
        text: 'Un capy endormi ne bouge pas. Fais un trio <b>sur son étagère ou une étagère voisine</b> pour le réveiller.'
      };
    },
    myst: function () {
      return {
        title: 'Bulle mystère',
        fig: '<div class="tc">' + Art.capySVG(0, { myst: true }) + '</div><div class="arrow">→</div><div class="tc">' + Art.capySVG(7) + '</div>',
        text: 'Qui se cache dans la bulle ? Déplace-le, ou fais un trio à côté, pour le <b>révéler</b>.'
      };
    }
  };
  TUTS.anchor = function () {
    return {
      title: 'Capy en bouée',
      fig: '<div class="tc">' + Art.capySVG(8, { anchor: true }) + '</div>',
      text: 'Bien installé dans sa bouée, ce capy <b>ne bouge plus</b>. C\'est à toi d\'amener deux copains identiques <b>sur son étagère</b>… et de libérer la place autour de lui !'
    };
  };
  TUTS.puzzle = function () {
    return {
      title: 'Niveau énigme',
      fig: '<div class="tc small paw-fig" data-icon="paw"></div>',
      text: 'Pas de minuteur ici, mais un <b>nombre de coups limité</b>. Chaque trio envoyé dans un bassin rapporte <b>+1 coup</b>. Prends le temps de réfléchir avant de bouger !'
    };
  };
  TUTS.gate = function () {
    return {
      title: 'Portillon fleuri',
      fig: '<div class="crate-mini"><div class="crate gate"><span class="c-lbl"><span data-icon="lock"></span><span class="g-capy">' + Art.capySVG(4) + '</span></span></div></div>',
      text: 'Ce portillon ne s\'ouvre qu\'après un <b>trio du capy dessiné dessus</b>. Choisis bien l\'ordre de tes trios !'
    };
  };
  TUTS.oneway = function () {
    return {
      title: 'Toboggan',
      fig: '<div class="tc small ow-fig" data-icon="slide"></div>',
      text: 'On peut faire glisser des capys <b>dans</b> le toboggan, mais <b>jamais les en sortir</b>. N\'y dépose que ce qui formera un trio !'
    };
  };
  function runTutorials() {
    if (!G) return;
    var f = G.lv.features || {}, q = [];
    if (G.n === 1) q.push('basic', 'pools');
    if (G.n === 2) q.push('boost');
    if (f.layers) q.push('layers');
    if (f.crate) q.push('crate');
    if (f.sleep) q.push('sleep');
    if (f.myst) q.push('myst');
    if (f.anchor) q.push('anchor');
    if (f.puzzle) q.push('puzzle');
    if (f.gate) q.push('gate');
    if (f.oneway) q.push('oneway');
    q = q.filter(function (k) { return !save.tut[k]; });
    (function next() {
      var k = q.shift();
      if (!k || !G) {
        closeModal(); showHint();
        if (G && G.puzzle) toast('Énigme : ' + G.movesLeft + ' coups pour tout ranger');
        else if (G && G.n >= 3) toast('3 étoiles : ' + starGoal());
        return;
      }
      var t = TUTS[k]();
      openModal('<h2>' + t.title + '</h2><div class="tut-figure">' + t.fig + '</div><p>' + t.text + '</p><div class="actions"><button class="btn btn-mint" data-act="ok">Compris !</button></div>', {
        ok: function () { save.tut[k] = 1; persist(); next(); }
      });
    })();
  }

  function showHint() {
    if (!G || G.n !== 1 || G.moves > 0) return;
    var c = G.shelves[1] && G.shelves[1].layers[0][2];
    var e = c && elMap.get(c.id);
    if (e) e.classList.add('hint');
  }
  function clearHint() { $$('.capy.hint').forEach(function (e) { e.classList.toggle('hint', false); }); }

  /* ================= Boucle ================= */
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Minuteur : 5 mises à jour par seconde suffisent (une boucle à 60 images/s
     occupait le processeur pour rien). */
  var lastTs = performance.now();
  function tickClock() {
    var ts = performance.now();
    var dt = Math.min(0.5, (ts - lastTs) / 1000); lastTs = ts;
    if (!G || screen !== 'game' || G.over || modalOpen || document.hidden) return;
    if (G.puzzle) return;
    if (!save.settings.relaxed && G.started) {
      if (ts >= G.freezeUntil) G.timeLeft -= dt;
      if (G.timeLeft <= 0) { G.timeLeft = 0; updateTimer(true); timeUp(); return; }
    }
    updateTimer();
  }
  setInterval(tickClock, 200);

  /* Clignement des yeux : un seul capy à la fois, de temps en temps.
     (Une animation CSS permanente sur les yeux forçait à repeindre tous les capys à chaque image.) */
  setInterval(function () {
    if (!G || screen !== 'game' || document.hidden || reduceMotion) return;
    var list = [];
    elMap.forEach(function (e) { if (e.classList.contains('front') && !e.classList.contains('sleep')) list.push(e); });
    if (!list.length) return;
    var e = list[Math.floor(Math.random() * list.length)];
    e.classList.add('blink');
    setTimeout(function () { e.classList.remove('blink'); }, 150);
  }, 900);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && G && screen === 'game' && !G.over && !modalOpen) pauseModal();
  });
  window.addEventListener('resize', function () { if (G && screen === 'game') { layoutBoard(); } if (screen === 'map') renderMap(); });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  updateLeaves();

  /* Accès pour les tests automatisés */
  window.__capy = {
    get G() { return G; },
    get save() { return save; },
    startLevel: startLevel,
    solveCurrent: function () { return G ? Lv.solve(solverState(), 200000) : null; },
    get worker() { return !!worker; },
    closeModal: closeModal,
    render: function () { if (G) { layoutBoard(); renderBoard(null, true); } }
  };
})();
