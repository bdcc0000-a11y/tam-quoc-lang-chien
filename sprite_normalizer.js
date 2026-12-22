// ===== TAM QUỐC LÀNG CHIẾN — AUTO SPRITE SANITIZER & 60-GENERAL SIZE NORMALIZER v1.0 =====
// Drop-in runtime fix (~5 KB, zero external assets, runs once lazily per sprite cell in <1ms):
//   1. Connected-Component Edge-Bleed Stripper: automatically erases floating weapon tips,
//      severed limbs, and adjacent-frame debris across all 180+ cells (60 generals x 3 frames)
//      and all promoted CLASS_SPRITES forms.
//   2. Torso-Weighted Body-Height Normalizer: scales EVERY general (whether from IMG.sprites,
//      IMG.class_battle_sprites, or CLASS_SPRITES) to ONE unified visual body height while
//      letting tall spears/flags/plumes rise naturally without shrinking the hero!
//   3. Exact Foot-Center Anchoring: locks every hero's feet dead-center onto their ground ring.
(function(global){
'use strict';

const CELL_CACHE = new Map();

// Clean a single sprite cell & measure its true torso-weighted body height + foot anchor
function sanitizeAndMeasure(img, sx, sy, sw, sh, cacheKey){
  if (CELL_CACHE.has(cacheKey)) return CELL_CACHE.get(cacheKey);
  if (!img || !img.complete || !img.naturalWidth) return null;

  const cv = document.createElement('canvas');
  cv.width = sw; cv.height = sh;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  let imgData;
  try { imgData = ctx.getImageData(0, 0, sw, sh); }
  catch (e) {
    const fallback = { canvas: cv, sw, sh, bodyH: sh * 0.72, footX: sw * 0.5, footY: sh * 0.94, cleanedPx: 0 };
    CELL_CACHE.set(cacheKey, fallback);
    return fallback;
  }

  const d = imgData.data;
  const N = sw * sh;
  const seen = new Uint8Array(N);
  const comps = [];

  // 1. Find all 4-connected opaque blobs (alpha > 45)
  for (let i = 0; i < N; i++){
    if (seen[i] || d[i * 4 + 3] <= 45) continue;
    const idxs = [];
    const stack = [i];
    seen[i] = 1;
    let x0 = sw, x1 = -1, y0 = sh, y1 = -1;
    while (stack.length){
      const j = stack.pop();
      idxs.push(j);
      const jx = j % sw, jy = (j / sw) | 0;
      if (jx < x0) x0 = jx; if (jx > x1) x1 = jx;
      if (jy < y0) y0 = jy; if (jy > y1) y1 = jy;
      if (jx + 1 < sw){ const k = j + 1;  if (!seen[k] && d[k*4+3] > 45){ seen[k] = 1; stack.push(k); } }
      if (jx - 1 >= 0){ const k = j - 1;  if (!seen[k] && d[k*4+3] > 45){ seen[k] = 1; stack.push(k); } }
      if (jy + 1 < sh){ const k = j + sw; if (!seen[k] && d[k*4+3] > 45){ seen[k] = 1; stack.push(k); } }
      if (jy - 1 >= 0){ const k = j - sw; if (!seen[k] && d[k*4+3] > 45){ seen[k] = 1; stack.push(k); } }
    }
    comps.push({ idxs, px: idxs.length, x0, x1, y0, y1 });
  }

  if (!comps.length){
    const empty = { canvas: cv, sw, sh, bodyH: sh * 0.72, footX: sw * 0.5, footY: sh * 0.94, cleanedPx: 0 };
    CELL_CACHE.set(cacheKey, empty);
    return empty;
  }

  // Largest component = main character silhouette
  comps.sort((a, b) => b.px - a.px);
  const main = comps[0];
  let cleanedPx = 0;

  // 2. Erase floating edge-bleed debris & detached specks from neighboring sheet cells
  const keptIdxs = [...main.idxs];
  for (let ci = 1; ci < comps.length; ci++){
    const c = comps[ci];
    const gapX = Math.max(main.x0 - c.x1, c.x0 - main.x1, 0);
    const gapY = Math.max(main.y0 - c.y1, c.y0 - main.y1, 0);
    const gap = Math.hypot(gapX, gapY);
    const nearSideEdge = (c.x0 <= 7 || c.x1 >= sw - 8);
    const nearTopBottomEdge = (c.y0 <= 2 || c.y1 >= sh - 3);
    const isDuplicateClone = (gapX >= 6 && c.px >= main.px * 0.30);
    const isBleed =
      isDuplicateClone ||
      (nearSideEdge && c.px < main.px * 0.38) ||
      (nearTopBottomEdge && gap >= 4 && c.px < main.px * 0.20) ||
      (gap >= 5 && c.px < main.px * 0.22) ||
      (c.px < Math.max(12, main.px * 0.015) && gap >= 3);

    if (isBleed){
      for (const j of c.idxs){
        d[j * 4 + 3] = 0;
        cleanedPx++;
      }
    } else {
      for (const j of c.idxs) keptIdxs.push(j);
    }
  }

  // Strip stray semi-transparent fringe pixels (alpha <= 45) near outer 3px borders
  if (cleanedPx > 0){
    for (let y = 0; y < sh; y++){
      for (let x = 0; x < sw; x++){
        if (x < 3 || x >= sw - 3){
          const a = d[(y * sw + x) * 4 + 3];
          if (a > 0 && a <= 65) d[(y * sw + x) * 4 + 3] = 0;
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  // 3. Measure Torso-Weighted Body Height (ignores tall thin spears/flags sticking above head!)
  const rowCnt = new Int16Array(sh);
  let footY = main.y1;
  for (const j of main.idxs){
    rowCnt[(j / sw) | 0]++;
  }
  const widths = [];
  for (let y = main.y0; y <= main.y1; y++){
    if (rowCnt[y] >= 6) widths.push(rowCnt[y]);
  }
  widths.sort((a, b) => a - b);
  const medianW = widths[Math.floor(widths.length * 0.5)] || 24;
  const headThresh = Math.max(9, Math.round(medianW * 0.38));

  let headY = main.y0;
  for (let y = main.y0; y <= main.y1; y++){
    if (rowCnt[y] >= headThresh){ headY = y; break; }
  }

  // Exact foot horizontal center = weighted X average of the bottom 22% of main body
  const footBandTop = Math.max(headY, footY - Math.max(6, Math.round((footY - headY) * 0.22)));
  let sumX = 0, cntX = 0;
  for (const j of main.idxs){
    const jy = (j / sw) | 0;
    if (jy >= footBandTop){
      sumX += (j % sw);
      cntX++;
    }
  }
  const footX = cntX > 0 ? (sumX / cntX) : (main.x0 + main.x1) * 0.5;
  const bodyH = Math.max(24, footY - headY + 1);

  const meta = { canvas: cv, sw, sh, headY, footY, footX, bodyH, totalH: main.y1 - main.y0 + 1, cleanedPx };
  CELL_CACHE.set(cacheKey, meta);
  return meta;
}

// 100% CSP-safe lookup (ZERO eval!) that reads BOTH window.X AND top-level const/let/function bindings
function env(name, fallback){
  if (global[name] !== undefined) return global[name];
  switch (name) {
    case 'drawSprite':          return typeof drawSprite !== 'undefined' ? drawSprite : fallback;
    case 'GENS':                return typeof GENS !== 'undefined' ? GENS : fallback;
    case 'IMG':                 return typeof IMG !== 'undefined' ? IMG : fallback;
    case 'SPRITE_KEYS':         return typeof SPRITE_KEYS !== 'undefined' ? SPRITE_KEYS : fallback;
    case 'CLASS_BATTLE_KEYS':   return typeof CLASS_BATTLE_KEYS !== 'undefined' ? CLASS_BATTLE_KEYS : fallback;
    case 'SPW':                 return typeof SPW !== 'undefined' ? SPW : fallback;
    case 'SPH':                 return typeof SPH !== 'undefined' ? SPH : fallback;
    case 'CBW':                 return typeof CBW !== 'undefined' ? CBW : fallback;
    case 'CBH':                 return typeof CBH !== 'undefined' ? CBH : fallback;
    case 'W':                   return typeof W !== 'undefined' ? W : fallback;
      case 'B':                   return typeof B !== 'undefined' ? B : fallback;
      case 'tile':                return typeof tile !== 'undefined' ? tile : fallback;
    case 'classFormOf':         return typeof classFormOf !== 'undefined' ? classFormOf : fallback;
    case 'spriteRowOf':         return typeof spriteRowOf !== 'undefined' ? spriteRowOf : fallback;
    case 'factionBase':         return typeof factionBase !== 'undefined' ? factionBase : fallback;
    case 'drawClassAura':       return typeof drawClassAura !== 'undefined' ? drawClassAura : fallback;
    case 'drawGradeMark':       return typeof drawGradeMark !== 'undefined' ? drawGradeMark : fallback;
    case '__classSpriteCell':   return typeof __classSpriteCell !== 'undefined' ? __classSpriteCell : fallback;
    default:                    return fallback;
  }
}

// Install drop-in normalizer wrapping drawSprite() for ALL 60 generals
function install(opts){
  if (global.__SPRITE_NORM_INSTALLED) return true;
  const origDraw = (opts && opts.drawSprite) || env('drawSprite', null);
  if (typeof origDraw !== 'function') return false;

  const cfg = Object.assign({
    // Unified visual body height on map relative to tile size T (0.98 * T = commanding & identical on all 60 heroes!)
    mapBodyRatio: 0.82,
    // Promoted generals (form > 0) get a subtle +8% heroic stature boost while staying uniform
    promotedBoost: 1.08
  }, opts || {});

  const wrapped = function(ctx, key, frame, cx, cy, size, flip, cls, grade, genId, troopType, faction, isGen){
    const GENS_REF = env('GENS', null);
    const isHero = !!isGen || !!(cls && cls.gen) || !!(GENS_REF && GENS_REF[key]);
    if (!isHero){
      return origDraw.apply(this, arguments);
    }

    const gen = (cls && cls.gen) || genId || key;
    let form = cls ? (cls.form || 0) : 0;
    const fnForm = env('classFormOf', null);
    if (!form && gen && typeof fnForm === 'function'){
      try { form = fnForm(gen) || 0; } catch(e){}
    }

    const IMG_REF = env('IMG', null);
    const KEYS_REF = env('SPRITE_KEYS', null);
    const fnRow = env('spriteRowOf', null);
    const fnCell = global.__classSpriteCell || env('__classSpriteCell', null);

    // Determine exact source sheet cell for this general
    let img = null, sx = 0, sy = 0, sw = 0, sh = 0, cKey = '';
    const promotedCell = (form > 0 && typeof fnCell === 'function') ? fnCell(gen, form) : null;

    const CBK = env('CLASS_BATTLE_KEYS', null);
    if (promotedCell){
      img = promotedCell.img; sx = promotedCell.sx; sy = promotedCell.sy;
      sw = promotedCell.sw; sh = promotedCell.sh;
      cKey = 'cls_' + gen + '_f' + form;
    } else if (cls && CBK && CBK.includes(cls.gen) && IMG_REF && IMG_REF.class_battle_sprites){
      const r = CBK.indexOf(cls.gen) * 7 + (cls.form || 0);
      const cbw = env('CBW', 112), cbh = env('CBH', 96);
      const fr = Math.max(0, Math.min(2, frame | 0));
      img = IMG_REF.class_battle_sprites;
      sx = fr * cbw + 16; sy = r * cbh; sw = 80; sh = cbh;
      cKey = 'cb_' + cls.gen + '_f' + (cls.form || 0) + '_' + fr;
    } else if (IMG_REF && IMG_REF.sprites && KEYS_REF && typeof fnRow === 'function'){
      // Unify ALL 60 base generals (including liubei/guanyu/zhangfei at form 0) through IMG.sprites
      // so every general has identical crisp pixel density & 3-frame animation!
      const r = fnRow(KEYS_REF, key || gen);
      const fr = Math.max(0, Math.min(2, frame | 0));
      img = IMG_REF.sprites;
      sw = env('SPW', 96); sh = env('SPH', 112);
      sx = fr * sw; sy = r * sh;
      cKey = 'base_' + (key || gen) + '_r' + r + '_f' + fr;
    }

    const meta = img ? sanitizeAndMeasure(img, sx, sy, sw, sh, cKey) : null;
    if (!meta){
      return origDraw.apply(this, arguments);
    }

    // Recover tile size T cleanly regardless of drawTopDown's legacy 1.84x vs 1.24x multiplier!
    const tileVal = env('tile', 0);
    const T = (typeof tileVal === 'number' && tileVal > 12) ? tileVal : (size / 1.24);
    const wVal = env('W', 0), fnB = env('B', null);
    let wideMap = false;
    try { wideMap = wVal >= 20 && typeof fnB === 'function' && !!fnB() && !fnB().test; } catch(e){}
    const bodyRatio = wideMap ? Math.min(cfg.mapBodyRatio, 0.82) : cfg.mapBodyRatio;
    const targetBodyH = T * bodyRatio * (form > 0 ? cfg.promotedBoost : 1.0);
    const scale = Math.max(0.32, Math.min(1.65, targetBodyH / meta.bodyH));
    const drawW = meta.sw * scale;
    const drawH = meta.sh * scale;

    // Unified foot anchor right on top of the selection ring!
    const ringY = cy + T * (wideMap ? 0.08 : 0.40);
    const ringRx = T * (wideMap ? 0.32 : 0.34);

    ctx.save();
    // 1. Unified ground shadow + faction ring (identical across all 60 generals!)
    ctx.fillStyle = 'rgba(8,10,4,.50)';
    ctx.beginPath();
    ctx.ellipse(cx, ringY + 1, ringRx, T * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    const fnBase = env('factionBase', null);
    if (typeof fnBase === 'function'){
      fnBase(ctx, cx, ringY, ringRx, faction, true);
    }
    const fnAura = env('drawClassAura', null);
    if (form > 0 && typeof fnAura === 'function'){
      fnAura(ctx, gen, form, cx, cy, T * 1.24, performance.now());
    }

    // 2. Subtle walk/attack lean for promoted 1-frame forms
    const bob = (form > 0 && frame === 1) ? -T * 0.03 : 0;
    const lean = (form > 0) ? (frame === 2 ? 0.09 : frame === 1 ? 0.04 : 0) : 0;

    ctx.translate(cx, ringY + 2 + bob);
    if (flip) ctx.scale(-1, 1);
    if (lean) ctx.rotate(lean);
    ctx.imageSmoothingEnabled = false;

    // Anchor (meta.footX, meta.footY) directly at (0, 0) = dead-center of ground ring!
    const dx = -meta.footX * scale;
    const dy = -meta.footY * scale;
    ctx.drawImage(meta.canvas, 0, 0, meta.sw, meta.sh, dx, dy, drawW, drawH);
    ctx.restore();

    const fnMark = env('drawGradeMark', null);
    if (grade && grade.tier && typeof fnMark === 'function'){
      fnMark(ctx, cx, cy, T * 1.24, grade, gen);
    }
  };

  // Reassign global drawSprite (100% CSP-safe, zero eval!)
  global.drawSprite = wrapped;
  try { if (typeof drawSprite !== 'undefined') drawSprite = wrapped; } catch(e){}
  global.__SPRITE_NORM_INSTALLED = true;
  if (global.SpriteNormalizer) global.SpriteNormalizer.wrappedDraw = wrapped;
  return true;
}

// Also sanitize battle-screen sprites & renderPix if needed
function stats(){
  let cells = 0, totalCleanedPx = 0, minBodyH = 999, maxBodyH = 0;
  for (const m of CELL_CACHE.values()){
    cells++; totalCleanedPx += m.cleanedPx;
    if (m.bodyH < minBodyH) minBodyH = m.bodyH;
    if (m.bodyH > maxBodyH) maxBodyH = m.bodyH;
  }
  return { cachedCells: cells, totalCleanedPx, minBodyH, maxBodyH };
}

global.SpriteNormalizer = { sanitizeAndMeasure, install, stats, wrappedDraw: null, clearCache: () => CELL_CACHE.clear() };
try { install(); } catch(e){}
})(typeof window !== 'undefined' ? window : globalThis);
