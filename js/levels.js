/* Capy Onsen — génération procédurale des niveaux + solveur.
 * Utilisable dans le navigateur (window.CapyLevels) et dans Node (module.exports).
 *
 * Modèle d'un niveau :
 *   shelves: [{ layers: [[cell|null x3], ...], crate: k }]
 *     layers[0] = rangée avant (jouable), layers[1..] = rangées arrière.
 *     crate = nombre total de trios nécessaires pour ouvrir la caisse (0 = pas de caisse).
 *     gate = type de capy dont un trio ouvre le portillon fleuri (absent = pas de portillon).
 *     oneway = true : toboggan, on peut y déposer des capys mais pas les reprendre.
 *   cell: { id, t, sleep, myst, anchor }  (anchor = capy en bouée, immobile)
 *   puzzle = true : niveau énigme, coups limités (moveLimit) au lieu du minuteur.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.CapyLevels = factory(); root.CapyLevelsFactory = factory; } // la fabrique sert aussi au Web Worker
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var NUM_TYPES = 10;
  var TYPE_NAMES = ['Yuzu', 'Couronne', 'Serviette', 'Lunettes', 'Fraise', 'Nœud', 'Feuille', 'Écharpe', 'Canard', 'Étoile'];
  var MAIN_LEVELS = 50;

  function rngFrom(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash2(a, b) {
    var h = Math.imul(a + 0x632BE5AB, 0x9E3779B1) ^ Math.imul(b + 0x1B873593, 0x85EBCA77);
    h ^= h >>> 16; h = Math.imul(h, 0x7FEB352D); h ^= h >>> 15; h = Math.imul(h, 0x846CA68B); h ^= h >>> 16;
    return h >>> 0;
  }
  function ri(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
  function shuffle(r, arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1)); var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  /* Voisinage : grille de 2 colonnes. Même rangée ou même colonne ±1. */
  function adjacent(i, j) {
    if (i === j) return false;
    var ri_ = i >> 1, rj = j >> 1, ci = i & 1, cj = j & 1;
    return ri_ === rj || (ci === cj && Math.abs(ri_ - rj) === 1);
  }

  /* Niveaux énigme : 25, 30, 35… puis ~1 sur 4 en mode infini (déterministe). */
  function isPuzzle(n) {
    if (n < 25) return false;
    if (n <= MAIN_LEVELS) return n % 5 === 0;
    return rngFrom(hash2(n, 777))() < 0.25;
  }

  function params(n, r) {
    var p = {};
    var endless = n > MAIN_LEVELS;
    p.types = n <= 2 ? 3 : n <= 4 ? 4 : n <= 7 ? 5 : n <= 11 ? 6 : n <= 16 ? 7 : n <= 23 ? 8 : n <= 32 ? 9 : 10;
    p.shelves = n <= 2 ? 4 : n <= 5 ? 5 : n <= 9 ? 6 : n <= 14 ? 7 : n <= 20 ? 8 : n <= 27 ? 9 : 10;
    p.free = n <= 2 ? 3 : n <= 6 ? 5 : endless ? ri(r, 3, 4) : 4;
    p.depth = n < 3 ? 0 : n < 8 ? 1 : n < 20 ? 2 : 3;
    p.back = n < 3 ? 0 : endless ? ri(r, 36, 51) : Math.min(45, Math.round((n - 2) * 1.8));
    p.gates = n < 26 ? 0 : endless ? ri(r, 0, 2) : n < 38 ? 1 : 2;
    p.crates = n < 8 ? 0 : n < 20 ? 1 : endless ? ri(r, 0, 2) : n < 26 ? 2 : 1;
    p.oneway = n < 30 ? 0 : endless ? ri(r, 0, 2) : 1;
    p.anchors = n < 22 ? 0 : endless ? ri(r, 1, 3) : Math.min(3, 1 + Math.floor((n - 22) / 9));
    p.puzzle = isPuzzle(n);
    p.free += 2 * p.oneway;
    p.sleepers = n < 12 ? 0 : Math.min(5, 2 + Math.floor((n - 12) / 7));
    p.mystery = n < 16 ? 0 : Math.min(6, 2 + Math.floor((n - 16) / 6));
    p.tpi = Math.max(2.4, 5.2 - n * 0.06);
    return p;
  }

  function cellsOf(lv) {
    var out = [];
    lv.shelves.forEach(function (sh) { sh.layers.forEach(function (row) { row.forEach(function (c) { if (c) out.push(c); }); }); });
    return out;
  }

  function level1() {
    var id = 1;
    function c(t) { return { id: id++, t: t, sleep: false, myst: false }; }
    var A = 0, B = 1;
    return {
      n: 1, types: [A, B], time: 90, trios: 2, items: 6,
      shelves: [
        { layers: [[c(A), c(A), null]], crate: 0 },
        { layers: [[c(B), c(B), c(A)]], crate: 0 },
        { layers: [[c(B), null, null]], crate: 0 }
      ],
      features: { layers: false, crate: false, sleep: false, myst: false }
    };
  }

  function build(n, p, r) {
    var S = p.shelves, F = p.free, depth = p.depth;
    var i, k;
    // Étagères spéciales : caisses, portillons, toboggans (toutes distinctes)
    var cands = shuffle(r, Array.from({ length: S }, function (_, x) { return x; }));
    if (p.crates + p.gates + p.oneway > S - 3) return null;
    var crateIdx = cands.slice(0, p.crates);
    var gateIdx = cands.slice(p.crates, p.crates + p.gates);
    var owIdx = cands.slice(p.crates + p.gates, p.crates + p.gates + p.oneway);
    var isGate = {}, isOw = {};
    gateIdx.forEach(function (s) { isGate[s] = 1; });
    owIdx.forEach(function (s) { isOw[s] = 1; });
    var crateVal = {};
    crateIdx.forEach(function (s, x) { crateVal[s] = ri(r, 1, Math.min(3, 1 + Math.floor(n / 12))) + x; });

    // Rangées arrière
    var B = p.back;
    while ((((B - F) % 3) + 3) % 3 !== 0) B++;
    var backSizes = []; for (i = 0; i < S; i++) backSizes.push([]);
    var remaining = B, guard = 0;
    while (remaining > 0 && guard++ < 500) {
      var c2 = [];
      for (i = 0; i < S; i++) if (backSizes[i].length < depth && !isOw[i]) c2.push(i);
      if (!c2.length) { depth++; continue; }
      var s = c2[Math.floor(r() * c2.length)];
      var size = Math.min(remaining, ri(r, 2, 3));
      backSizes[s].push(size); remaining -= size;
    }

    // Cases libres à l'avant (uniquement sur les étagères ouvertes).
    // Un toboggan démarre avec 1 seul capy : 2 de ses cases sont libres d'office.
    var openSlots = [], owFree = [];
    owIdx.forEach(function (s) { shuffle(r, [0, 1, 2]).slice(0, 2).forEach(function (kk) { owFree.push([s, kk]); }); });
    for (i = 0; i < S; i++) if (!crateVal[i] && !isGate[i] && !isOw[i]) for (k = 0; k < 3; k++) openSlots.push([i, k]);
    var Frest = F - owFree.length;
    if (openSlots.length < Frest + 1) return null;
    var freeSet = null;
    for (var tries = 0; tries < 40; tries++) {
      var pick = owFree.concat(shuffle(r, openSlots.slice()).slice(0, Frest));
      var perShelf = {};
      pick.forEach(function (pp) { perShelf[pp[0]] = (perShelf[pp[0]] || 0) + 1; });
      var ok = true;
      for (var key in perShelf) if (perShelf[key] === 3 && backSizes[key].length) ok = false;
      if (ok) { freeSet = {}; pick.forEach(function (pp) { freeSet[pp[0] + ':' + pp[1]] = 1; }); break; }
    }
    if (!freeSet) return null;

    var total = 3 * S - F + B;
    if (total % 3) return null;
    var trios = total / 3;
    var nTypes = Math.min(p.types, trios);
    var typeIds = shuffle(r, Array.from({ length: NUM_TYPES }, function (_, x) { return x; })).slice(0, nTypes);
    var counts = typeIds.map(function () { return 1; });
    for (i = nTypes; i < trios; i++) {
      // répartit en favorisant les types peu nombreux
      var min = Math.min.apply(null, counts);
      var pool = []; counts.forEach(function (cc, x) { if (cc <= min + 1) pool.push(x); });
      counts[pool[Math.floor(r() * pool.length)]]++;
    }
    var bag = [];
    typeIds.forEach(function (t, x) { for (var q = 0; q < counts[x] * 3; q++) bag.push(t); });

    var layout;
    for (var attempt = 0; attempt < 40; attempt++) {
      shuffle(r, bag);
      var bi = 0, bad = false;
      layout = [];
      for (i = 0; i < S; i++) {
        var front = [null, null, null];
        for (k = 0; k < 3; k++) if (!freeSet[i + ':' + k]) front[k] = bag[bi++];
        var layers = [front];
        backSizes[i].forEach(function (sz) {
          var row = [null, null, null];
          var pos = shuffle(r, [0, 1, 2]).slice(0, sz);
          pos.forEach(function (pp) { row[pp] = bag[bi++]; });
          layers.push(row);
        });
        layers.forEach(function (row) {
          if (row[0] !== null && row[0] === row[1] && row[1] === row[2]) bad = true;
        });
        layout.push(layers);
      }
      if (!bad) break;
      layout = null;
    }
    if (!layout) return null;

    var id = 1;
    var shelves = layout.map(function (layers, s) {
      return {
        layers: layers.map(function (row) {
          return row.map(function (t) { return t === null ? null : { id: id++, t: t, sleep: false, myst: false }; });
        }),
        crate: crateVal[s] || 0
      };
    });
    owIdx.forEach(function (s) { shelves[s].oneway = true; });
    // Portillons : la clé est le type le moins présent derrière le portillon
    gateIdx.forEach(function (s) {
      var inside = {};
      shelves[s].layers.forEach(function (row) { row.forEach(function (c) { if (c) inside[c.t] = (inside[c.t] || 0) + 1; }); });
      var opts = shuffle(r, typeIds.slice()).sort(function (a, b) { return (inside[a] || 0) - (inside[b] || 0); });
      shelves[s].gate = opts[0];
    });
    function plainShelf(x) { return !shelves[x].crate && shelves[x].gate == null && !shelves[x].oneway; }
    // Capys en bouée : max 1 par étagère, rangée avant, étagères ordinaires
    var nAnch = 0;
    if (p.anchors) {
      var ac = shuffle(r, shelves.map(function (_, x) { return x; }).filter(plainShelf));
      for (i = 0; i < ac.length && nAnch < p.anchors; i++) {
        var fa = shelves[ac[i]].layers[0].filter(Boolean);
        if (fa.length < 2) continue;
        fa[Math.floor(r() * fa.length)].anchor = true; nAnch++;
      }
    }
    // Dormeurs : max 1 par étagère, sur la rangée avant d'étagères ouvertes
    if (p.sleepers) {
      var sc = shuffle(r, shelves.map(function (_, x) { return x; }).filter(plainShelf));
      var placed = 0;
      for (i = 0; i < sc.length && placed < p.sleepers; i++) {
        var fr = shelves[sc[i]].layers[0].filter(function (c) { return c && !c.anchor; });
        if (!fr.length) continue;
        fr[Math.floor(r() * fr.length)].sleep = true; placed++;
      }
    }
    if (p.mystery) {
      var all = shuffle(r, cellsOf({ shelves: shelves }).filter(function (c) { return !c.sleep && !c.anchor; }));
      for (i = 0; i < p.mystery && i < all.length; i++) all[i].myst = true;
    }
    var nCr = crateIdx.length;
    var time = total * p.tpi + nCr * 8 + p.sleepers * 4 + p.mystery * 3;
    time = Math.max(40, Math.ceil(time / 5) * 5);
    return {
      n: n, types: typeIds, time: time, trios: trios, items: total, shelves: shelves, puzzle: !!p.puzzle,
      features: {
        layers: B > 0, crate: nCr > 0, sleep: p.sleepers > 0, myst: p.mystery > 0,
        anchor: nAnch > 0, gate: gateIdx.length > 0, oneway: owIdx.length > 0, puzzle: !!p.puzzle
      }
    };
  }

  function isOpenS(sh, matches, cleared) {
    return !(sh.crate > matches) && !(sh.gate != null && !((cleared || 0) >> sh.gate & 1));
  }

  function validate(lv) {
    var errs = [];
    var counts = {};
    cellsOf(lv).forEach(function (c) { counts[c.t] = (counts[c.t] || 0) + 1; });
    Object.keys(counts).forEach(function (t) { if (counts[t] % 3) errs.push('type ' + t + ' count ' + counts[t]); });
    var free = 0, movable = 0;
    lv.shelves.forEach(function (sh, s) {
      var front = sh.layers[0];
      if (sh.layers.length > 1 && !front.some(Boolean)) errs.push('shelf ' + s + ' empty front with back layers');
      sh.layers.forEach(function (row) {
        if (row[0] && row[1] && row[2] && row[0].t === row[1].t && row[1].t === row[2].t) errs.push('initial trio on shelf ' + s);
      });
      if (isOpenS(sh, 0)) {
        front.forEach(function (c) { if (!c) free++; else if (!c.sleep && !c.anchor && !sh.oneway) movable++; });
      }
    });
    if (free < 3) errs.push('not enough free slots (' + free + ')');
    if (!movable) errs.push('no movable capy');
    return { ok: errs.length === 0, errors: errs, free: free };
  }

  /* ---------- Solveur (DFS + heuristique + mémoïsation) ---------- */
  /* exhaustive = true : exploration complète sans limite de profondeur ni raccourci
   * d'équivalence, pour PROUVER qu'un état n'a plus de solution (voir analyze). */
  function solve(lv, limit, exhaustive) {
    limit = limit || 60000;
    var S = lv.shelves.length;
    var L = lv.shelves.map(function (sh) {
      return sh.layers.map(function (row) { return row.map(function (c) { return c ? c.t + (c.sleep ? 100 : 0) + (c.anchor ? 200 : 0) : -1; }); });
    });
    // jetons : type 0-9, +100 endormi, +200 en bouée (immobile pour toujours)
    var crates = lv.shelves.map(function (sh) { return sh.crate || 0; });
    var gates = lv.shelves.map(function (sh) { return sh.gate != null ? sh.gate : -1; });
    var ow = lv.shelves.map(function (sh) { return !!sh.oneway; });
    function open(s, st) { return crates[s] <= st.m && (gates[s] < 0 || ((st.km >> gates[s]) & 1) === 1); }
    var adj = [];
    for (var i = 0; i < S; i++) { adj.push([i]); for (var j = 0; j < S; j++) if (adjacent(i, j)) adj[i].push(j); }

    var start = { fr: [], li: [], m: 0, km: 0 };
    for (i = 0; i < S; i++) { start.fr.push(L[i][0][0], L[i][0][1], L[i][0][2]); start.li.push(0); }

    function settle(st) {
      var changed = true;
      while (changed) {
        changed = false;
        for (var s = 0; s < S; s++) {
          if (!open(s, st)) continue;
          var a = st.fr[s * 3], b = st.fr[s * 3 + 1], c = st.fr[s * 3 + 2];
          if (a >= 0 && b >= 0 && c >= 0 && a % 100 === b % 100 && b % 100 === c % 100) {
            st.fr[s * 3] = st.fr[s * 3 + 1] = st.fr[s * 3 + 2] = -1;
            st.m++;
            st.km |= 1 << (a % 100);
            adj[s].forEach(function (x) { for (var k = 0; k < 3; k++) { var v = st.fr[x * 3 + k]; if (v >= 100 && v < 200) st.fr[x * 3 + k] -= 100; } });
            changed = true;
          }
        }
        for (s = 0; s < S; s++) {
          if (st.fr[s * 3] < 0 && st.fr[s * 3 + 1] < 0 && st.fr[s * 3 + 2] < 0 && st.li[s] + 1 < L[s].length) {
            st.li[s]++;
            var row = L[s][st.li[s]];
            st.fr[s * 3] = row[0]; st.fr[s * 3 + 1] = row[1]; st.fr[s * 3 + 2] = row[2];
            changed = true;
          }
        }
      }
    }
    function key(st) {
      var parts = [];
      for (var s = 0; s < S; s++) {
        var f = [st.fr[s * 3], st.fr[s * 3 + 1], st.fr[s * 3 + 2]].sort(function (x, y) { return x - y; });
        parts.push(st.li[s] + '.' + f.join(','));
      }
      return parts.join('|');
    }
    function done(st) {
      for (var s = 0; s < S; s++) {
        if (st.fr[s * 3] >= 0 || st.fr[s * 3 + 1] >= 0 || st.fr[s * 3 + 2] >= 0) return false;
        if (st.li[s] + 1 < L[s].length) return false;
      }
      return true;
    }
    function moves(st) {
      var res = [];
      var emptyTargetSeen = {};
      for (var a = 0; a < S; a++) {
        if (ow[a] || !open(a, st)) continue;
        var seen = {};
        for (var ia = 0; ia < 3; ia++) {
          var tok = st.fr[a * 3 + ia];
          if (tok < 0 || tok >= 100 || seen[tok]) continue;
          seen[tok] = 1;
          var sameA = 0;
          for (var q = 0; q < 3; q++) if (q !== ia && st.fr[a * 3 + q] >= 0 && st.fr[a * 3 + q] % 100 === tok) sameA++;
          var cntA = 0; for (q = 0; q < 3; q++) if (st.fr[a * 3 + q] >= 0) cntA++;
          for (var b = 0; b < S; b++) {
            if (b === a || !open(b, st)) continue;
            var ib = -1, same = 0, other = 0;
            for (q = 0; q < 3; q++) {
              var v = st.fr[b * 3 + q];
              if (v < 0) { if (ib < 0) ib = q; } else if (v % 100 === tok) same++; else other++;
            }
            if (ib < 0) continue;
            if (same === 0 && other === 0 && st.li[b] + 1 >= L[b].length) {
              var ek = a + ':' + tok;
              if (!exhaustive) { if (emptyTargetSeen[ek]) continue; emptyTargetSeen[ek] = 1; }
            }
            var score = 0;
            if (same === 2) score += 100;
            else score += same * 12 - other * 6;
            if (sameA > 0) score -= 15 * sameA;
            if (cntA === 1) score += 6;
            if (same === 0 && other === 0) score -= 2;
            res.push({ a: a, ia: ia, b: b, ib: ib, t: tok, sc: score });
          }
        }
      }
      res.sort(function (x, y) { return y.sc - x.sc; });
      return res;
    }
    function apply(st, mv) {
      var ns = { fr: st.fr.slice(), li: st.li.slice(), m: st.m, km: st.km };
      ns.fr[mv.b * 3 + mv.ib] = ns.fr[mv.a * 3 + mv.ia];
      ns.fr[mv.a * 3 + mv.ia] = -1;
      settle(ns);
      return ns;
    }

    settle(start);
    var visited = new Set();
    var path = [];
    var nodes = 0;
    var maxDepth = Math.max(12, Math.ceil(cellsOf(lv).length * 1.2));
    function dfs(st) {
      if (done(st)) return true;
      if (++nodes > limit || path.length >= maxDepth) return false;
      var k = key(st) + '#' + st.m + '#' + st.km;
      if (visited.has(k)) return false;
      visited.add(k);
      var ms = moves(st);
      for (var x = 0; x < ms.length; x++) {
        path.push(ms[x]);
        if (dfs(apply(st, ms[x]))) return true;
        path.pop();
        if (nodes > limit) return false;
      }
      return false;
    }
    if (exhaustive) {
      // DFS itérative (pas de récursion profonde) ; visited garantit la terminaison
      if (done(start)) return { status: 'ok', len: 0 };
      var stack = [{ st: start, ms: moves(start), i: 0 }];
      visited.add(key(start) + '#' + start.m + '#' + start.km);
      while (stack.length) {
        var top = stack[stack.length - 1];
        if (top.i >= top.ms.length) { stack.pop(); continue; }
        var ns = apply(top.st, top.ms[top.i++]);
        if (done(ns)) return { status: 'ok', len: stack.length };
        var kk = key(ns) + '#' + ns.m + '#' + ns.km;
        if (visited.has(kk)) continue;
        visited.add(kk);
        if (++nodes > limit) return { status: 'unknown', nodes: nodes };
        stack.push({ st: ns, ms: moves(ns), i: 0 });
      }
      return { status: 'dead', nodes: nodes };
    }
    var ok = dfs(start);
    if (!ok) return null;
    return path.map(function (mv) { return [mv.a, mv.b, mv.t]; });
  }

  /* Graine gagnante connue pour chaque niveau de la campagne (relax*1000 + essai) :
   * évite de recalculer les essais ratés au chargement. Régénérer avec
   * `node tests/check-levels.js --hints` si le générateur change. */
  var HINTS = {2:0, 3:0, 4:0, 5:0, 6:0, 7:1, 8:0, 9:0, 10:0, 11:0, 12:0, 13:0, 14:2, 15:0, 16:0, 17:0, 18:0, 19:2, 20:1, 21:7, 22:1, 23:4, 24:2, 25:0, 26:1, 27:1, 28:1, 29:0, 30:0, 31:21, 32:9, 33:2, 34:14, 35:15, 36:4, 37:3, 38:0, 39:4, 40:1020, 41:7, 42:1019, 43:4, 44:2002, 45:2000, 46:10, 47:2012, 48:4, 49:2016, 50:2007};

  function tryBuild(n, relax, attempt) {
    var r = rngFrom(hash2(n, attempt + relax * 1000));
    var p = params(n, r);
    if (relax >= 1) p.free += 1;
    if (relax >= 2) { p.sleepers = Math.max(0, p.sleepers - 2); p.back = Math.max(0, p.back - 9); p.anchors = Math.max(p.anchors ? 1 : 0, p.anchors - 1); }
    if (relax >= 3) { p.crates = 0; p.sleepers = 0; p.gates = Math.min(p.gates, 1); }
    var cand = build(n, p, r);
    if (!cand || !validate(cand).ok) return null;
    var sol = solve(cand, 40000);
    if (!sol) return null;
    cand.solutionLength = sol.length; cand.seedAttempt = attempt + relax * 1000;
    if (cand.puzzle) cand.moveLimit = sol.length + Math.max(3, Math.ceil(sol.length * 0.2));
    return cand;
  }

  var cache = {};
  function makeLevel(n, noHints) {
    if (cache[n]) return clone(cache[n]);
    var lv = null;
    if (n === 1) lv = level1();
    else {
      var h = noHints ? null : HINTS[n];
      if (h != null) lv = tryBuild(n, Math.floor(h / 1000), h % 1000);
      for (var relax = 0; relax < 4 && !lv; relax++) {
        for (var attempt = 0; attempt < 25 && !lv; attempt++) lv = tryBuild(n, relax, attempt);
      }
    }
    if (!lv) lv = level1();
    lv.n = n;
    cache[n] = lv;
    return clone(lv);
  }
  /* Impasses évidentes, détectées instantanément (règles sûres : si l'une est vraie,
   * plus aucune suite de coups ne peut gagner). lv : état courant au format niveau
   * (caisses déjà décomptées, portillons ouverts retirés). Renvoie un message ou null. */
  function deadReason(lv) {
    var total = {}, sinks = {}, i;
    lv.shelves.forEach(function (sh) { sh.layers.forEach(function (row) { row.forEach(function (c) { if (c) total[c.t] = (total[c.t] || 0) + 1; }); }); });
    for (i = 0; i < lv.shelves.length; i++) {
      var sh = lv.shelves[i], front = sh.layers[0].filter(Boolean);
      if (sh.oneway && front.length) {
        var types = {}; front.forEach(function (c) { types[c.t] = 1; });
        if (Object.keys(types).length > 1) return 'Le toboggan mélange deux sortes de capys : ils ne pourront plus jamais former un trio.';
        sinks[front[0].t] = (sinks[front[0].t] || 0) + 1;
      }
      front.forEach(function (c) { if (c.anchor) sinks[c.t] = (sinks[c.t] || 0) + 1; });
    }
    // chaque bouée et chaque toboggan entamé réclame son propre trio de la même sorte
    for (var t in sinks) if (sinks[t] * 3 > (total[t] || 0)) return 'Il ne reste plus assez de capys ' + (TYPE_NAMES[t] || '') + ' pour compléter tous les trios commencés.';
    for (i = 0; i < lv.shelves.length; i++) {
      var g = lv.shelves[i];
      if (g.gate == null) continue;
      var inside = 0; g.layers.forEach(function (row) { row.forEach(function (c) { if (c && c.t === g.gate) inside++; }); });
      if ((total[g.gate] || 0) - inside < 3) return 'La clé du portillon est enfermée derrière lui : il ne pourra plus s\'ouvrir.';
    }
    return null;
  }

  /* 'ok' : une solution existe ; 'dead' : prouvé impossible ; 'unknown' : recherche trop longue. */
  function analyze(lv, limit) {
    // 1) recherche rapide (heuristique, profondeur bornée) : trouve vite une solution s'il y en a une
    var quick = solve(lv, 15000);
    if (quick) return { status: 'ok', len: quick.length };
    // 2) exploration complète pour prouver l'impasse
    return solve(lv, limit || 40000, true);
  }
  function prime(n, lv) { if (!cache[n] && lv) cache[n] = lv; }
  function isCached(n) { return !!cache[n] || n === 1; }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  return {
    NUM_TYPES: NUM_TYPES, MAIN_LEVELS: MAIN_LEVELS,
    makeLevel: makeLevel, validate: validate, isPuzzle: isPuzzle, analyze: analyze, deadReason: deadReason, prime: prime, isCached: isCached, solve: solve, adjacent: adjacent,
    cellsOf: cellsOf, rngFrom: rngFrom, params: params
  };
});
