/* Capy Onsen — dessins SVG générés par le code (capybaras + icônes). */
(function (root) {
  'use strict';

  var TYPES = [
    { key: 'yuzu', name: 'Yuzu', body: '#C69062', dark: '#9A6840', color: '#FFC46B' },
    { key: 'fleurs', name: 'Couronne', body: '#C98C80', dark: '#A06458', color: '#FFB3D1' },
    { key: 'serviette', name: 'Serviette', body: '#B98F6C', dark: '#8E684A', color: '#9FD8F7' },
    { key: 'lunettes', name: 'Lunettes', body: '#D4A266', dark: '#A87842', color: '#FFE48A' },
    { key: 'fraise', name: 'Fraise', body: '#BC7E62', dark: '#925A40', color: '#FF9AA6' },
    { key: 'noeud', name: 'Nœud', body: '#AF8D9B', dark: '#86677A', color: '#D8B8FF' },
    { key: 'feuille', name: 'Feuille', body: '#A9946F', dark: '#7D6B4A', color: '#B8E8A0' },
    { key: 'echarpe', name: 'Écharpe', body: '#A07F67', dark: '#775A44', color: '#8FE3CF' },
    { key: 'canard', name: 'Canard', body: '#C6A27C', dark: '#9A7A56', color: '#FFF08A' },
    { key: 'etoile', name: 'Étoile', body: '#B79A86', dark: '#8C705E', color: '#BCCBFF' }
  ];

  function hexToRgb(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function mix(a, b, t) {
    var x = hexToRgb(a), y = hexToRgb(b);
    return '#' + x.map(function (v, i) { var c = Math.round(v + (y[i] - v) * t); return (c < 16 ? '0' : '') + c.toString(16); }).join('');
  }
  function starPath(cx, cy, R, r, n) {
    var d = '';
    for (var i = 0; i < n * 2; i++) {
      var rad = i % 2 ? r : R, a = Math.PI / n * i - Math.PI / 2;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rad).toFixed(1) + ' ' + (cy + Math.sin(a) * rad).toFixed(1);
    }
    return d + 'Z';
  }
  function flower(x, y, c, s) {
    s = s || 1;
    var g = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
    for (var i = 0; i < 5; i++) {
      var a = i * 72 * Math.PI / 180;
      g += '<circle cx="' + (Math.cos(a) * 3.6).toFixed(1) + '" cy="' + (Math.sin(a) * 3.6).toFixed(1) + '" r="3.4" fill="' + c + '"/>';
    }
    return g + '<circle r="2.4" fill="#FFD84A"/></g>';
  }

  function accessory(t) {
    switch (t) {
      case 0: // yuzu
        return '<circle cx="50" cy="15" r="12.5" fill="#FFB43F" stroke="#E98E26" stroke-width="1.8"/>' +
          '<circle cx="45" cy="10.5" r="3.2" fill="#FFE1A0" opacity=".9"/>' +
          '<circle cx="54" cy="19" r=".9" fill="#E98E26"/><circle cx="47" cy="20" r=".9" fill="#E98E26"/><circle cx="57" cy="13" r=".9" fill="#E98E26"/>' +
          '<path d="M50 3.5 Q58 -3 65 3 Q57 8.5 50 3.5Z" fill="#6CC26A" stroke="#4E9A47" stroke-width="1"/>';
      case 1: // couronne de fleurs
        return '<path d="M20 28 Q50 8 80 28" stroke="#79C46E" stroke-width="3" fill="none" stroke-linecap="round"/>' +
          flower(22, 28, '#FF9EC7') + flower(35, 19, '#FFFFFF') + flower(50, 15.5, '#FF7FB0', 1.15) + flower(65, 19, '#FFFFFF') + flower(78, 28, '#FF9EC7');
      case 2: // serviette
        return '<rect x="28" y="7" width="44" height="18" rx="8" fill="#8ED3F5" stroke="#5EB4E0" stroke-width="1.6"/>' +
          '<rect x="29" y="12.5" width="42" height="3.2" fill="#fff" opacity=".85"/><rect x="29" y="18" width="42" height="2" fill="#fff" opacity=".6"/>' +
          '<path d="M66 9 Q77 10 74 24" stroke="#5EB4E0" stroke-width="1.6" fill="#B6E5FB"/>';
      case 3: // lunettes de soleil
        return '<path d="M16 41 L23 40 M84 41 L77 40" stroke="#FF7FA8" stroke-width="2.6" stroke-linecap="round"/>' +
          '<rect x="22" y="35" width="23" height="15" rx="7" fill="#2E2A40" stroke="#FF7FA8" stroke-width="2.4"/>' +
          '<rect x="55" y="35" width="23" height="15" rx="7" fill="#2E2A40" stroke="#FF7FA8" stroke-width="2.4"/>' +
          '<path d="M45 40 Q50 36.5 55 40" stroke="#FF7FA8" stroke-width="2.6" fill="none"/>' +
          '<path d="M26 39 L32 39 M59 39 L65 39" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>';
      case 4: // chapeau fraise
        return '<path d="M26 26 Q27 1 50 -1 Q73 1 74 26 Q50 33 26 26Z" fill="#FF5E78" stroke="#E0435F" stroke-width="1.6"/>' +
          '<g fill="#FFE68A"><ellipse cx="38" cy="14" rx="1.4" ry="2"/><ellipse cx="50" cy="9" rx="1.4" ry="2"/><ellipse cx="62" cy="14" rx="1.4" ry="2"/><ellipse cx="44" cy="21" rx="1.4" ry="2"/><ellipse cx="56" cy="21" rx="1.4" ry="2"/><ellipse cx="33" cy="22" rx="1.4" ry="2"/><ellipse cx="67" cy="22" rx="1.4" ry="2"/></g>' +
          '<path d="M38 2 L44 3 L50 -6 L56 3 L62 2 L57 7 L50 4 L43 7Z" fill="#5DBB63" stroke="#459B4C" stroke-width="1"/>';
      case 5: // nœud
        return '<g transform="translate(71 19) rotate(18)"><path d="M0 0 L-17 -11 Q-21 0 -17 11Z" fill="#C79BFF" stroke="#9E6FE6" stroke-width="1.6"/>' +
          '<path d="M0 0 L17 -11 Q21 0 17 11Z" fill="#C79BFF" stroke="#9E6FE6" stroke-width="1.6"/>' +
          '<path d="M-2 2 L-7 13 M2 2 L7 13" stroke="#9E6FE6" stroke-width="3" stroke-linecap="round"/>' +
          '<circle r="5.2" fill="#A874F0"/><circle cx="-1.5" cy="-1.5" r="1.6" fill="#fff" opacity=".6"/></g>';
      case 6: // feuille
        return '<g transform="translate(50 11) rotate(-18)"><path d="M-20 0 Q0 -17 20 0 Q0 17 -20 0Z" fill="#7BCB6A" stroke="#4E9A47" stroke-width="1.6"/>' +
          '<path d="M-17 0 L17 0 M-6 0 L0 -6 M4 0 L10 -5 M-6 0 L0 6 M4 0 L10 5" stroke="#4E9A47" stroke-width="1.5" fill="none"/></g>';
      case 7: // écharpe
        return '<path d="M19 67 Q50 81 81 67 L81 77 Q50 91 19 77Z" fill="#5FCFB4" stroke="#3EAE94" stroke-width="1.6"/>' +
          '<path d="M60 79 L68 97 L57 98 L53 81Z" fill="#4DBEA3" stroke="#3EAE94" stroke-width="1.4"/>' +
          '<g fill="#fff" opacity=".85"><circle cx="30" cy="74" r="1.8"/><circle cx="42" cy="78" r="1.8"/><circle cx="56" cy="78" r="1.8"/><circle cx="70" cy="74" r="1.8"/><circle cx="62" cy="90" r="1.6"/></g>';
      case 8: // canard
        return '<g transform="translate(48 13)"><ellipse cx="0" cy="4" rx="14" ry="8.5" fill="#FFE04A" stroke="#E8BE20" stroke-width="1.5"/>' +
          '<path d="M-13 1 Q-19 -6 -11 -4Z" fill="#FFE04A" stroke="#E8BE20" stroke-width="1.2"/>' +
          '<circle cx="6" cy="-6" r="7.5" fill="#FFE04A" stroke="#E8BE20" stroke-width="1.5"/>' +
          '<path d="M12.5 -6.5 L20 -4.5 L12.5 -1.5Z" fill="#FF9A3C"/><circle cx="8" cy="-8" r="1.5" fill="#333"/>' +
          '<path d="M-4 4 Q0 8 5 4" stroke="#E8BE20" stroke-width="1.3" fill="none"/></g>';
      case 9: // barrette étoile
        return '<path d="' + starPath(71, 19, 14, 6.2, 5) + '" fill="#8FA8FF" stroke="#6F86E8" stroke-width="1.8" stroke-linejoin="round"/>' +
          '<circle cx="68" cy="16" r="2" fill="#fff" opacity=".7"/>' +
          '<path d="' + starPath(30, 16, 5, 2.2, 4) + '" fill="#FFD3F0"/>';
    }
    return '';
  }

  var cache = {};
  function capySVG(t, o) {
    o = o || {};
    var k = t + (o.sleep ? 's' : '') + (o.myst ? 'm' : '') + (o.plain ? 'p' : '') + (o.anchor ? 'a' : '');
    if (cache[k]) return cache[k];
    var T = TYPES[t] || TYPES[0];
    var body = o.myst ? '#BDB6CC' : T.body, dark = o.myst ? '#9891AB' : T.dark;
    var light = mix(body, '#ffffff', 0.42);
    var hideEyes = t === 3 && !o.myst && !o.plain;
    var s = '<svg class="capy-svg" viewBox="0 0 100 100" aria-hidden="true">';
    s += '<ellipse cx="50" cy="96" rx="31" ry="4.5" fill="rgba(80,45,30,.18)"/>';
    s += '<g class="cg">';
    s += '<ellipse cx="50" cy="79" rx="31" ry="18" fill="' + body + '"/>';
    s += '<ellipse cx="35" cy="94" rx="8.5" ry="4.2" fill="' + dark + '"/><ellipse cx="65" cy="94" rx="8.5" ry="4.2" fill="' + dark + '"/>';
    s += '<ellipse cx="26" cy="25" rx="8.5" ry="7.5" fill="' + dark + '"/><ellipse cx="26" cy="26" rx="4.3" ry="3.5" fill="#E8A3A0"/>';
    s += '<ellipse cx="74" cy="25" rx="8.5" ry="7.5" fill="' + dark + '"/><ellipse cx="74" cy="26" rx="4.3" ry="3.5" fill="#E8A3A0"/>';
    s += '<rect x="15" y="20" width="70" height="57" rx="28" fill="' + body + '"/>';
    s += '<path d="M46 21.5 Q48 14.5 50 20.5 Q52 14.5 54 21.5" stroke="' + dark + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    s += '<ellipse cx="50" cy="59" rx="22" ry="14.5" fill="' + light + '"/>';
    s += '<rect x="41.5" y="49" width="17" height="8.5" rx="4.2" fill="#5A3A2C"/><ellipse cx="46.5" cy="51.5" rx="2" ry="1" fill="#fff" opacity=".35"/>';
    s += '<path d="M44.5 63 Q47.2 66.5 50 63 Q52.8 66.5 55.5 63" stroke="#5A3A2C" stroke-width="2.1" fill="none" stroke-linecap="round"/>';
    s += '<ellipse cx="26" cy="56" rx="7" ry="4.2" fill="#FF8FA3" opacity=".6"/><ellipse cx="74" cy="56" rx="7" ry="4.2" fill="#FF8FA3" opacity=".6"/>';
    if (o.anchor) {
      // bouée rayée autour du ventre : ce capy ne bouge plus
      s += '<ellipse cx="50" cy="86" rx="38" ry="10.5" fill="none" stroke="#FF8FA3" stroke-width="9"/>' +
        '<ellipse cx="50" cy="86" rx="38" ry="10.5" fill="none" stroke="#fff" stroke-width="9" stroke-dasharray="11 19" stroke-dashoffset="4"/>' +
        '<path d="M22 81 Q34 76.5 46 76" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>';
    }
    if (o.sleep) {
      s += '<path d="M28.5 43 Q35 48.5 41.5 43 M58.5 43 Q65 48.5 71.5 43" stroke="#3B2418" stroke-width="2.8" fill="none" stroke-linecap="round"/>';
    } else if (!hideEyes) {
      s += '<g class="eyes"><ellipse cx="35" cy="43.5" rx="4.6" ry="5.3" fill="#3B2418"/><ellipse cx="65" cy="43.5" rx="4.6" ry="5.3" fill="#3B2418"/>' +
        '<circle cx="36.6" cy="42" r="1.6" fill="#fff"/><circle cx="66.6" cy="42" r="1.6" fill="#fff"/>' +
        '<path d="M29.4 41 Q35 37 40.6 41 L41 36 L29 36Z M59.4 41 Q65 37 70.6 41 L71 36 L59 36Z" fill="' + body + '"/>' +
        '<path d="M29.4 41 Q35 37.4 40.6 41 M59.4 41 Q65 37.4 70.6 41" stroke="' + dark + '" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>';
    }
    if (!o.myst && !o.plain) s += accessory(t);
    s += '</g>';
    if (o.myst) {
      s += '<circle cx="50" cy="54" r="45" fill="rgba(190,225,255,.42)" stroke="rgba(255,255,255,.95)" stroke-width="3"/>' +
        '<path d="M22 36 Q30 18 48 14" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>' +
        '<text x="50" y="68" text-anchor="middle" font-size="42" font-weight="900" fill="#8B7BE0" stroke="#fff" stroke-width="3" paint-order="stroke" font-family="system-ui, sans-serif">?</text>';
    }
    s += '</svg>';
    cache[k] = s;
    return s;
  }

  var ICONS = {
    pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4.2" height="14" rx="2" fill="currentColor"/><rect x="13.8" y="5" width="4.2" height="14" rx="2" fill="currentColor"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M14.5 5 L8 12 L14.5 19" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2 2.2 2.9-.6.9 2.8 2.8.9-.6 2.9 2.2 2-2.2 2 .6 2.9-2.8.9-.9 2.8-2.9-.6-2 2.2-2-2.2-2.9.6-.9-2.8-2.8-.9.6-2.9L2.5 12l2.2-2-.6-2.9 2.8-.9.9-2.8 2.9.6z" fill="currentColor"/><circle cx="12" cy="12" r="3.6" fill="#fff"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="3" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" stroke-width="2.6" fill="none"/></svg>',
    timer: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="8" fill="#fff" stroke="currentColor" stroke-width="2.4"/><path d="M12 9v5l3 2" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><rect x="9.5" y="2.5" width="5" height="3" rx="1.5" fill="currentColor"/></svg>',
    leaf: '<svg viewBox="0 0 24 24"><path d="M4 20 Q3 6 20 4 Q21 18 6 19Z" fill="#7BCB6A" stroke="#4E9A47" stroke-width="1.6"/><path d="M5 19 Q11 12 16 8" stroke="#4E9A47" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
    undo: '<svg viewBox="0 0 48 48"><path d="M30 8a16 16 0 1 0 10 22 13 13 0 1 1-10-22z" fill="#FFE48A" stroke="#E8B840" stroke-width="2"/><text x="31" y="21" font-size="11" font-weight="900" fill="#8B7BE0" font-family="system-ui">z</text><text x="37" y="14" font-size="8" font-weight="900" fill="#8B7BE0" font-family="system-ui">z</text><path d="M9 38 L4 33 L9 28" stroke="#8B7BE0" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    shuffle: '<svg viewBox="0 0 48 48"><path d="M24 5 Q34 18 34 26 A10 10 0 0 1 14 26 Q14 18 24 5Z" fill="#8ED3F5" stroke="#4EA6D6" stroke-width="2"/><path d="M19 26 A5 5 0 0 0 24 31" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="9" cy="34" r="4" fill="#8ED3F5" stroke="#4EA6D6" stroke-width="1.6"/><circle cx="40" cy="36" r="3.4" fill="#8ED3F5" stroke="#4EA6D6" stroke-width="1.6"/><circle cx="38" cy="12" r="2.6" fill="#8ED3F5" stroke="#4EA6D6" stroke-width="1.4"/></svg>',
    shelf: '<svg viewBox="0 0 48 48"><rect x="6" y="12" width="36" height="24" rx="8" fill="#FFB3D1" stroke="#E57FA6" stroke-width="2"/><rect x="7" y="18" width="34" height="4" fill="#fff" opacity=".85"/><rect x="7" y="26" width="34" height="2.5" fill="#fff" opacity=".6"/><path d="M38 14 Q46 16 43 33" stroke="#E57FA6" stroke-width="2" fill="#FFD3E4"/><path d="M22 40 h4 M24 38 v4" stroke="#5FB36A" stroke-width="3" stroke-linecap="round"/></svg>',
    freeze: '<svg viewBox="0 0 48 48"><path d="M17 10 q-3 -4 0 -7 M24 10 q-3 -4 0 -7 M31 10 q-3 -4 0 -7" stroke="#C9B8E8" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M8 16 H38 V28 A15 15 0 0 1 23 43 A15 15 0 0 1 8 28Z" fill="#fff" stroke="#9FB4E8" stroke-width="2.2"/><path d="M11 20 H35 V27 A12 12 0 0 1 23 39 A12 12 0 0 1 11 27Z" fill="#B8E8A0"/><path d="M38 20 h3 a5 5 0 0 1 0 10 h-4" stroke="#9FB4E8" stroke-width="2.6" fill="none"/><path d="M18 30 q5 -6 9 -4" stroke="#7BCB6A" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="' + starPath(12, 12.6, 11, 5, 5) + '" fill="currentColor" stroke-linejoin="round"/></svg>',
    music: '<svg viewBox="0 0 24 24"><path d="M9 17V5l10-2v12" stroke="currentColor" stroke-width="2.4" fill="none"/><circle cx="7" cy="17" r="3" fill="currentColor"/><circle cx="17" cy="15" r="3" fill="currentColor"/></svg>',
    sound: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    vibe: '<svg viewBox="0 0 24 24"><rect x="8" y="3" width="8" height="18" rx="2.5" fill="currentColor"/><path d="M4 8v8M20 8v8M1.5 10v4M22.5 10v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    zen: '<svg viewBox="0 0 24 24"><path d="M12 4 Q16 9 12 14 Q8 9 12 4Z M12 14 Q18 10 21 13 Q17 17 12 14Z M12 14 Q6 10 3 13 Q7 17 12 14Z" fill="currentColor"/><path d="M5 19h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    map: '<svg viewBox="0 0 24 24"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="currentColor"/><path d="M9 4v14M15 6v14" stroke="#fff" stroke-width="1.6" opacity=".7"/></svg>',
    retry: '<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.1-5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M18.5 2.5v5h-5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    paw: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="16" rx="5.6" ry="4.6" fill="currentColor"/><circle cx="5.6" cy="10.2" r="2.5" fill="currentColor"/><circle cx="9.6" cy="6.3" r="2.5" fill="currentColor"/><circle cx="14.4" cy="6.3" r="2.5" fill="currentColor"/><circle cx="18.4" cy="10.2" r="2.5" fill="currentColor"/></svg>',
    slide: '<svg viewBox="0 0 24 24"><path d="M12 3.5v13M6 11l6 6.5 6-6.5" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 21h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
  };

  root.CapyArt = { TYPES: TYPES, capySVG: capySVG, ICONS: ICONS, mix: mix, starPath: starPath };
})(typeof self !== 'undefined' ? self : this);
