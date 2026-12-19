/**
 * MapChunkRenderer.js — Plug-and-Play 100x100 Hand-Painted Tactical Map Engine
 * ----------------------------------------------------------------------------
 * - 16x16 Chunk Streaming + LRU Cache (an toan 100% GPU mobile, khong vo hinh)
 * - Continuous World-Space Domain-Warped Field Splatting (duong dat & song muot, 0 vet noi Chunk)
 * - Viewport Frustum Culling + Y-Sorting cho 8 Prop PNG tach nen & Units
 *
 * Terrain IDs trong `terrainGrid` (Uint8Array do dai mapWidth * mapHeight):
 *   0 = Co thu (Autumn Grass)
 *   1 = Nen rung reu (Forest Floor)
 *   2 = Duong dat vang (Ochre Dirt Road)
 *   3 = Song sau (Deep River)
 *   4 = Doi da (Rocky Highland)
 *
 * Prop types hop le:
 *   'pine' | 'maple' | 'mountain' | 'rocks' | 'cottage' | 'tent' | 'bridge' | 'watchtower'
 */

class MapChunkRenderer {
  constructor(options = {}) {
    this.mapW = options.mapWidth || 100;
    this.mapH = options.mapHeight || 100;
    this.tileSize = options.tileSize || 48;
    this.chunkTiles = options.chunkTiles || 16;
    this.chunkPx = this.chunkTiles * this.tileSize;
    this.chunksX = Math.ceil(this.mapW / this.chunkTiles);
    this.chunksY = Math.ceil(this.mapH / this.chunkTiles);
    this.maxCached = options.maxCachedChunks || 16;
    this.assetBasePath = options.assetBasePath || 'assets/map/';
    this.assetSources = options.assetSources || (typeof window !== 'undefined' ? window.MAP_ASSET_URIS : null);

    this.terrain = options.terrainGrid || new Uint8Array(this.mapW * this.mapH);
    this.props = (options.props || []).map(p => this._normalizeProp(p));

    this.images = {};
    this.ready = false;
    this.grassPattern = null;
    this.cache = new Map();
    this.useTick = 0;
  }

  _normalizeProp(p) {
    const T = this.tileSize;
    return {
      type: p.type,
      wx: p.wx !== undefined ? p.wx : ((p.tx || 0) + 0.5) * T,
      wy: p.wy !== undefined ? p.wy : ((p.ty || 0) + (p.type === 'bridge' ? 0.72 : 0.85)) * T,
      scale: p.scale || 1.0,
      flipX: !!p.flipX,
      zBias: p.zBias !== undefined ? p.zBias : (p.type === 'bridge' ? -80 : 0),
    };
  }

  setMapData(terrainGrid, props = []) {
    this.terrain = terrainGrid;
    this.props = props.map(p => this._normalizeProp(p));
    this.clearCache();
  }

  clearCache() {
    for (const entry of this.cache.values()) {
      entry.canvas.width = 1;
      entry.canvas.height = 1;
    }
    this.cache.clear();
  }

  loadAssets() {
    const keys = [
      ['grass', 'grass.jpg'],
      ['pine', 'pine.png'],
      ['maple', 'maple.png'],
      ['mountain', 'mountain.png'],
      ['rocks', 'rocks.png'],
      ['cottage', 'cottage.png'],
      ['tent', 'tent.png'],
      ['bridge', 'bridge.png'],
      ['watchtower', 'watchtower.png'],
    ];

    return Promise.all(keys.map(([key, filename]) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => { this.images[key] = img; resolve(); };
      img.onerror = (err) => reject(new Error(`Khong tai duoc asset map "${key}": ${img.src}`));
      img.src = (this.assetSources && this.assetSources[key])
        ? this.assetSources[key]
        : (this.assetBasePath + filename);
    }))).then(() => {
      this.ready = true;
      return this;
    });
  }

  // --- World-Space Noise (khop 100% qua bien giua 2 Chunk) ---
  _hash(ix, iy, seed) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  _noise(x, y, seed) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = this._hash(ix, iy, seed);
    const b = this._hash(ix + 1, iy, seed);
    const c = this._hash(ix, iy + 1, seed);
    const d = this._hash(ix + 1, iy + 1, seed);
    return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy;
  }

  _smoothstep(e0, e1, v) {
    const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  _sampleTerrain(tx, ty) {
    const x = tx < 0 ? 0 : (tx >= this.mapW ? this.mapW - 1 : tx);
    const y = ty < 0 ? 0 : (ty >= this.mapH ? this.mapH - 1 : ty);
    return this.terrain[y * this.mapW + x] || 0;
  }

  _getChunk(cx, cy) {
    const key = `${cx},${cy}`;
    const cached = this.cache.get(key);
    if (cached) {
      cached.lastUsed = ++this.useTick;
      return cached.canvas;
    }
    if (this.cache.size >= this.maxCached) {
      let oldestKey = null, oldestTick = Infinity;
      for (const [k, v] of this.cache.entries()) {
        if (v.lastUsed < oldestTick) { oldestTick = v.lastUsed; oldestKey = k; }
      }
      if (oldestKey) {
        const old = this.cache.get(oldestKey);
        old.canvas.width = 1;
        old.canvas.height = 1;
        this.cache.delete(oldestKey);
      }
    }
    const canvas = this._bakeChunk(cx, cy);
    this.cache.set(key, { canvas, lastUsed: ++this.useTick });
    return canvas;
  }

  _bakeChunk(cx, cy) {
    const c = document.createElement('canvas');
    c.width = this.chunkPx;
    c.height = this.chunkPx;
    const g = c.getContext('2d');
    if (!this.grassPattern && this.images.grass) {
      this.grassPattern = g.createPattern(this.images.grass, 'repeat');
    }

    const worldX0 = cx * this.chunkPx;
    const worldY0 = cy * this.chunkPx;
    const T = this.tileSize;

    // 1. Seamless hand-painted autumn grass aligned in world space
    if (this.grassPattern) {
      g.save();
      g.translate(-worldX0, -worldY0);
      g.fillStyle = this.grassPattern;
      g.fillRect(worldX0, worldY0, this.chunkPx, this.chunkPx);
      g.restore();
    } else {
      g.fillStyle = '#6D682C';
      g.fillRect(0, 0, this.chunkPx, this.chunkPx);
    }

    // 2. Continuous Bilinear Domain-Warped Field Splatting (Roads, River, Moss, Rocks, Sunlight)
    const S = 2;
    const fw = Math.ceil(this.chunkPx / S);
    const fh = Math.ceil(this.chunkPx / S);
    const field = document.createElement('canvas');
    field.width = fw;
    field.height = fh;
    const fctx = field.getContext('2d');
    const imgData = fctx.createImageData(fw, fh);
    const data = imgData.data;

    let ptr = 0;
    for (let py = 0; py < fh; py++) {
      const gyBase = (worldY0 + (py + 0.5) * S) / T - 0.5;
      for (let px = 0; px < fw; px++) {
        const gxBase = (worldX0 + (px + 0.5) * S) / T - 0.5;

        const nMacro = this._noise(gxBase * 0.16, gyBase * 0.16, 303);
        const nMid = this._noise(gxBase * 0.95, gyBase * 0.95, 711);
        const nFine = this._noise(gxBase * 2.75 + 4.3, gyBase * 2.75 - 2.1, 887);
        const warpX = (nMid - 0.5) * 0.42 + (nFine - 0.5) * 0.18;
        const warpY = (this._noise(gxBase * 0.95 + 17.2, gyBase * 0.95 - 9.4, 719) - 0.5) * 0.42 + (nFine - 0.5) * 0.18;

        const gx = gxBase + warpX, gy = gyBase + warpY;
        const x0 = Math.floor(gx), y0 = Math.floor(gy);
        const fx = gx - x0, fy = gy - y0;
        const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);

        const t00 = this._sampleTerrain(x0, y0);
        const t10 = this._sampleTerrain(x0 + 1, y0);
        const t01 = this._sampleTerrain(x0, y0 + 1);
        const t11 = this._sampleTerrain(x0 + 1, y0 + 1);

        const w00 = (1 - ux) * (1 - uy), w10 = ux * (1 - uy), w01 = (1 - ux) * uy, w11 = ux * uy;
        let wForest = 0, wRoad = 0, wWater = 0, wRock = 0;
        if (t00 === 1) wForest += w00; else if (t00 === 2) wRoad += w00; else if (t00 === 3) wWater += w00; else if (t00 === 4) wRock += w00;
        if (t10 === 1) wForest += w10; else if (t10 === 2) wRoad += w10; else if (t10 === 3) wWater += w10; else if (t10 === 4) wRock += w10;
        if (t01 === 1) wForest += w01; else if (t01 === 2) wRoad += w01; else if (t01 === 3) wWater += w01; else if (t01 === 4) wRock += w01;
        if (t11 === 1) wForest += w11; else if (t11 === 2) wRoad += w11; else if (t11 === 3) wWater += w11; else if (t11 === 4) wRock += w11;

        let r = 0, gr = 0, b = 0, a = 0;

        if (nMacro > 0.56) { r = 255; gr = 205; b = 78; a = (nMacro - 0.56) * 0.42; }
        else if (nMacro < 0.44) { r = 18; gr = 28; b = 15; a = (0.44 - nMacro) * 0.65; }

        if (wForest > 0.15) {
          const fa = this._smoothstep(0.15, 0.72, wForest) * 0.50;
          r = r * (1 - fa) + (30 + nFine * 16) * fa;
          gr = gr * (1 - fa) + (44 + nFine * 18) * fa;
          b = b * (1 - fa) + (18 + nFine * 10) * fa;
          a = Math.min(1, a + fa * (1 - a));
        }

        if (wRock > 0.18) {
          const ra = this._smoothstep(0.18, 0.72, wRock) * 0.58;
          r = r * (1 - ra) + (86 + nFine * 36) * ra;
          gr = gr * (1 - ra) + (76 + nFine * 30) * ra;
          b = b * (1 - ra) + (58 + nFine * 22) * ra;
          a = Math.min(1, a + ra * (1 - a));
        }

        const roadVal = wRoad + (nFine - 0.5) * 0.16;
        if (roadVal > 0.24) {
          const edgeA = this._smoothstep(0.24, 0.56, roadVal) * 0.88;
          const center = this._smoothstep(0.54, 0.88, roadVal);
          const grain = (nFine - 0.5) * 34 + (nMid - 0.5) * 20;
          r = Math.min(255, Math.max(0, 174 + center * 54 + grain));
          gr = Math.min(255, Math.max(0, 120 + center * 50 + grain * 0.8));
          b = Math.min(255, Math.max(0, 48 + center * 28 + grain * 0.4));
          a = edgeA;
        }

        const waterVal = wWater + (nFine - 0.5) * 0.12;
        if (waterVal > 0.22) {
          if (waterVal < 0.44) {
            const bankA = this._smoothstep(0.22, 0.42, waterVal) * 0.82;
            const grain = (nFine - 0.5) * 28;
            r = 128 + grain; gr = 112 + grain * 0.85; b = 72 + grain * 0.6; a = bankA;
          } else {
            const depth = this._smoothstep(0.44, 0.85, waterVal);
            const waterA = this._smoothstep(0.41, 0.51, waterVal) * 0.96;
            const ripple = this._noise(gxBase * 1.4, gyBase * 6.8, 919);
            const sheen = ripple > 0.66 ? (ripple - 0.66) * 145 : 0;
            const foam = (1 - depth) * (nFine > 0.52 ? 55 : 18);
            r = Math.min(255, 58 * (1 - depth) + 18 * depth + sheen * 0.7 + foam);
            gr = Math.min(255, 118 * (1 - depth) + 64 * depth + sheen * 0.95 + foam);
            b = Math.min(255, 122 * (1 - depth) + 92 * depth + sheen + foam * 0.8);
            a = waterA;
          }
        }

        data[ptr++] = r; data[ptr++] = gr; data[ptr++] = b; data[ptr++] = Math.round(a * 255);
      }
    }

    fctx.putImageData(imgData, 0, 0);
    g.drawImage(field, 0, 0, this.chunkPx, this.chunkPx);
    return c;
  }

  /**
   * Ve toan bo nen dia hinh + song chuyen dong + luoi chien thuat (da cat theo khung nhin Camera)
   * Goi SAU KHI da transform camera len `ctx`.
   */
  drawTerrain(ctx, camLeft, camTop, camRight, camBottom, timeSec = 0, opts = {}) {
    if (!this.ready) return;
    const minCx = Math.max(0, Math.floor(camLeft / this.chunkPx));
    const maxCx = Math.min(this.chunksX - 1, Math.floor(camRight / this.chunkPx));
    const minCy = Math.max(0, Math.floor(camTop / this.chunkPx));
    const maxCy = Math.min(this.chunksY - 1, Math.floor(camBottom / this.chunkPx));

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        ctx.drawImage(this._getChunk(cx, cy), cx * this.chunkPx, cy * this.chunkPx);
      }
    }

    const T = this.tileSize;
    const minTx = Math.max(0, Math.floor(camLeft / T));
    const maxTx = Math.min(this.mapW - 1, Math.ceil(camRight / T));
    const minTy = Math.max(0, Math.floor(camTop / T));
    const maxTy = Math.min(this.mapH - 1, Math.ceil(camBottom / T));

    // Animated water shimmer
    ctx.fillStyle = 'rgba(195, 240, 248, 0.22)';
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (this.terrain[ty * this.mapW + tx] !== 3) continue;
        const drift = ((timeSec * 14 + this._hash(tx, ty, 701) * 48) % 36) - 18;
        ctx.fillRect(tx * T + 12 + drift * 0.6, ty * T + 18 + Math.sin(timeSec * 2 + tx) * 4, 12, 2);
      }
    }

    // Optional tactical grid
    if (opts.showGrid !== false) {
      ctx.strokeStyle = opts.gridColor || 'rgba(255, 240, 196, 0.20)';
      ctx.lineWidth = opts.gridLineWidth || 1;
      ctx.beginPath();
      for (let tx = minTx; tx <= maxTx + 1; tx++) {
        ctx.moveTo(tx * T, minTy * T);
        ctx.lineTo(tx * T, (maxTy + 1) * T);
      }
      for (let ty = minTy; ty <= maxTy + 1; ty++) {
        ctx.moveTo(minTx * T, ty * T);
        ctx.lineTo((maxTx + 1) * T, ty * T);
      }
      ctx.stroke();
    }
  }

  /**
   * Ve toan bo Props (cay, nui, nha, leu, cau) + Units cua game theo dung thu tu chieu sau Y-Sort
   * `units`: mang doi tuong co thuoc tinh `{ wy }` (toa do Y chan de trong world)
   * `drawUnitFn(ctx, unit)`: ham ve tuong/linh co san cua game
   */
  drawPropsAndUnits(ctx, camLeft, camTop, camRight, camBottom, units = [], drawUnitFn = null) {
    if (!this.ready) return;
    const margin = 170;
    const list = [];

    for (let i = 0; i < this.props.length; i++) {
      const p = this.props[i];
      if (p.wx < camLeft - margin || p.wx > camRight + margin || p.wy < camTop - margin || p.wy > camBottom + margin) continue;
      list.push({ kind: 'prop', y: p.wy + p.zBias, obj: p });
    }
    if (drawUnitFn) {
      for (let i = 0; i < units.length; i++) {
        const u = units[i];
        const uy = u.wy !== undefined ? u.wy : ((u.ty || 0) + 0.7) * this.tileSize;
        const ux = u.wx !== undefined ? u.wx : ((u.tx || 0) + 0.5) * this.tileSize;
        if (ux < camLeft - 80 || ux > camRight + 80 || uy < camTop - 80 || uy > camBottom + 80) continue;
        list.push({ kind: 'unit', y: uy, obj: u });
      }
    }

    list.sort((a, b) => a.y - b.y);

    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (item.kind === 'prop') {
        const p = item.obj;
        const spr = this.images[p.type];
        if (!spr) continue;
        const dw = spr.width * 0.72 * p.scale;
        const dh = spr.height * 0.72 * p.scale;

        if (p.type !== 'bridge') {
          ctx.fillStyle = (p.type === 'mountain' || p.type === 'rocks')
            ? 'rgba(28, 22, 12, 0.45)'
            : 'rgba(18, 16, 8, 0.36)';
          ctx.beginPath();
          ctx.ellipse(p.wx + dw * 0.08, p.wy - dh * 0.07, dw * 0.44, dh * 0.16, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        ctx.translate(p.wx, p.wy);
        if (p.flipX) ctx.scale(-1, 1);
        ctx.drawImage(spr, -dw * 0.5, -dh * 0.92, dw, dh);
        ctx.restore();
      } else {
        drawUnitFn(ctx, item.obj);
      }
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = MapChunkRenderer;
} else if (typeof window !== 'undefined') {
  window.MapChunkRenderer = MapChunkRenderer;
}
