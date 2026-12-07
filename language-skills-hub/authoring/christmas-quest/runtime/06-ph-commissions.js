/* PH commission generator, v0.7.1. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CQ_PH_LEGACY_ENGINE = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const POINTS = Object.freeze(['top', 'upperRight', 'lowerRight', 'lowerLeft', 'upperLeft']);
  const LEVELS = Object.freeze(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
  const LANGUAGES = Object.freeze(['en', 'es', 'de', 'fr']);
  const SCHEMA = 1;
  const freeze = obj => { if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) { Object.values(obj).forEach(freeze); Object.freeze(obj); } return obj; };
  const COPY = freeze({
    en: {
      points: ['top point', 'upper-right point', 'lower-right point', 'lower-left point', 'upper-left point'],
      fixed: (a, p) => `Use this pattern on the ${a}: ${p}.`,
      same: (a, b) => `Use the same pattern on the ${a} and the ${b}.`,
      different: (a, b) => `Use different patterns on the ${a} and the ${b}.`,
      all: () => 'Use all three patterns somewhere on the lantern.',
      incomplete: 'Fill all five points before checking the order.',
      retry: 'The lantern is not quite right yet. Compare it with the order.',
      success: 'Your lantern matches the order!',
    },
    es: {
      points: ['punta superior', 'punta superior derecha', 'punta inferior derecha', 'punta inferior izquierda', 'punta superior izquierda'],
      fixed: (a, p) => `Usa este motivo en la ${a}: ${p}.`,
      same: (a, b) => `Usa el mismo motivo en la ${a} y en la ${b}.`,
      different: (a, b) => `Usa motivos distintos en la ${a} y en la ${b}.`,
      all: () => 'Utiliza los tres motivos en algún lugar del farol.',
      incomplete: 'Completa las cinco puntas antes de comprobar el encargo.',
      retry: 'El farol aún no cumple el encargo. Revisa las instrucciones.',
      success: '¡Tu farol cumple el encargo!',
    },
    de: {
      points: ['der oberen Spitze', 'der Spitze oben rechts', 'der Spitze unten rechts', 'der Spitze unten links', 'der Spitze oben links'],
      fixed: (a, p) => `Verwende an ${a} dieses Muster: ${p}.`,
      same: (a, b) => `Verwende an ${a} und an ${b} dasselbe Muster.`,
      different: (a, b) => `Verwende an ${a} und an ${b} unterschiedliche Muster.`,
      all: () => 'Verwende alle drei Muster an der Laterne.',
      incomplete: 'Gestalte alle fünf Spitzen, bevor du den Auftrag überprüfst.',
      retry: 'Die Laterne entspricht noch nicht dem Auftrag. Prüfe die Vorgaben.',
      success: 'Deine Laterne entspricht dem Auftrag!',
    },
    fr: {
      points: ['pointe du haut', 'pointe supérieure droite', 'pointe inférieure droite', 'pointe inférieure gauche', 'pointe supérieure gauche'],
      fixed: (a, p) => `Utilise ce motif sur la ${a} : ${p}.`,
      same: (a, b) => `Utilise le même motif sur la ${a} et sur la ${b}.`,
      different: (a, b) => `Utilise des motifs différents sur la ${a} et sur la ${b}.`,
      all: () => 'Utilise les trois motifs sur la lanterne.',
      incomplete: 'Décore les cinq pointes avant de vérifier la commande.',
      retry: 'La lanterne ne correspond pas encore à la commande. Relis les consignes.',
      success: 'Ta lanterne correspond à la commande !',
    },
  });
  const validLanguage = language => { if (!LANGUAGES.includes(language)) throw new RangeError('Unsupported language'); return COPY[language]; };
  function rng(seed) {
    let x = 2166136261;
    for (let i = 0; i < seed.length; i++) { x ^= seed.charCodeAt(i); x = Math.imul(x, 16777619); }
    return n => { x += 0x6D2B79F5; let t = x; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) % n; };
  }
  function shuffle(items, next) { const a = [...items]; for (let i = a.length - 1; i > 0; i--) { const j = next(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function createOrder({level, seed, patterns} = {}) {
    if (!LEVELS.includes(level)) throw new RangeError('Unsupported CEFR level');
    if ((typeof seed !== 'string' && !Number.isSafeInteger(seed)) || !String(seed).trim()) throw new TypeError('Nonempty explicit seed required');
    if (!Array.isArray(patterns) || patterns.length !== 3 || patterns.some(p => typeof p !== 'string' || !p.trim()) || new Set(patterns).size !== 3) throw new TypeError('Exactly three distinct pattern IDs required');
    const palette = [...patterns];
    const next = rng(`${SCHEMA}:${level}:${String(seed)}`);
    const shuffled = shuffle(POINTS, next), values = shuffle(palette, next);
    const a = [], b = [];
    const fixed = (role, point, pattern) => role.push({kind: 'fixed', point, pattern});
    const same = (role, first, second) => role.push({kind: 'same', first, second});
    const diff = (role, first, second) => role.push({kind: 'different', first, second});
    if (level === 'A1' || level === 'A2') {
      fixed(a, shuffled[0], values[0]);
      fixed(b, shuffled[1], values[1]);
      if (level === 'A2') fixed(a, shuffled[2], values[next(3)]);
    } else if (level === 'B1' || level === 'B2') {
      same(a, 'lowerLeft', 'lowerRight');
      diff(b, 'top', 'lowerRight');
      if (level === 'B1') {
        fixed(b, 'top', values[0]);
        const side = next(2) ? 'upperRight' : 'upperLeft';
        (next(2) ? same : diff)(a, 'top', side);
      }
      else {
        fixed(a, 'lowerLeft', values[0]);
        const matched = next(2) ? 'upperRight' : 'upperLeft';
        const contrasting = matched === 'upperRight' ? 'upperLeft' : 'upperRight';
        same(b, 'top', matched);
        diff(b, 'top', contrasting);
      }
    } else {
      const offset = next(5);
      const cycle = POINTS.map((_, i) => POINTS[(i + offset) % 5]);
      cycle.forEach((point, i) => diff(i < 3 ? a : b, point, cycle[(i + 1) % 5]));
      fixed(a, shuffled[0], values[0]);
      if (level === 'C2') {
        const i = next(5);
        same(b, POINTS[i], POINTS[(i + 2) % 5]);
      }
      b.push({kind: 'all'});
    }
    return freeze({schema: SCHEMA, level, seed: String(seed), patterns: palette, roles: {A: a, B: b}});
  }
  function getClues(order, {language, role = 'solo', labels} = {}) {
    const copy = validLanguage(language);
    if (!['solo', 'A', 'B'].includes(role)) throw new RangeError('Unsupported clue role');
    if (!labels || order.patterns.some(p => !Object.prototype.hasOwnProperty.call(labels, p) || typeof labels[p] !== 'string' || !labels[p].trim())) throw new TypeError('Localized labels required for all patterns');
    if (new Set(order.patterns.map(p => labels[p].trim())).size !== 3) throw new TypeError('Pattern labels must be distinct');
    const point = id => `${copy.points[POINTS.indexOf(id)]} (${POINTS.indexOf(id)+1})`;
    const clues = role === 'solo' ? [...order.roles.A, ...order.roles.B] : order.roles[role];
    return Object.freeze(clues.map(rule => {
      if (rule.kind === 'fixed') return copy.fixed(point(rule.point), labels[rule.pattern]);
      if (rule.kind === 'same') return copy.same(point(rule.first), point(rule.second));
      if (rule.kind === 'different') return copy.different(point(rule.first), point(rule.second));
      if (rule.kind === 'all') return copy.all();
      throw new TypeError('Unknown rule');
    }));
  }
  function evaluateRule(rule, board, patterns) {
    switch (rule.kind) {
      case 'fixed': return board[rule.point] === rule.pattern;
      case 'same': return board[rule.first] === board[rule.second];
      case 'different': return board[rule.first] !== board[rule.second];
      case 'all': return patterns.every(pattern => POINTS.some(point => board[point] === pattern));
      default: return false;
    }
  }
  function check(order, board, language) {
    const copy = validLanguage(language);
    const complete = Boolean(board && typeof board === 'object' && POINTS.every(point => Object.prototype.hasOwnProperty.call(board, point) && order.patterns.includes(board[point])));
    if (!complete) return freeze({complete: false, valid: false, message: copy.incomplete});
    const valid = [...order.roles.A, ...order.roles.B].every(rule => evaluateRule(rule, board, order.patterns));
    return freeze({complete: true, valid, message: valid ? copy.success : copy.retry});
  }
  return Object.freeze({SCHEMA, POINTS, LEVELS, LANGUAGES, createOrder, getClues, check});
});

/* PH commission generator, v0.7.2. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ChristmasQuestPHR1 = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const POINTS = Object.freeze(['top', 'upperRight', 'lowerRight', 'lowerLeft', 'upperLeft']);
  const LEVELS = Object.freeze(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
  const LANGUAGES = Object.freeze(['en', 'es', 'de', 'fr']);
  const SCHEMA = 2;
  const freeze = obj => { if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) { Object.values(obj).forEach(freeze); Object.freeze(obj); } return obj; };
  const COPY = freeze({
    en: {
      points: ['top point', 'upper-right point', 'lower-right point', 'lower-left point', 'upper-left point'],
      fixed: (a, p) => `Use this pattern on the ${a}: ${p}.`,
      same: (a, b) => `Use the same pattern on the ${a} and the ${b}.`,
      different: (a, b) => `Use different patterns on the ${a} and the ${b}.`,
      all: () => 'Use all three patterns somewhere on the lantern.',
      incomplete: 'Fill all five points before checking the order.',
      retry: 'The lantern is not quite right yet. Compare it with the order.',
      success: 'Your lantern matches the order!',
    },
    es: {
      points: ['punta superior', 'punta superior derecha', 'punta inferior derecha', 'punta inferior izquierda', 'punta superior izquierda'],
      fixed: (a, p) => `Usa este motivo en la ${a}: ${p}.`,
      same: (a, b) => `Usa el mismo motivo en la ${a} y en la ${b}.`,
      different: (a, b) => `Usa motivos distintos en la ${a} y en la ${b}.`,
      all: () => 'Utiliza los tres motivos en algún lugar del farol.',
      incomplete: 'Completa las cinco puntas antes de comprobar el encargo.',
      retry: 'El farol aún no cumple el encargo. Revisa las instrucciones.',
      success: '¡Tu farol cumple el encargo!',
    },
    de: {
      points: ['der oberen Spitze', 'der Spitze oben rechts', 'der Spitze unten rechts', 'der Spitze unten links', 'der Spitze oben links'],
      fixed: (a, p) => `Verwende an ${a} dieses Muster: ${p}.`,
      same: (a, b) => `Verwende an ${a} und an ${b} dasselbe Muster.`,
      different: (a, b) => `Verwende an ${a} und an ${b} unterschiedliche Muster.`,
      all: () => 'Verwende alle drei Muster an der Laterne.',
      incomplete: 'Gestalte alle fünf Spitzen, bevor du den Auftrag überprüfst.',
      retry: 'Die Laterne entspricht noch nicht dem Auftrag. Prüfe die Vorgaben.',
      success: 'Deine Laterne entspricht dem Auftrag!',
    },
    fr: {
      points: ['pointe du haut', 'pointe supérieure droite', 'pointe inférieure droite', 'pointe inférieure gauche', 'pointe supérieure gauche'],
      fixed: (a, p) => `Utilise ce motif sur la ${a} : ${p}.`,
      same: (a, b) => `Utilise le même motif sur la ${a} et sur la ${b}.`,
      different: (a, b) => `Utilise des motifs différents sur la ${a} et sur la ${b}.`,
      all: () => 'Utilise les trois motifs sur la lanterne.',
      incomplete: 'Décore les cinq pointes avant de vérifier la commande.',
      retry: 'La lanterne ne correspond pas encore à la commande. Relis les consignes.',
      success: 'Ta lanterne correspond à la commande !',
    },
  });
  const FORMS = freeze({"en":{"pos":["top point","upper-right point","lower-right point","lower-left point","upper-left point"],"high":["uppermost point","point projecting to the upper right","point projecting to the lower right","point projecting to the lower left","point projecting to the upper left"],"pat":["red paper with small circles","blue-green paper with diagonal lines","golden paper with curved lines"],"highpat":["paper scattered with crimson circles","blue-green sheet marked by parallel diagonal bands","golden sheet traced with undulating lines"],"fixed":["Point {n}: {label}.","Cover point {n} with {label}.","Cover the {a} with {p}.","The {a} should be covered in {p}.","For the {a}, select the {p}.","The {a} is to bear the {p}, rather than either of the other papers."],"same":["Points {n} and {m}: same paper.","Use the same paper on points {n} and {m}.","Use matching paper on the {a} and the {b}.","Make sure the {a} matches the {b}.","The motif on the {a} should mirror that on the {b}.","Whatever paper is chosen for the {a} must also adorn the {b}."],"different":["Points {n} and {m}: different paper.","Use different paper on points {n} and {m}.","The {a} and the {b} need different patterns.","Ensure that the {a} does not repeat the design of the {b}.","The {a} must contrast with the {b} in its choice of paper.","Under no circumstances should the {a} reproduce the motif adorning the {b}."],"notPattern":"The {a} may bear either of the other papers, but must not be covered with the {p}."},"es":{"pos":["punta superior","punta superior derecha","punta inferior derecha","punta inferior izquierda","punta superior izquierda"],"high":["punta situada más arriba","punta que sobresale hacia arriba a la derecha","punta que sobresale hacia abajo a la derecha","punta que sobresale hacia abajo a la izquierda","punta que sobresale hacia arriba a la izquierda"],"pat":["papel rojo con pequeños círculos","papel azul verdoso con líneas diagonales","papel dorado con líneas curvas"],"highpat":["papel salpicado de círculos carmesíes","papel azul verdoso recorrido por bandas diagonales paralelas","papel dorado surcado por líneas ondulantes"],"fixed":["Punta {n}: {label}.","Cubre la punta {n} con este motivo: {label}.","Cubre la {a} con {p}.","La {a} debe quedar cubierta con {p}.","Para la {a}, escoge el {p}.","La {a} deberá revestirse con el {p}, en lugar de cualquiera de los otros papeles."],"same":["Puntas {n} y {m}: mismo papel.","Usa el mismo papel en las puntas {n} y {m}.","Usa el mismo papel en la {a} y en la {b}.","Asegúrate de que la {a} tenga el mismo diseño que la {b}.","El motivo de la {a} ha de reproducir el de la {b}.","Sea cual sea el papel elegido para la {a}, deberá adornar también la {b}."],"different":["Puntas {n} y {m}: papel distinto.","Usa papeles distintos en las puntas {n} y {m}.","La {a} y la {b} necesitan motivos distintos.","Procura que la {a} no repita el diseño de la {b}.","El papel de la {a} ha de contrastar con el de la {b}.","En ningún caso deberá la {a} reproducir el motivo que adorna la {b}."],"notPattern":"La {a} puede llevar cualquiera de los otros papeles, pero no el {p}."},"de":{"pos":["obere Spitze","Spitze oben rechts","Spitze unten rechts","Spitze unten links","Spitze oben links"],"high":["oberste Spitze","nach rechts oben ragende Spitze","nach rechts unten ragende Spitze","nach links unten ragende Spitze","nach links oben ragende Spitze"],"pat":["rotem Papier mit kleinen Kreisen","blaugrünem Papier mit diagonalen Linien","goldfarbenem Papier mit geschwungenen Linien"],"highpat":["von karminroten Kreisen übersätem Papier","blaugrünem Papier mit parallelen diagonalen Bändern","goldfarbenem Papier mit wellenförmig verlaufenden Linien"],"fixed":["Spitze {n}: {label}.","Beklebe Spitze {n} mit diesem Muster: {label}.","Beklebe die {a} mit {p}.","Die {a} soll mit {p} beklebt werden.","Verziere die {a} mit {p}.","Die {a} ist mit {p} zu versehen, nicht mit einem der übrigen Papiere."],"same":["Spitzen {n} und {m}: gleiches Papier.","Verwende an den Spitzen {n} und {m} dasselbe Papier.","Verwende für die {a} und die {b} dasselbe Papier.","Achte darauf, dass die {a} und die {b} übereinstimmen.","Die {a} soll das Motiv der {bgen} aufgreifen.","Welches Papier auch immer die {a} ziert, es muss ebenso die {b} schmücken."],"different":["Spitzen {n} und {m}: verschiedenes Papier.","Verwende an den Spitzen {n} und {m} verschiedenes Papier.","Die {a} und die {b} brauchen verschiedene Muster.","Achte darauf, dass sich die {a} und die {b} im Muster unterscheiden.","Das Papier für die {a} soll sich von dem für die {b} abheben.","Keinesfalls darf das Motiv der {agen} mit dem der {bgen} übereinstimmen."],"notPattern":"Die {a} darf mit einem der übrigen Papiere, jedoch nicht mit {p} versehen werden.","gen":["obersten Spitze","nach rechts oben ragenden Spitze","nach rechts unten ragenden Spitze","nach links unten ragenden Spitze","nach links oben ragenden Spitze"]},"fr":{"pos":["branche du haut","branche supérieure droite","branche inférieure droite","branche inférieure gauche","branche supérieure gauche"],"high":["branche située au sommet","branche qui pointe vers le haut à droite","branche qui pointe vers le bas à droite","branche qui pointe vers le bas à gauche","branche qui pointe vers le haut à gauche"],"pat":["papier rouge orné de petits cercles","papier bleu-vert à lignes diagonales","papier doré à lignes courbes"],"highpat":["papier parsemé de cercles cramoisis","papier bleu-vert parcouru de bandes diagonales parallèles","papier doré sillonné de lignes sinueuses"],"fixed":["Branche {n} : {label}.","Recouvre la branche {n} avec ce motif : {label}.","Recouvre la {a} de {p}.","La {a} doit être recouverte de {p}.","Pour la {a}, choisis le {p}.","La {a} devra être revêtue du {p}, plutôt que de l’un des deux autres papiers."],"same":["Branches {n} et {m} : même papier.","Utilise le même papier sur les branches {n} et {m}.","Utilise le même papier sur la {a} et la {b}.","Veille à ce que la {a} et la {b} aient le même motif.","Le motif de la {a} doit faire écho à celui de la {b}.","Quel que soit le papier retenu pour la {a}, il devra également orner la {b}."],"different":["Branches {n} et {m} : papiers différents.","Utilise des papiers différents sur les branches {n} et {m}.","La {a} et la {b} doivent avoir des motifs différents.","Veille à ce que la {a} ne reprenne pas le motif de la {b}.","Le papier de la {a} doit se distinguer de celui de la {b}.","En aucun cas la {a} ne devra reproduire le motif qui orne la {b}."],"notPattern":"La {a} peut être revêtue de l’un des autres papiers, mais non du {p}."}});
  const validLanguage = language => { if (!LANGUAGES.includes(language)) throw new RangeError('Unsupported language'); return COPY[language]; };
  function rng(seed) {
    let x = 2166136261;
    for (let i = 0; i < seed.length; i++) { x ^= seed.charCodeAt(i); x = Math.imul(x, 16777619); }
    return n => { x += 0x6D2B79F5; let t = x; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) % n; };
  }
  function shuffle(items, next) { const a = [...items]; for (let i = a.length - 1; i > 0; i--) { const j = next(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function createOrder({level, seed, patterns} = {}) {
    if (!LEVELS.includes(level)) throw new RangeError('Unsupported CEFR level');
    if ((typeof seed !== 'string' && !Number.isSafeInteger(seed)) || !String(seed).trim()) throw new TypeError('Nonempty explicit seed required');
    if (!Array.isArray(patterns) || patterns.length !== 3 || patterns.some(p => typeof p !== 'string' || !p.trim()) || new Set(patterns).size !== 3) throw new TypeError('Exactly three distinct pattern IDs required');
    const palette = [...patterns];
    const next = rng(`${SCHEMA}:${level}:${String(seed)}`);
    const shuffled = shuffle(POINTS, next), values = shuffle(palette, next);
    const a = [], b = [];
    const fixed = (point, pattern) => ({kind:'fixed',point,pattern});
    const edge = (kind,first,second) => ({kind,first,second});
    let rules;
    if(level==='A1'||level==='A2'){
      rules=[fixed(shuffled[0],values[0]),fixed(shuffled[1],values[1])];
      if(level==='A2')rules.push(fixed(shuffled[2],values[next(3)]));
    }else if(level==='B1'||level==='B2'){
      // A random path on all five vertices. Each relation is necessary.
      const kinds=shuffle(level==='B1'?['same','different','different']:['same','same','different','different'],next);
      rules=[fixed(shuffled[0],values[0]),...kinds.map((kind,i)=>edge(kind,shuffled[i],shuffled[i+1]))];
    }else{
      // Odd cycle: every edge is essential. C2 adds a meaningful exclusion
      // at the adjacent point, leaving five possible designs, not one answer.
      rules=[fixed(shuffled[0],values[0]),...shuffled.map((point,i)=>edge('different',point,shuffled[(i+1)%5]))];
      if(level==='C2')rules.push({kind:'notPattern',point:shuffled[1],pattern:values[1]});
    }
    shuffle(rules,next).forEach((rule,i)=>(i%2?a:b).push(rule));
    return freeze({schema: SCHEMA, level, seed: String(seed), patterns: palette, roles: {A: a, B: b}});
  }
  function getClues(order, {language, role = 'solo', labels} = {}) {
    const copy = validLanguage(language);
    if (!['solo', 'A', 'B'].includes(role)) throw new RangeError('Unsupported clue role');
    if (!labels || order.patterns.some(p => !Object.prototype.hasOwnProperty.call(labels, p) || typeof labels[p] !== 'string' || !labels[p].trim())) throw new TypeError('Localized labels required for all patterns');
    if (new Set(order.patterns.map(p => labels[p].trim())).size !== 3) throw new TypeError('Pattern labels must be distinct');
    const f=FORMS[language], idx=LEVELS.indexOf(order.level), high=idx>=4;
    const clues=role==='solo'?[...order.roles.A,...order.roles.B]:order.roles[role];
    const point=id=>POINTS.indexOf(id);
    return Object.freeze(clues.map(rule=>{
      const i=point(rule.point||rule.first),k=point(rule.second),pat=['dots','stripes','waves'].indexOf(rule.pattern);
      const template=rule.kind==='notPattern'?f.notPattern:f[rule.kind][idx];
      const vars={a:(high?f.high:f.pos)[i],b:(high?f.high:f.pos)[k],agen:f.gen?.[i],bgen:f.gen?.[k],n:i+1,m:k+1,p:(high?f.highpat:f.pat)[pat],label:labels[rule.pattern]};
      return template.replace(/\{(\w+)\}/g,(_,key)=>vars[key]);
    }));
  }
  function evaluateRule(rule, board, patterns) {
    switch (rule.kind) {
      case 'fixed': return board[rule.point] === rule.pattern;
      case 'notPattern': return board[rule.point] !== rule.pattern;
      case 'same': return board[rule.first] === board[rule.second];
      case 'different': return board[rule.first] !== board[rule.second];
      case 'all': return patterns.every(pattern => POINTS.some(point => board[point] === pattern));
      default: return false;
    }
  }
  function check(order, board, language) {
    const copy = validLanguage(language);
    const complete = Boolean(board && typeof board === 'object' && POINTS.every(point => Object.prototype.hasOwnProperty.call(board, point) && order.patterns.includes(board[point])));
    if (!complete) return freeze({complete: false, valid: false, message: copy.incomplete});
    const valid = [...order.roles.A, ...order.roles.B].every(rule => evaluateRule(rule, board, order.patterns));
    return freeze({complete: true, valid, message: valid ? copy.success : copy.retry});
  }
  return Object.freeze({SCHEMA, POINTS, LEVELS, LANGUAGES, createOrder, getClues, check, evaluateRule});
});

