// Vérifie les niveaux générés : node tests/check-levels.js [nbNiveaux]
// - chaque type présent en multiple de 3
// - au moins 3 cases libres à l'avant, pas de trio initial
// - le solveur trouve une solution
const CL = require('../js/levels.js');
if (process.argv.includes('--hints')) {
  // Affiche la table HINTS à recopier dans js/levels.js (recherche complète, sans les indices)
  const h = {};
  for (let n = 2; n <= CL.MAIN_LEVELS; n++) h[n] = CL.makeLevel(n, true).seedAttempt;
  console.log('var HINTS = ' + JSON.stringify(h).replace(/"/g, '').replace(/,/g, ', ') + ';');
  process.exit(0);
}
const N = +process.argv[2] || 60;
let bad = 0;
const t0 = Date.now();
for (let n = 1; n <= N; n++) {
  const lv = CL.makeLevel(n);
  const v = CL.validate(lv);
  const counts = {};
  CL.cellsOf(lv).forEach(c => { counts[c.t] = (counts[c.t] || 0) + 1; });
  const div3 = Object.values(counts).every(c => c % 3 === 0);
  const sol = CL.solve(lv, 200000);
  const ok = v.ok && div3 && !!sol;
  if (!ok) bad++;
  const f = lv.features;
  console.log(
    `Niveau ${String(n).padStart(2)} ${ok ? 'OK ' : 'ERR'} étagères=${lv.shelves.length} types=${lv.types.length} capys=${lv.items} libres=${v.free} temps=${lv.time}s solution=${sol ? sol.length : '-'} coups` +
    ` [${f.layers ? 'rangées ' : ''}${f.crate ? 'caisses ' : ''}${f.sleep ? 'dodo ' : ''}${f.myst ? 'mystère ' : ''}${f.anchor ? 'bouée ' : ''}${f.gate ? 'portillon ' : ''}${f.oneway ? 'toboggan ' : ''}${f.puzzle ? 'ÉNIGME(' + lv.moveLimit + ' coups) ' : ''}] essai=${lv.seedAttempt}` + (v.errors.length ? ' ' + v.errors.join('; ') : '')
  );
}
console.log(`\n${N - bad}/${N} niveaux valides et résolus en ${Date.now() - t0} ms`);
process.exit(bad ? 1 : 0);
