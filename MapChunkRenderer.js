/**
 * MapChunkRenderer.js v2.0 — Plug-and-Play 100x100 Three Kingdoms Tactical Map Engine
 * ----------------------------------------------------------------------------------
 * Tuong thich 100% nguoc voi v1.0, nang cap them cho tron bo 10 Chuong + 3 Nhanh Ket:
 *  - 25 Assets son dau tach nen (1 nen co + 24 Prop: Pack 1 + Pack 2 + Pack 3)
 *  - Terrain 0..5: 0=Co thu, 1=Rung reu, 2=Duong dat, 3=Song sau, 4=Doi da, 5=San da thanh co (MOI!)
 *  - 4 Che do Khong Khi (`theme`): 'autumn' | 'mountain' | 'night_raid' | 'city_siege' (MOI!)
 *  - Anh sang duoc & lua chay bap bung dong quanh `torch_post` & `brazier_fire` trong dem / hoa cong!
 *  - Cau go & cau da tu keo khit 2 bo song; Thuyen/Xich/Cau tu dong ve duoi chan linh; Lua chay ve tren!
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
    this.theme = options.theme || 'autumn'; // 'autumn' | 'mountain' | 'night_raid' | 'city_siege'

    this.terrain = options.terrainGrid || new Uint8Array(this.mapW * this.mapH);
    this.props = (options.props || []).map(p => this._normalizeProp(p));

    this.images = {};
    this.ready = false;
    this.grassPattern = null;
    this.cache = new Map();
    this.useTick = 0;

    // Smart per-prop rendering defaults (v2.1: Orthogonal 0/90-deg Castle Kit + clean shadows!)
    this._propSpecs = {
      // Pack 1
      pine:            { baseScale: 0.66, scaleY: 1.00, zBias: 0,   shadow: 0.22, anchorY: 0.92 },
      maple:           { baseScale: 0.66, scaleY: 1.00, zBias: 0,   shadow: 0.22, anchorY: 0.92 },
      mountain:        { baseScale: 0.72, scaleY: 1.00, zBias: 0,   shadow: 0.24, anchorY: 0.90 },
      rocks:           { baseScale: 0.62, scaleY: 1.00, zBias: 0,   shadow: 0.22, anchorY: 0.90 },
      cottage:         { baseScale: 0.58, scaleY: 1.00, zBias: 0,   shadow: 0.00, anchorY: 0.90 },
      tent:            { baseScale: 0.66, scaleY: 1.00, zBias: 0,   shadow: 0.22, anchorY: 0.90 },
      bridge:          { baseScale: 0.76, scaleY: 1.24, zBias: -90, shadow: 0.00, anchorY: 0.56 },
      watchtower:      { baseScale: 0.68, scaleY: 1.00, zBias: 0,   shadow: 0.22, anchorY: 0.92 },
      // Pack 2 (Orthogonal 0°/90° Fortress, Peach, Granary, Fire, Straight Stone Bridge)
      peach_tree:      { baseScale: 0.68, scaleY: 1.00, zBias: 0,   shadow: 0.20, anchorY: 0.90 },
      boulder_trap:    { baseScale: 0.64, scaleY: 1.00, zBias: 0,   shadow: 0.22, anchorY: 0.90 },
      fortress_gate:   { baseScale: 0.76, scaleY: 1.00, zBias: 6,   shadow: 0.00, anchorY: 0.94 },
      castle_wall:     { baseScale: 0.66, scaleY: 1.00, zBias: 0,   shadow: 0.00, anchorY: 0.94 },
      castle_wall_v:   { baseScale: 0.66, scaleY: 1.00, zBias: -12, shadow: 0.00, anchorY: 0.90 },
      castle_corner:   { baseScale: 0.56, scaleY: 1.00, zBias: 8,   shadow: 0.00, anchorY: 0.94 },
      palace_hall:     { baseScale: 0.80, scaleY: 1.00, zBias: 0,   shadow: 0.00, anchorY: 0.92 },
      granary:         { baseScale: 0.68, scaleY: 1.00, zBias: 0,   shadow: 0.00, anchorY: 0.90 },
      stone_bridge:    { baseScale: 0.58, scaleY: 1.08, zBias: -90, shadow: 0.00, anchorY: 0.56 },
      brazier_fire:    { baseScale: 0.60, scaleY: 1.00, zBias: 24,  shadow: 0.00, anchorY: 0.88, lightRadius: 125, flicker: true },
      // Pack 3 (Red Cliffs Warships, Chains, Siege, Night Raid)
      warship:         { baseScale: 0.95, scaleY: 1.00, zBias: -75, shadow: 0.00, anchorY: 0.76 },
      chain_plank:     { baseScale: 0.68, scaleY: 1.00, zBias: -85, shadow: 0.00, anchorY: 0.58 },
      small_boat:      { baseScale: 0.70, scaleY: 1.00, zBias: -75, shadow: 0.00, anchorY: 0.70 },
      siege_tower:     { baseScale: 0.68, scaleY: 1.00, zBias: 0,   shadow: 0.22, anchorY: 0.88 },
      spike_barricade: { baseScale: 0.64, scaleY: 1.00, zBias: 0,   shadow: 0.20, anchorY: 0.88 },
      banner_camp:     { baseScale: 0.62, scaleY: 1.00, zBias: 0,   shadow: 0.18, anchorY: 0.92 },
      torch_post:      { baseScale: 0.56, scaleY: 1.00, zBias: 4,   shadow: 0.18, anchorY: 0.94, lightRadius: 105, flicker: true },
      ruined_char:     { baseScale: 0.72, scaleY: 1.00, zBias: -65, shadow: 0.00, anchorY: 0.74 },
      // Pack 4 (Camp, Military & Siege Expansion)
      command_tent:    { baseScale: 0.78, scaleY: 1.00, zBias: 0,   shadow: 0.22, anchorY: 0.90 },
      war_drum:        { baseScale: 0.58, scaleY: 1.00, zBias: 0,   shadow: 0.20, anchorY: 0.92 },
      weapon_rack:     { baseScale: 0.56, scaleY: 1.00, zBias: 0,   shadow: 0.18, anchorY: 0.92 },
      supply_cart:     { baseScale: 0.64, scaleY: 1.00, zBias: 0,   shadow: 0.20, anchorY: 0.88 },
      battering_ram:   { baseScale: 0.68, scaleY: 1.00, zBias: 0,   shadow: 0.22, anchorY: 0.88 },
      ballista:        { baseScale: 0.62, scaleY: 1.00, zBias: 0,   shadow: 0.20, anchorY: 0.88 },
      palisade_h:      { baseScale: 0.66, scaleY: 1.00, zBias: 0,   shadow: 0.00, anchorY: 0.94 },
      palisade_gate:   { baseScale: 0.76, scaleY: 1.00, zBias: 6,   shadow: 0.00, anchorY: 0.94 },
      // Pack 5 (Village, City, Shrines & Battlefield Landmarks)
      blacksmith:      { baseScale: 0.72, scaleY: 1.00, zBias: 0,   shadow: 0.00, anchorY: 0.90, lightRadius: 95, flicker: true },
      inn_tavern:      { baseScale: 0.76, scaleY: 1.00, zBias: 0,   shadow: 0.00, anchorY: 0.92, lightRadius: 110, flicker: true },
      market_stall:    { baseScale: 0.66, scaleY: 1.00, zBias: 0,   shadow: 0.00, anchorY: 0.90 },
      stone_well:      { baseScale: 0.56, scaleY: 1.00, zBias: 0,   shadow: 0.18, anchorY: 0.90 },
      shrine_altar:    { baseScale: 0.78, scaleY: 1.00, zBias: -8,  shadow: 0.00, anchorY: 0.86, lightRadius: 120, flicker: true },
      stone_pagoda:    { baseScale: 0.76, scaleY: 1.00, zBias: 4,   shadow: 0.20, anchorY: 0.92 },
      stone_lion:      { baseScale: 0.58, scaleY: 1.00, zBias: 0,   shadow: 0.18, anchorY: 0.92 },
      broken_cart:     { baseScale: 0.66, scaleY: 1.00, zBias: -68, shadow: 0.00, anchorY: 0.76 },
      // Pack 6 (Biomes, River Docks & Road Traps)
      bamboo_grove:    { baseScale: 0.68, scaleY: 1.00, zBias: 0,   shadow: 0.20, anchorY: 0.92 },
      willow_tree:     { baseScale: 0.70, scaleY: 1.00, zBias: 0,   shadow: 0.22, anchorY: 0.92 },
      snow_pine:       { baseScale: 0.68, scaleY: 1.00, zBias: 0,   shadow: 0.20, anchorY: 0.92 },
      dead_tree:       { baseScale: 0.66, scaleY: 1.00, zBias: 0,   shadow: 0.20, anchorY: 0.92 },
      river_dock:      { baseScale: 0.76, scaleY: 1.00, zBias: -82, shadow: 0.00, anchorY: 0.66 },
      waterfall_cliff: { baseScale: 0.84, scaleY: 1.00, zBias: 0,   shadow: 0.00, anchorY: 0.90 },
      wheat_field:     { baseScale: 0.74, scaleY: 1.00, zBias: -80, shadow: 0.00, anchorY: 0.66 },
      caltrop_trap:    { baseScale: 0.66, scaleY: 1.00, zBias: -84, shadow: 0.00, anchorY: 0.62 },
      // Pack 7 (Special Objectives, Cavalry Camp & Biomes)
      treasure_chest:  { baseScale: 0.48, scaleY: 1.00, zBias: 0,   shadow: 0.16, anchorY: 0.90 },
      beacon_tower:    { baseScale: 0.74, scaleY: 1.00, zBias: 4,   shadow: 0.20, anchorY: 0.92, lightRadius: 155, flicker: true },
      horse_stable:    { baseScale: 0.74, scaleY: 1.00, zBias: 0,   shadow: 0.00, anchorY: 0.90 },
      archery_target:  { baseScale: 0.62, scaleY: 1.00, zBias: 0,   shadow: 0.16, anchorY: 0.90 },
      stone_stele:     { baseScale: 0.56, scaleY: 1.00, zBias: 0,   shadow: 0.18, anchorY: 0.92 },
      desert_rock:     { baseScale: 0.72, scaleY: 1.00, zBias: 0,   shadow: 0.20, anchorY: 0.90 },
      palm_jungle:     { baseScale: 0.70, scaleY: 1.00, zBias: 0,   shadow: 0.20, anchorY: 0.92 },
      stone_lantern:   { baseScale: 0.52, scaleY: 1.00, zBias: 4,   shadow: 0.16, anchorY: 0.94, lightRadius: 115, flicker: true },
    };
  }

  _normalizeProp(p) {
    const T = this.tileSize;
    const spec = (this._propSpecs && this._propSpecs[p.type]) || { zBias: 0 };
    const isFloorish = (
      p.type === 'bridge' || p.type === 'stone_bridge' || p.type === 'chain_plank' ||
      p.type === 'ruined_char' || p.type === 'river_dock' || p.type === 'wheat_field' ||
      p.type === 'caltrop_trap' || p.type === 'broken_cart'
    );
    return {
      type: p.type,
      wx: p.wx !== undefined ? p.wx : ((p.tx || 0) + 0.5) * T,
      wy: p.wy !== undefined ? p.wy : ((p.ty || 0) + (isFloorish ? 0.55 : 0.88)) * T,
      scale: p.scale || 1.0,
      scaleY: p.scaleY || 1.0,
      flipX: !!p.flipX,
      zBias: p.zBias !== undefined ? p.zBias : spec.zBias,
    };
  }

  setTheme(theme) {
    if (this.theme !== theme) {
      this.theme = theme;
      this.clearCache();
    }
  }

  setMapData(terrainGrid, props = [], theme = null) {
    this.terrain = terrainGrid;
    // Deduplicate identical props on the same rounded coordinates to prevent double-drawn overlaps
    const seen = new Set();
    const deduped = [];
    for (const raw of props) {
      const p = this._normalizeProp(raw);
      const k = `${p.type}:${Math.round(p.wx / 8)},${Math.round(p.wy / 8)}`;
      if (seen.has(k)) continue;
      seen.add(k);
      deduped.push(p);
    }
    this.props = deduped;
    if (theme) this.theme = theme;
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
      // Pack 1
      ['pine', 'pine.png'], ['maple', 'maple.png'], ['mountain', 'mountain.png'], ['rocks', 'rocks.png'],
      ['cottage', 'cottage.png'], ['tent', 'tent.png'], ['bridge', 'bridge.png'], ['watchtower', 'watchtower.png'],
      // Pack 2 (Orthogonal Castle Kit + Peach + Granary + Fire + Stone Bridge)
      ['peach_tree', 'peach_tree.png'], ['boulder_trap', 'boulder_trap.png'],
      ['fortress_gate', 'fortress_gate.png'], ['castle_wall', 'castle_wall.png'],
      ['castle_wall_v', 'castle_wall_v.png'], ['castle_corner', 'castle_corner.png'],
      ['palace_hall', 'palace_hall.png'], ['granary', 'granary.png'],
      ['stone_bridge', 'stone_bridge.png'], ['brazier_fire', 'brazier_fire.png'],
      // Pack 3
      ['warship', 'warship.png'], ['chain_plank', 'chain_plank.png'],
      ['small_boat', 'small_boat.png'], ['siege_tower', 'siege_tower.png'],
      ['spike_barricade', 'spike_barricade.png'], ['banner_camp', 'banner_camp.png'],
      ['torch_post', 'torch_post.png'], ['ruined_char', 'ruined_char.png'],
      // Pack 4 (Military & Siege)
      ['command_tent', 'command_tent.png'], ['war_drum', 'war_drum.png'],
      ['weapon_rack', 'weapon_rack.png'], ['supply_cart', 'supply_cart.png'],
      ['battering_ram', 'battering_ram.png'], ['ballista', 'ballista.png'],
      ['palisade_h', 'palisade_h.png'], ['palisade_gate', 'palisade_gate.png'],
      // Pack 5 (Village, City & Shrines)
      ['blacksmith', 'blacksmith.png'], ['inn_tavern', 'inn_tavern.png'],
      ['market_stall', 'market_stall.png'], ['stone_well', 'stone_well.png'],
      ['shrine_altar', 'shrine_altar.png'], ['stone_pagoda', 'stone_pagoda.png'],
      ['stone_lion', 'stone_lion.png'], ['broken_cart', 'broken_cart.png'],
      // Pack 6 (Biomes, River Docks & Traps)
      ['bamboo_grove', 'bamboo_grove.png'], ['willow_tree', 'willow_tree.png'],
      ['snow_pine', 'snow_pine.png'], ['dead_tree', 'dead_tree.png'],
      ['river_dock', 'river_dock.png'], ['waterfall_cliff', 'waterfall_cliff.png'],
      ['wheat_field', 'wheat_field.png'], ['caltrop_trap', 'caltrop_trap.png'],
      // Pack 7 (Special Objectives & Biomes)
      ['treasure_chest', 'treasure_chest.png'], ['beacon_tower', 'beacon_tower.png'],
      ['horse_stable', 'horse_stable.png'], ['archery_target', 'archery_target.png'],
      ['stone_stele', 'stone_stele.png'], ['desert_rock', 'desert_rock.png'],
      ['palm_jungle', 'palm_jungle.png'], ['stone_lantern', 'stone_lantern.png'],
    ];

    const srcMap = this.assetSources || (typeof window !== 'undefined' ? window.MAP_ASSET_URIS : null);
    if (srcMap) {
      const known = new Set(keys.map(k => k[0]));
      for (const extra of Object.keys(srcMap)) {
        if (!known.has(extra)) keys.push([extra, extra + '.png']);
      }
    }

    return Promise.all(keys.map(([key, filename]) => new Promise((resolve) => {
      const src = (srcMap && srcMap[key]) ? srcMap[key] : (this.assetBasePath + filename);
      const img = new Image();
      img.onload = () => { this.images[key] = img; resolve(); };
      img.onerror = () => { resolve(); }; // Graceful skip if user only uses a subset of PNG files
      img.src = src;
    }))).then(() => {
      this.ready = true;
      return this;
    });
  }

  // --- Deterministic World-Space Noise (Zero Chunk Seams!) ---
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

    // 1. Base Seamless Painterly Grass aligned in World Coordinates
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

    // 2. Continuous Bilinear Domain-Warped Field Splatting (Terrain 0..5 + Theme Grading)
    const S = 3; // PERF_3012: lop mau mem, it diem anh hon
    const fw = Math.ceil(this.chunkPx / S);
    const fh = Math.ceil(this.chunkPx / S);
    const field = document.createElement('canvas');
    field.width = fw;
    field.height = fh;
    const fctx = field.getContext('2d');
    const imgData = fctx.createImageData(fw, fh);
    const data = imgData.data;

    const isNight = this.theme === 'night_raid';
    const isMountain = this.theme === 'mountain';
    const isSiege = this.theme === 'city_siege';

    let ptr = 0;
    for (let py = 0; py < fh; py++) {
      const wyPx = worldY0 + (py + 0.5) * S;
      const gyBase = wyPx / T - 0.5;
      for (let px = 0; px < fw; px++) {
        const wxPx = worldX0 + (px + 0.5) * S;
        const gxBase = wxPx / T - 0.5;

        const nMacro = this._noise(gxBase * 0.16, gyBase * 0.16, 303);
        const nMid = this._noise(gxBase * 0.95, gyBase * 0.95, 711);
        const nFine = this._noise(gxBase * 2.75 + 4.3, gyBase * 2.75 - 2.1, 887);
        const warpX = (nMid - 0.5) * 0.40 + (nFine - 0.5) * 0.16;
        const warpY = (this._noise(gxBase * 0.95 + 17.2, gyBase * 0.95 - 9.4, 719) - 0.5) * 0.40 + (nFine - 0.5) * 0.16;

        const gx = gxBase + warpX, gy = gyBase + warpY;
        const x0 = Math.floor(gx), y0 = Math.floor(gy);
        const fx = gx - x0, fy = gy - y0;
        const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);

        const t00 = this._sampleTerrain(x0, y0);
        const t10 = this._sampleTerrain(x0 + 1, y0);
        const t01 = this._sampleTerrain(x0, y0 + 1);
        const t11 = this._sampleTerrain(x0 + 1, y0 + 1);

        const w00 = (1 - ux) * (1 - uy), w10 = ux * (1 - uy), w01 = (1 - ux) * uy, w11 = ux * uy;
        let wForest = 0, wRoad = 0, wWater = 0, wRock = 0, wStone = 0;
        // PERF_3012: bo closure tao moi diem anh
        if (t00 === 1) wForest += w00; else if (t00 === 2) wRoad += w00; else if (t00 === 3) wWater += w00; else if (t00 === 4) wRock += w00; else if (t00 === 5) wStone += w00;
        if (t10 === 1) wForest += w10; else if (t10 === 2) wRoad += w10; else if (t10 === 3) wWater += w10; else if (t10 === 4) wRock += w10; else if (t10 === 5) wStone += w10;
        if (t01 === 1) wForest += w01; else if (t01 === 2) wRoad += w01; else if (t01 === 3) wWater += w01; else if (t01 === 4) wRock += w01; else if (t01 === 5) wStone += w01;
        if (t11 === 1) wForest += w11; else if (t11 === 2) wRoad += w11; else if (t11 === 3) wWater += w11; else if (t11 === 4) wRock += w11; else if (t11 === 5) wStone += w11;

        let r = 0, gr = 0, b = 0, a = 0;

        // Macro Sunlight / Cloud Wash
        if (isMountain) {
          r = 52; gr = 56; b = 60; a = 0.24 + (0.5 - nMacro) * 0.22;
        } else if (nMacro > 0.56) {
          r = isSiege ? 255 : 255; gr = isSiege ? 148 : 205; b = isSiege ? 64 : 78;
          a = (nMacro - 0.56) * 0.44;
        } else if (nMacro < 0.44) {
          r = 18; gr = 28; b = 15; a = (0.44 - nMacro) * 0.65;
        }

        // Terrain 1: Dark Forest Moss
        if (wForest > 0.15) {
          const fa = this._smoothstep(0.15, 0.72, wForest) * 0.52;
          r = r * (1 - fa) + (28 + nFine * 16) * fa;
          gr = gr * (1 - fa) + (42 + nFine * 18) * fa;
          b = b * (1 - fa) + (18 + nFine * 10) * fa;
          a = Math.min(1, a + fa * (1 - a));
        }

        // Terrain 4: Rocky Highland Soil
        if (wRock > 0.18) {
          const ra = this._smoothstep(0.18, 0.72, wRock) * 0.62;
          r = r * (1 - ra) + (92 + nFine * 34) * ra;
          gr = gr * (1 - ra) + (82 + nFine * 28) * ra;
          b = b * (1 - ra) + (66 + nFine * 24) * ra;
          a = Math.min(1, a + ra * (1 - a));
        }

        // Terrain 5 (NEW!): Ancient Stone Courtyard Flagstones (Tu Chau, Kinh Chau, Thanh Do, Phan Thanh!)
        const stoneVal = wStone + (nFine - 0.5) * 0.08;
        if (stoneVal > 0.28) {
          const sa = this._smoothstep(0.28, 0.55, stoneVal) * 0.94;
          const tileX = ((wxPx % 24) + 24) % 24;
          const rowIdx = Math.floor(wyPx / 16);
          const offX = ((wxPx + (rowIdx % 2) * 12) % 24 + 24) % 24;
          const tileY = ((wyPx % 16) + 16) % 16;
          const isMortar = offX < 2 || tileY < 2;
          const stoneShade = this._hash(Math.floor((wxPx + (rowIdx % 2) * 12) / 24), rowIdx, 613);
          const baseV = isMortar ? 62 : (112 + stoneShade * 32 + (nFine - 0.5) * 20);
          r = baseV * 1.06;
          gr = baseV * 0.99;
          b = baseV * 0.86;
          a = sa;
        }

        // Terrain 2: Continuous Warm Ochre Dirt Road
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

        // Terrain 3: Continuous Deep Cerulean River + Sandy Bank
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
            const sheen = ripple > 0.66 ? (ripple - 0.66) * (isNight ? 95 : 145) : 0;
            const foam = (1 - depth) * (nFine > 0.52 ? 50 : 16);
            if (isNight) {
              r = Math.min(255, 24 * (1 - depth) + 10 * depth + sheen * 0.5 + foam * 0.4);
              gr = Math.min(255, 56 * (1 - depth) + 32 * depth + sheen * 0.75 + foam * 0.5);
              b = Math.min(255, 78 * (1 - depth) + 58 * depth + sheen + foam * 0.6);
            } else {
              r = Math.min(255, 58 * (1 - depth) + 18 * depth + sheen * 0.7 + foam);
              gr = Math.min(255, 118 * (1 - depth) + 64 * depth + sheen * 0.95 + foam);
              b = Math.min(255, 122 * (1 - depth) + 92 * depth + sheen + foam * 0.8);
            }
            a = waterA;
          }
        }

        data[ptr++] = r; data[ptr++] = gr; data[ptr++] = b; data[ptr++] = Math.round(Math.max(0, Math.min(1, a)) * 255);
      }
    }

    fctx.putImageData(imgData, 0, 0);
    g.drawImage(field, 0, 0, this.chunkPx, this.chunkPx);
    return c;
  }

  drawTerrain(ctx, camLeft, camTop, camRight, camBottom, timeSec = 0, opts = {}) {
    if (!this.ready) return;
    const minCx = Math.max(0, Math.floor(camLeft / this.chunkPx));
    const maxCx = Math.min(this.chunksX - 1, Math.floor(camRight / this.chunkPx));
    const minCy = Math.max(0, Math.floor(camTop / this.chunkPx));
    const maxCy = Math.min(this.chunksY - 1, Math.floor(camBottom / this.chunkPx));

    // PERF_3012: moi khung chi nuong toi da 1 mang moi; mang chua xong
    // hien nen co tam roi hoan thien o khung sau, tranh khung 0,8-1,3s.
    let bakedThisFrame = 0, pendingChunk = false;
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        if (this.cache.has(cx + ',' + cy) || bakedThisFrame < 1) {
          if (!this.cache.has(cx + ',' + cy)) bakedThisFrame++;
          ctx.drawImage(this._getChunk(cx, cy), cx * this.chunkPx, cy * this.chunkPx);
        } else {
          pendingChunk = true;
          if (!this._placeholder) {
            const pc = document.createElement('canvas');
            pc.width = this.chunkPx; pc.height = this.chunkPx;
            const pg = pc.getContext('2d');
            pg.fillStyle = '#6D682C'; pg.fillRect(0, 0, this.chunkPx, this.chunkPx);
            if (this.images.grass) {
              try { pg.fillStyle = pg.createPattern(this.images.grass, 'repeat');
                pg.fillRect(0, 0, this.chunkPx, this.chunkPx); } catch (e) {}
            }
            this._placeholder = pc;
          }
          ctx.drawImage(this._placeholder, cx * this.chunkPx, cy * this.chunkPx);
        }
      }
    }
    if (pendingChunk && typeof window !== 'undefined' && !this._chunkRaf) {
      this._chunkRaf = requestAnimationFrame(() => {
        this._chunkRaf = 0;
        window.__bigForceDraw = true;
        try { if (typeof drawMap === 'function') drawMap(); } catch (e) {}
      });
    }

    const T = this.tileSize;
    const minTx = Math.max(0, Math.floor(camLeft / T));
    const maxTx = Math.min(this.mapW - 1, Math.ceil(camRight / T));
    const minTy = Math.max(0, Math.floor(camTop / T));
    const maxTy = Math.min(this.mapH - 1, Math.ceil(camBottom / T));

    // Animated water shimmer
    ctx.fillStyle = this.theme === 'night_raid' ? 'rgba(145, 200, 245, 0.16)' : 'rgba(195, 240, 248, 0.22)';
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (this.terrain[ty * this.mapW + tx] !== 3) continue;
        const drift = ((timeSec * 14 + this._hash(tx, ty, 701) * 48) % 36) - 18;
        ctx.fillRect(tx * T + 12 + drift * 0.6, ty * T + 18 + Math.sin(timeSec * 2 + tx) * 4, 12, 2);
      }
    }

    if (opts.showGrid !== false) {
      ctx.strokeStyle = opts.gridColor || (this.theme === 'night_raid' ? 'rgba(180, 210, 255, 0.14)' : 'rgba(255, 240, 196, 0.20)');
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

  drawPropsAndUnits(ctx, camLeft, camTop, camRight, camBottom, units = [], drawUnitFn = null, timeSec = 0, opts = {}) {
    if (!this.ready) return;
    const margin = 190;
    const list = [];
    const lightSources = [];

    for (let i = 0; i < this.props.length; i++) {
      const p = this.props[i];
      if (p.wx < camLeft - margin || p.wx > camRight + margin || p.wy < camTop - margin || p.wy > camBottom + margin) continue;
      list.push({ kind: 'prop', y: p.wy + p.zBias, obj: p });
      const spec = this._propSpecs[p.type];
      if (spec && spec.lightRadius) {
        lightSources.push({ x: p.wx, y: p.wy - (p.type === 'torch_post' ? 46 : 24), r: spec.lightRadius * p.scale, seed: i });
      }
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
        const spec = this._propSpecs[p.type] || { baseScale: 0.72, scaleY: 1.0, shadow: 0.35, anchorY: 0.90 };
        let dw = spr.width * spec.baseScale * p.scale;
        let dh = spr.height * spec.baseScale * spec.scaleY * p.scale * (p.scaleY || 1.0);

        // Live flame flicker for brazier_fire!
        let sway = 0;
        if (spec.flicker && p.type === 'brazier_fire') {
          const fl = Math.sin(timeSec * 12 + p.wx * 0.1) * 0.06 + Math.cos(timeSec * 19 + p.wy) * 0.04;
          dh *= (1 + fl);
          dw *= (1 - fl * 0.4);
          sway = Math.sin(timeSec * 9 + p.wx) * 1.6;
        }

        if (spec.shadow > 0) {
          ctx.fillStyle = `rgba(18, 15, 8, ${spec.shadow})`;
          ctx.beginPath();
          ctx.ellipse(p.wx + dw * 0.07, p.wy - dh * 0.06, dw * 0.44, dh * 0.15, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        ctx.translate(p.wx + sway, p.wy);
        if (p.flipX) ctx.scale(-1, 1);
        ctx.drawImage(spr, -dw * 0.5, -dh * spec.anchorY, dw, dh);
        ctx.restore();
      } else {
        drawUnitFn(ctx, item.obj);
      }
    }

    // Automatic Atmospheric Lighting Pass (Night Raid moonlight + flickering torch/fire halos, Siege embers!)
    if (opts.autoAtmosphere !== false) {
      this.drawAtmosphere(ctx, camLeft, camTop, camRight, camBottom, timeSec, lightSources);
    }
  }

  drawAtmosphere(ctx, camLeft, camTop, camRight, camBottom, timeSec = 0, lightSources = []) {
    const w = camRight - camLeft;
    const h = camBottom - camTop;

    if (this.theme === 'night_raid') {
      // Deep moonlit night tint
      ctx.save();
      ctx.fillStyle = 'rgba(10, 18, 42, 0.46)';
      ctx.fillRect(camLeft, camTop, w, h);

      // Flickering warm firelight pools around every torch_post and brazier_fire!
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < lightSources.length; i++) {
        const ls = lightSources[i];
        const pulse = 1 + Math.sin(timeSec * 11 + ls.seed * 2.3) * 0.07;
        const r = ls.r * pulse;
        const rg = ctx.createRadialGradient(ls.x, ls.y, r * 0.08, ls.x, ls.y, r);
        rg.addColorStop(0, 'rgba(255, 196, 86, 0.48)');
        rg.addColorStop(0.45, 'rgba(255, 118, 34, 0.24)');
        rg.addColorStop(1, 'rgba(255, 80, 10, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(ls.x, ls.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (this.theme === 'city_siege') {
      ctx.save();
      ctx.fillStyle = 'rgba(90, 28, 12, 0.16)';
      ctx.fillRect(camLeft, camTop, w, h);
      // Warm glow on fires + drifting floating war embers!
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < lightSources.length; i++) {
        const ls = lightSources[i];
        const r = ls.r * (0.95 + Math.sin(timeSec * 10 + ls.seed) * 0.08);
        const rg = ctx.createRadialGradient(ls.x, ls.y, r * 0.05, ls.x, ls.y, r);
        rg.addColorStop(0, 'rgba(255, 180, 72, 0.34)');
        rg.addColorStop(1, 'rgba(255, 80, 10, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(ls.x, ls.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 24; i++) {
        const ex = camLeft + ((this._hash(i, 1, 901) * w + timeSec * (28 + (i % 5) * 9)) % w);
        const ey = camTop + ((this._hash(i, 2, 902) * h - timeSec * (22 + (i % 4) * 11) + 99999) % h);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 215, 95, 0.72)' : 'rgba(255, 110, 35, 0.65)';
        ctx.fillRect(ex, ey, 3, 3);
      }
      ctx.restore();
    } else if (this.theme === 'mountain') {
      ctx.save();
      ctx.fillStyle = 'rgba(28, 38, 48, 0.10)';
      ctx.fillRect(camLeft, camTop, w, h);
      ctx.restore();
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = MapChunkRenderer;
} else if (typeof window !== 'undefined') {
  window.MapChunkRenderer = MapChunkRenderer;
}
