/* ============================================================================
 * Tam Quoc Lang Chien — Unified Dual-Stage 40x64 Epic Campaign Engine (Maps 1-5)
 * ----------------------------------------------------------------------------
 * Powers 4 seamless Dual-Stage 40x64 Chapters leading into the 3-Faction Split:
 *  - Map 2 (40x64): 2-1 Tien Don Trai Go (Truong Bao) -> 2-2 That Tinh Dan (Truong Giac)
 *  - Map 3 (40x64): 3-1 Hem Da Do Ty Thuy Quan (Hoa Hung) -> 3-2 Dai Mon Ho Lao Quan (Lu Bo)
 *  - Map 4 (40x64): 4-1 Thanh Co Tu Chau (Vien Thuat, +Trieu Van) -> 4-2 Dem Hoa Cong O Sao (Vien Thieu)
 *  - Map 5 (40x64): 5-1 Thuy Chien Xich Bich (Thai Mao, +Gia Cat Luong & Chu Du) -> 5-2 Thanh Kinh Chau (Tao Thao)
 *    -> Victory on Map 5 triggers the 3-Faction Split: Thuc Han / Tao Nguy / Dong Ngo!
 * ============================================================================ */
(function(global){
'use strict';

const MW = 40, MH = 64, SPLIT_Y = 32;

function getDualCfg(){
  try {
    if (typeof curChapter !== 'function') return null;
    const ch = curChapter();
    return (ch && ch._dualCfg) ? ch._dualCfg : null;
  } catch (e) { return null; }
}

function makeGrid(){
  const g = Array.from({length: MH}, () => Array(MW).fill('.'));
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < MW && y < MH) g[y][x] = c; };
  const rect = (x0, y0, w, h, c) => {
    for (let y = y0; y < y0 + h; y++)
      for (let x = x0; x < x0 + w; x++) set(x, y, c);
  };
  const blob = (cx, cy, r, c) => {
    for (let y = cy - r; y <= cy + r; y++)
      for (let x = cx - r; x <= cx + r; x++)
        if (Math.abs(x - cx) + Math.abs(y - cy) <= r && ((x * 7 + y * 13) % 6 !== 0)) set(x, y, c);
  };
  const roadTo = (x0, y0, x1, y1) => {
    let x = x0, y = y0;
    while (x !== x1) { x += Math.sign(x1 - x); if (g[y][x] === '.' || g[y][x] === 'f') set(x, y, 'r'); }
    while (y !== y1) { y += Math.sign(y1 - y); if (g[y][x] === '.' || g[y][x] === 'f') set(x, y, 'r'); }
  };
  return { g, set, rect, blob, roadTo, done: () => g.map(r => r.join('')) };
}

// ============================================================================
// MAP 2 (40x64): 2-1 Thung Lung & Trai Go -> 2-2 Thac Deo Bac & That Tinh Dan
// ============================================================================
function buildMap2Grid(){
  const {g, set, rect, blob, roadTo, done} = makeGrid();
  rect(0, 0, MW, 3, 'm'); rect(0, 0, 3, MH, 'm'); rect(MW - 3, 0, 3, MH, 'm');
  rect(0, 30, MW, 3, 'm'); rect(18, 29, 5, 6, 'r');
  set(17, 31, 'w'); set(23, 31, 'w');

  // 2-1 River + 3 bridges
  for (let x = 3; x < MW - 3; x++) {
    const dy = Math.round(Math.sin(x * 0.22));
    set(x, 48 + dy, '~'); set(x, 49 + dy, '~');
  }
  for (const bx of [9, 20, 31]) for (let y = 46; y <= 51; y++) {
    if (g[y][bx] === '~') set(bx, y, '=');
    if (bx === 20) { if (g[y][19] === '~') set(19, y, '='); if (g[y][21] === '~') set(21, y, '='); }
  }
  blob(6, 56, 3, 'f'); blob(34, 56, 3, 'f'); blob(6, 42, 3, 'f'); blob(34, 42, 3, 'f');
  blob(13, 52, 2, 'f'); blob(27, 52, 2, 'f'); blob(5, 35, 2, 'm'); blob(35, 35, 2, 'm');
  rect(19, 33, 3, 29, 'r');
  for (const bx of [9, 20, 31]) for (let y = 46; y <= 51; y++) if (g[y][bx] === '~') set(bx, y, '=');
  roadTo(20, 56, 9, 51); roadTo(20, 56, 31, 51);
  roadTo(9, 46, 13, 36); roadTo(31, 46, 27, 36); roadTo(13, 36, 27, 36);
  roadTo(9, 53, 6, 53); roadTo(31, 45, 33, 44);
  set(15, 58, 'v'); set(25, 58, 'v'); set(15, 55, 'v'); set(9, 45, 'v'); set(31, 45, 'v'); set(20, 41, 'v');
  set(20, 34, 'c'); set(13, 36, 'c'); set(27, 36, 'c');

  // 2-2 Highland Waterfall & Seven-Star Altar
  rect(0, 0, 8, 12, 'm'); rect(MW - 8, 0, 8, 12, 'm');
  blob(5, 25, 2, 'm'); blob(35, 25, 2, 'm'); blob(15, 19, 2, 'm'); blob(25, 19, 2, 'm');
  for (let x = 3; x < MW - 3; x++) { set(x, 19, '~'); set(x, 20, '~'); }
  for (const bx of [11, 20, 29]) {
    set(bx, 19, '='); set(bx, 20, '=');
    if (bx === 20) { set(19, 19, '='); set(19, 20, '='); set(21, 19, '='); set(21, 20, '='); }
  }
  rect(15, 3, 11, 7, 'p'); rect(19, 9, 3, 21, 'r');
  roadTo(20, 26, 11, 21); roadTo(20, 26, 29, 21);
  roadTo(11, 18, 13, 8); roadTo(29, 18, 27, 8); roadTo(29, 14, 32, 13);
  blob(6, 15, 2, 'f'); blob(34, 15, 2, 'f'); blob(9, 27, 2, 'f'); blob(31, 27, 2, 'f');
  set(20, 5, 'c'); set(13, 8, 'c'); set(27, 8, 'c'); set(11, 22, 'c'); set(29, 22, 'c'); set(20, 14, 'c'); set(20, 26, 'v');
  for (let y = 29; y <= 35; y++) for (let x = 19; x <= 21; x++) if (g[y][x] === 'm' || g[y][x] === 'w') g[y][x] = 'r';
  return done();
}

function buildMap2Props(){
  const P = [], add = (type, tx, ty, scale = 1.0, flipX = false) => P.push({type, tx, ty, scale, flipX});
  add('inn_tavern', 14.5, 58.2, 1.05); add('blacksmith', 25.5, 58.2, 1.05, true);
  add('market_stall', 16.5, 60.0, 0.95); add('stone_well', 15, 55, 0.95); add('horse_stable', 23.5, 55.2, 1.0, true);
  add('wheat_field', 11.5, 58.5, 1.15); add('wheat_field', 13.0, 59.8, 1.12, true);
  add('wheat_field', 28.0, 58.5, 1.15, true); add('wheat_field', 26.8, 60.0, 1.12);
  add('river_dock', 14.5, 49.4, 1.05); add('river_dock', 25.5, 49.4, 1.05, true);
  add('small_boat', 16.2, 49.8, 0.92); add('small_boat', 23.8, 49.6, 0.92, true);
  for (const [wx, wy] of [[7,47],[12,50],[17,47],[23,50],[28,47],[33,50]]) add('willow_tree', wx, wy, 1.02, wx > 20);
  for (const [bx, by] of [[5,54],[7,55],[5,43],[34,43],[35,54]]) add('bamboo_grove', bx, by, 1.05, bx > 20);
  add('treasure_chest', 6, 53, 1.0); add('treasure_chest', 33, 44, 1.0, true);
  add('stone_well', 20, 41, 0.95); add('broken_cart', 17.5, 44.5, 0.95);
  add('caltrop_trap', 20, 44, 1.0); add('caltrop_trap', 9, 44, 0.95); add('caltrop_trap', 31, 44, 0.95, true);
  for (const px of [14, 15.5, 17, 23, 24.5, 26]) add('palisade_h', px, 37.2, 1.0);
  add('palisade_gate', 20, 37.2, 1.08); add('command_tent', 20, 33.4, 1.08);
  add('war_drum', 17.8, 35.2, 0.96); add('weapon_rack', 22.3, 35.4, 0.96, true);
  add('supply_cart', 14.5, 35.2, 0.95); add('archery_target', 25.5, 35.4, 0.95, true);
  add('spike_barricade', 18.2, 38.4, 0.95); add('spike_barricade', 21.8, 38.4, 0.95, true);
  add('torch_post', 18.2, 36.8, 0.95); add('torch_post', 21.8, 36.8, 0.95, true);
  add('fortress_gate', 20, 31.0, 1.15); add('castle_wall', 16.5, 31.2, 1.05); add('castle_wall', 23.5, 31.2, 1.05);
  add('stone_lion', 18.0, 32.1, 0.92); add('stone_lion', 22.0, 32.1, 0.92, true);
  add('waterfall_cliff', 7.5, 19.2, 1.15); add('waterfall_cliff', 32.5, 19.2, 1.15, true);
  add('stone_well', 20, 26, 0.95); add('beacon_tower', 10, 22, 1.08); add('beacon_tower', 30, 22, 1.08, true);
  add('ballista', 18.2, 15.6, 0.98); add('ballista', 21.8, 15.6, 0.98, true);
  add('battering_ram', 15.5, 24.5, 0.96); add('broken_cart', 24.5, 24.8, 0.96, true);
  add('caltrop_trap', 20, 17, 1.0); add('treasure_chest', 32, 13, 1.0, true);
  for (const [dx, dy] of [[9,26],[31,26],[10,13],[30,13],[14,11],[26,11]]) add('dead_tree', dx, dy, 1.0, dx > 20);
  add('shrine_altar', 20, 4.8, 1.18); add('stone_pagoda', 15.2, 4.2, 1.05); add('stone_pagoda', 24.8, 4.2, 1.05, true);
  add('stone_stele', 17.4, 7.6, 0.95); add('stone_stele', 22.6, 7.6, 0.95, true);
  add('stone_lantern', 17.5, 9.6, 0.96); add('stone_lantern', 22.5, 9.6, 0.96, true);
  add('brazier_fire', 17.6, 5.2, 0.95); add('brazier_fire', 22.4, 5.2, 0.95, true);
  return P;
}

// ============================================================================
// MAP 3 (40x64): 3-1 Hem Da Do Ty Thuy Quan -> 3-2 Dai Mon Ho Lao Quan (Lu Bo)
// ============================================================================
function buildMap3Grid(){
  const {g, set, rect, blob, roadTo, done} = makeGrid();
  // Canyon walls framing both sides
  rect(0, 0, MW, 3, 'm');
  rect(0, 0, 7, MH, 'm'); rect(MW - 7, 0, 7, MH, 'm');
  // Middle Sishui Pass divider at y = 30..32
  rect(0, 30, MW, 3, 'm');
  rect(18, 29, 5, 6, 'r');
  set(17, 31, 'w'); set(23, 31, 'w');

  // 3-1: Red-rock canyon winding roads + wooden vanguard outpost + flank trails
  rect(19, 33, 3, 29, 'r');
  // Carve West & East flanking trails through canyon ridges
  rect(10, 36, 3, 20, 'r'); rect(27, 36, 3, 20, 'r');
  roadTo(20, 56, 11, 55); roadTo(20, 56, 28, 55);
  roadTo(11, 36, 20, 36); roadTo(28, 36, 20, 36);
  // Canyon rock outcrops between main road and flanks
  blob(15, 48, 2, 'm'); blob(25, 48, 2, 'm');
  blob(15, 41, 1, 'm'); blob(25, 41, 1, 'm');
  set(11, 46, 'v'); set(28, 46, 'v'); set(20, 49, 'v');
  set(20, 34, 'c'); set(11, 37, 'c'); set(28, 37, 'c');

  // 3-2: Hulao Gate Fortress Plaza!
  // Grand fortress wall line at y = 16 with wide 5-tile central gate (x=18..22) + side breach lanes (x=10, 30)
  rect(7, 16, 26, 1, 'w');
  rect(18, 15, 5, 3, 'p');
  set(10, 16, 'r'); set(30, 16, 'r');
  // Grand Stone Courtyard Plaza behind Hulao Gate (y = 4..15, x = 9..31)
  rect(9, 4, 23, 12, 'p');
  rect(19, 17, 3, 13, 'r');
  roadTo(20, 26, 10, 22); roadTo(20, 26, 30, 22);
  roadTo(10, 22, 10, 15); roadTo(30, 22, 30, 15);
  set(20, 7, 'c'); set(12, 10, 'c'); set(28, 10, 'c'); set(20, 19, 'c'); set(20, 25, 'v');
  for (let y = 29; y <= 35; y++) for (let x = 19; x <= 21; x++) if (g[y][x] === 'm' || g[y][x] === 'w') g[y][x] = 'r';
  return done();
}

function buildMap3Props(){
  const P = [], add = (type, tx, ty, scale = 1.0, flipX = false) => P.push({type, tx, ty, scale, flipX});
  // 3-1 Red-rock canyon props & coalition vanguard camp
  for (const [dx, dy] of [[8,58],[32,58],[15,50],[25,50],[8,42],[32,42],[15,41],[25,41],[8,34],[32,34]])
    add('desert_rock', dx, dy, 1.08, dx > 20);
  for (const [tx, ty] of [[9,54],[31,54],[14,45],[26,45],[9,39],[31,39]])
    add('dead_tree', tx, ty, 0.98, tx > 20);
  add('boulder_trap', 16, 46, 1.02); add('boulder_trap', 24, 46, 1.02, true);
  add('tent', 16, 59, 0.95); add('tent', 24, 59, 0.95, true);
  add('supply_cart', 14.5, 57, 0.95); add('horse_stable', 25.5, 57, 0.95, true);
  add('stone_well', 20, 49, 0.95);
  add('treasure_chest', 10, 50, 1.0); add('treasure_chest', 30, 42, 1.0, true);
  add('broken_cart', 18, 43, 0.96); add('caltrop_trap', 20, 43, 1.0);

  // 3-1 Hua Xiong's Sishui Pass Wooden Outpost + Twin Beacons
  for (const px of [14, 15.5, 17, 23, 24.5, 26]) add('palisade_h', px, 37.0, 1.0);
  add('palisade_gate', 20, 37.0, 1.08);
  add('command_tent', 20, 33.4, 1.08);
  add('war_drum', 17.5, 35.2, 0.98); add('weapon_rack', 22.5, 35.2, 0.98, true);
  add('fortress_gate', 20, 31.0, 1.15);
  add('beacon_tower', 15.5, 31.0, 1.10); add('beacon_tower', 24.5, 31.0, 1.10, true);

  // 3-2 Hulao Gate Massive Fortress Wall, Siege Engines & Imperial Courtyard
  add('stone_well', 20, 25, 0.95);
  add('siege_tower', 14.5, 20.5, 1.08); add('siege_tower', 25.5, 20.5, 1.08, true);
  add('battering_ram', 17.2, 22.0, 1.0); add('ballista', 22.8, 22.0, 1.0, true);
  add('spike_barricade', 16.5, 18.2, 0.95); add('spike_barricade', 23.5, 18.2, 0.95, true);
  add('fortress_gate', 20, 16.0, 1.24);
  add('stone_lion', 17.6, 17.2, 0.98); add('stone_lion', 22.4, 17.2, 0.98, true);
  add('palace_hall', 20, 5.2, 1.20);
  add('brazier_fire', 17.5, 8.2, 0.98); add('brazier_fire', 22.5, 8.2, 0.98, true);
  add('banner_camp', 12.5, 9.8, 1.0); add('banner_camp', 27.5, 9.8, 1.0, true);
  add('weapon_rack', 14.2, 12.0, 0.95); add('archery_target', 25.8, 12.0, 0.95, true);
  add('treasure_chest', 11, 6, 1.0);
  return P;
}

// ============================================================================
// MAP 4 (40x64): 4-1 Thanh Co Tu Chau (Dusk) -> 4-2 Dem Hoa Cong O Sao (Night)
// ============================================================================
function buildMap4Grid(){
  const {g, set, rect, blob, roadTo, done} = makeGrid();
  rect(0, 0, MW, 3, 'm'); rect(0, 0, 3, MH, 'm'); rect(MW - 3, 0, 3, MH, 'm');

  // Middle River separating Xuzhou City (South) & Wuchao Night Raid (North) at y = 30..32
  for (let x = 3; x < MW - 3; x++) { set(x, 30, '~'); set(x, 31, '~'); set(x, 32, '~'); }
  // 3 Stone Bridges (center wide 3-tile bridge x=19..21, side bridges x=10, 30)
  for (const bx of [10, 19, 20, 21, 30]) { set(bx, 30, '='); set(bx, 31, '='); set(bx, 32, '='); }

  // 4-1: Walled Xuzhou City Square (x = 12..28, y = 41..55)
  rect(12, 41, 17, 15, 'p');
  for (let x = 12; x <= 28; x++) { set(x, 41, 'w'); set(x, 55, 'w'); }
  for (let y = 41; y <= 55; y++) { set(12, y, 'w'); set(28, y, 'w'); }
  // Open 4 wide city gates!
  for (const gx of [19, 20, 21]) { set(gx, 41, 'p'); set(gx, 55, 'p'); }
  for (const gy of [47, 48, 49]) { set(12, gy, 'p'); set(28, gy, 'p'); }
  // Outer siege roads + bridges
  rect(19, 33, 3, 8, 'r'); rect(19, 56, 3, 6, 'r');
  roadTo(11, 48, 6, 48); roadTo(29, 48, 34, 48);
  roadTo(20, 36, 10, 33); roadTo(20, 36, 30, 33);
  blob(5, 58, 2, 'f'); blob(35, 58, 2, 'f'); blob(5, 37, 2, 'f'); blob(35, 37, 2, 'f');
  set(20, 48, 'v'); set(20, 34, 'c'); set(7, 48, 'c'); set(33, 48, 'c'); set(20, 59, 'c');

  // 4-2: Wuchao Night Raid — Dark pine woods + 3 Granary Depots + Yuan Shao Command
  blob(6, 24, 3, 'f'); blob(34, 24, 3, 'f'); blob(6, 11, 3, 'f'); blob(34, 11, 3, 'f');
  blob(15, 22, 2, 'f'); blob(25, 22, 2, 'f');
  rect(19, 6, 3, 24, 'r');
  roadTo(10, 29, 10, 14); roadTo(30, 29, 30, 14);
  roadTo(10, 14, 30, 14); roadTo(10, 14, 20, 6); roadTo(30, 14, 20, 6);
  set(10, 14, 'c'); set(20, 14, 'c'); set(30, 14, 'c'); set(20, 6, 'c'); set(20, 25, 'v');
  return done();
}

function buildMap4Props(){
  const P = [], add = (type, tx, ty, scale = 1.0, flipX = false) => P.push({type, tx, ty, scale, flipX});
  // 4-1 Xuzhou City interior & siege exterior
  add('palace_hall', 20, 46.8, 1.12);
  add('inn_tavern', 15.2, 51.0, 0.98); add('blacksmith', 24.8, 51.0, 0.98, true);
  add('market_stall', 15.8, 45.2, 0.92); add('stone_well', 24.2, 45.2, 0.92);
  add('fortress_gate', 20, 41.0, 1.12); add('fortress_gate', 20, 55.0, 1.12);
  add('wheat_field', 8.5, 56.5, 1.15); add('wheat_field', 31.5, 56.5, 1.15, true);
  add('battering_ram', 18.2, 57.5, 0.98); add('siege_tower', 22.5, 57.5, 0.98, true);
  add('spike_barricade', 9.2, 46.5, 0.92); add('spike_barricade', 30.8, 46.5, 0.92, true);
  add('treasure_chest', 6, 53, 1.0);

  // Middle Dusk River with Stone Bridge, Docks & Willows
  add('stone_bridge', 20, 31.0, 1.12); add('stone_bridge', 10, 31.0, 1.0); add('stone_bridge', 30, 31.0, 1.0);
  add('river_dock', 14.5, 32.2, 1.0); add('river_dock', 25.5, 32.2, 1.0, true);
  for (const [wx, wy] of [[7,33],[13,29],[27,29],[33,33]]) add('willow_tree', wx, wy, 1.0, wx > 20);

  // 4-2 Wuchao Night Raid — 3 Granaries, Torches, Palisades & Yuan Shao Command Tent!
  for (const px of [8, 12, 16, 24, 28, 32]) add('palisade_h', px, 17.2, 1.0);
  add('palisade_gate', 20, 17.2, 1.08);
  add('granary', 10, 13.5, 1.12); add('granary', 20, 13.5, 1.12); add('granary', 30, 13.5, 1.12, true);
  add('supply_cart', 12.5, 15.2, 0.96); add('supply_cart', 27.5, 15.2, 0.96, true);
  add('command_tent', 20, 5.2, 1.14);
  add('war_drum', 17.5, 7.6, 0.96); add('weapon_rack', 22.5, 7.6, 0.96, true);
  add('stone_well', 20, 25, 0.95); add('treasure_chest', 33, 9, 1.0, true);
  for (const [tx, ty] of [[18,26],[22,26],[10,16.5],[18,16.5],[22,16.5],[30,16.5],[17,6.2],[23,6.2]])
    add('torch_post', tx, ty, 0.96, tx > 20);
  add('brazier_fire', 18.2, 5.5, 0.96); add('brazier_fire', 21.8, 5.5, 0.96, true);
  return P;
}

// ============================================================================
// MAP 5 (40x64): 5-1 Thuy Chien Xich Bich -> 5-2 Thanh Kinh Chau (Chia 3 Phe!)
// ============================================================================
function buildMap5Grid(){
  const {g, set, rect, blob, roadTo, done} = makeGrid();
  rect(0, 0, MW, 3, 'm'); rect(0, 0, 3, MH, 'm'); rect(MW - 3, 0, 3, MH, 'm');

  // 5-1: Southern Yangtze Bank (y=54..63) + Wide Yangtze River (y=33..53) with 3 Chained Warship Lanes!
  for (let y = 33; y <= 53; y++) for (let x = 3; x < MW - 3; x++) set(x, y, '~');
  // 3 Wide Chained Warship Corridors (West x=10..11, Center x=19..21, East x=29..30)
  for (let y = 33; y <= 53; y++) {
    set(10, y, '='); set(11, y, '=');
    set(19, y, '='); set(20, y, '='); set(21, y, '=');
    set(29, y, '='); set(30, y, '=');
  }
  // Horizontal Chain Plank Cross-bridges connecting the 3 fleet rows at y=47, 42, 37!
  for (const cy of [47, 42, 37]) for (let x = 10; x <= 30; x++) set(x, cy, '=');
  // Southern Shore roads & Seven-Star Altar terrace
  rect(19, 54, 3, 8, 'r');
  roadTo(20, 56, 10, 54); roadTo(20, 56, 30, 54);
  blob(5, 58, 3, 'f'); blob(35, 58, 3, 'f');
  set(20, 58, 'v'); set(10, 42, 'c'); set(30, 42, 'c'); set(20, 36, 'c');

  // Northern Shore Landing Wall at y = 31..32 with wide landing steps (x=18..22)
  rect(3, 31, MW - 6, 2, 'w');
  rect(18, 30, 5, 4, 'p');

  // 5-2: Grand Jingzhou Fortress City & 3-Faction Crossroads!
  // Main outer wall at y = 21 with central gate x=18..22 + side gates x=10, 30
  rect(6, 21, 28, 1, 'w');
  rect(18, 20, 5, 3, 'p');
  set(10, 21, 'p'); set(30, 21, 'p');
  // Grand Imperial Stone City Plaza (y = 4..20, x = 8..32)
  rect(8, 4, 25, 17, 'p');
  rect(19, 22, 3, 9, 'r');
  roadTo(20, 27, 10, 22); roadTo(20, 27, 30, 22);
  // 3 symbolic roads diverging from Northern Imperial Crossroads (West=Shu, North=Wei, East=Wu)
  rect(3, 7, 5, 2, 'r'); rect(33, 7, 4, 2, 'r');
  set(20, 7, 'c'); set(12, 12, 'c'); set(28, 12, 'c'); set(20, 17, 'c'); set(20, 27, 'v');
  return done();
}

function buildMap5Props(){
  const P = [], add = (type, tx, ty, scale = 1.0, flipX = false) => P.push({type, tx, ty, scale, flipX});
  // 5-1 Southern Bamboo Bank + Seven-Star Altar + Docks
  add('shrine_altar', 25.5, 58.0, 1.15);
  for (const [bx, by] of [[5,57],[7,59],[6,55],[34,57],[33,59]]) add('bamboo_grove', bx, by, 1.08, bx > 20);
  add('river_dock', 10.5, 53.8, 1.05); add('river_dock', 20.0, 53.8, 1.10); add('river_dock', 29.5, 53.8, 1.05, true);
  add('small_boat', 15.0, 51.5, 0.95); add('small_boat', 25.0, 51.5, 0.95, true);
  add('treasure_chest', 7, 56, 1.0);

  // 5-1 Giant Chained Warship Fleet across the Yangtze!
  for (const wy of [47.5, 42.5, 37.5]) {
    for (const wx of [10.5, 20.0, 29.5]) {
      add('warship', wx, wy, 1.12, wx > 20);
    }
    add('chain_plank', 15.2, wy - 0.2, 1.05);
    add('chain_plank', 24.8, wy - 0.2, 1.05, true);
  }
  for (const [fx, fy] of [[10.5,46.8],[20.0,41.8],[29.5,46.8],[20.0,36.8],[15.2,42.0],[24.8,37.0]])
    add('brazier_fire', fx, fy, 0.92);

  // Northern Shore Landing Pier & Beacon Towers (Gate to 5-2)
  add('beacon_tower', 15.5, 31.0, 1.12); add('beacon_tower', 24.5, 31.0, 1.12, true);
  add('torch_post', 17.8, 32.0, 0.98); add('torch_post', 22.2, 32.0, 0.98, true);

  // 5-2 Grand Jingzhou Imperial Fortress City!
  add('stone_well', 20, 27, 0.95);
  add('ballista', 15.5, 23.5, 0.98); add('ballista', 24.5, 23.5, 0.98, true);
  add('fortress_gate', 20, 21.0, 1.24);
  add('stone_lion', 17.6, 22.2, 0.98); add('stone_lion', 22.4, 22.2, 0.98, true);
  add('stone_lantern', 17.5, 18.0, 0.96); add('stone_lantern', 22.5, 18.0, 0.96, true);
  add('stone_pagoda', 13.0, 13.5, 1.12); add('inn_tavern', 27.0, 15.0, 1.02, true);
  add('palace_hall', 20, 5.5, 1.25);
  add('stone_stele', 17.2, 9.2, 0.96); add('stone_stele', 22.8, 9.2, 0.96, true);
  add('brazier_fire', 17.5, 6.2, 0.98); add('brazier_fire', 22.5, 6.2, 0.98, true);
  add('treasure_chest', 11, 7, 1.0); add('treasure_chest', 29, 7, 1.0, true);
  return P;
}

// ============================================================================
// CHAPTER CONFIG DEFINITIONS (MAPS 1, 2, 3, 4, 5)
// ============================================================================

// ============================================================================
// MAP 1 (40x64): 1-1 Vuon Dao & Lang U Chau -> 1-2 Trai Khan Vang Bac Song
// ============================================================================
function buildMap1Grid(){
  const {g, set, rect, blob, roadTo, done} = makeGrid();
  rect(0, 0, MW, 3, 'm'); rect(0, 0, 3, MH, 'm'); rect(MW - 3, 0, 3, MH, 'm');
  rect(0, 30, MW, 3, 'm'); rect(18, 29, 5, 6, 'r');
  set(17, 31, 'w'); set(23, 31, 'w');
  // 1-1: vuon dao phia nam, lang giua, song 3 cau
  for (let x = 3; x < MW - 3; x++) {
    const dy = Math.round(Math.sin(x * 0.18 + 1));
    set(x, 47 + dy, '~'); set(x, 48 + dy, '~');
  }
  for (const bx of [10, 20, 30]) for (let y = 45; y <= 50; y++) {
    if (g[y][bx] === '~') set(bx, y, '=');
    if (bx === 20) { if (g[y][19] === '~') set(19, y, '='); if (g[y][21] === '~') set(21, y, '='); }
  }
  blob(7, 57, 3, 'f'); blob(33, 57, 3, 'f'); blob(7, 41, 3, 'f'); blob(33, 41, 3, 'f');
  blob(14, 53, 2, 'f'); blob(26, 53, 2, 'f');
  rect(19, 33, 3, 29, 'r');
  for (const bx of [10, 20, 30]) for (let y = 45; y <= 50; y++) if (g[y][bx] === '~') set(bx, y, '=');
  roadTo(20, 58, 10, 50); roadTo(20, 58, 30, 50);
  roadTo(10, 45, 14, 37); roadTo(30, 45, 26, 37); roadTo(14, 37, 26, 37);
  set(15, 57, 'v'); set(25, 57, 'v'); set(20, 54, 'v'); set(10, 44, 'v'); set(30, 44, 'v'); set(20, 40, 'v');
  set(20, 35, 'c'); set(14, 37, 'c'); set(26, 37, 'c');
  // 1-2: doi bac, trai Khan Vang, dai chi huy Truong Bao
  blob(6, 24, 3, 'f'); blob(34, 24, 3, 'f'); blob(6, 12, 2, 'm'); blob(34, 12, 2, 'm');
  blob(15, 18, 2, 'f'); blob(25, 18, 2, 'f');
  rect(15, 3, 11, 7, 'p'); rect(19, 9, 3, 23, 'r');
  roadTo(20, 27, 12, 21); roadTo(20, 27, 28, 21);
  roadTo(12, 21, 14, 10); roadTo(28, 21, 26, 10);
  set(20, 5, 'c'); set(14, 10, 'c'); set(26, 10, 'c'); set(12, 21, 'c'); set(28, 21, 'c'); set(20, 26, 'v');
  for (let y = 29; y <= 35; y++) for (let x = 19; x <= 21; x++) if (g[y][x] === 'm' || g[y][x] === 'w') g[y][x] = 'r';
  return done();
}
function buildMap1Props(){
  const P = [], add = (type, tx, ty, scale = 1.0, flipX = false) => P.push({type, tx, ty, scale, flipX});
  for (const [px, py] of [[6,56],[8,58],[6,60],[32,56],[34,58],[32,60],[13,52],[27,52],[16,60],[24,60]])
    add('peach_tree', px, py, 1.05, px > 20);
  add('inn_tavern', 14.5, 57.2, 1.05); add('market_stall', 25.5, 57.2, 0.95, true);
  add('stone_well', 20, 54, 0.95); add('horse_stable', 17.5, 59.2, 1.0);
  add('wheat_field', 11.5, 59.5, 1.12); add('wheat_field', 28.5, 59.5, 1.12, true);
  add('river_dock', 15.5, 48.4, 1.05); add('river_dock', 24.5, 48.4, 1.05, true);
  add('small_boat', 16.2, 48.8, 0.92); add('small_boat', 23.8, 48.6, 0.92, true);
  for (const [wx, wy] of [[7,46],[13,49],[27,49],[33,46]]) add('willow_tree', wx, wy, 1.02, wx > 20);
  add('treasure_chest', 6, 52, 1.0); add('treasure_chest', 33, 43, 1.0, true);
  add('broken_cart', 17.5, 43.5, 0.95); add('caltrop_trap', 20, 42, 1.0);
  for (const px of [15, 16.5, 23.5, 25]) add('palisade_h', px, 38.2, 1.0);
  add('palisade_gate', 20, 38.2, 1.08); add('command_tent', 20, 34.4, 1.08);
  add('war_drum', 17.8, 36.2, 0.96); add('banner_camp', 22.3, 36.2, 0.95, true);
  add('torch_post', 18.2, 37.8, 0.95); add('torch_post', 21.8, 37.8, 0.95, true);
  add('fortress_gate', 20, 31.0, 1.15); add('castle_wall', 16.5, 31.2, 1.05); add('castle_wall', 23.5, 31.2, 1.05);
  add('stone_well', 20, 26, 0.95);
  add('beacon_tower', 11, 21, 1.05); add('beacon_tower', 29, 21, 1.05, true);
  add('ballista', 18.2, 16.6, 0.98); add('ballista', 21.8, 16.6, 0.98, true);
  add('treasure_chest', 32, 12, 1.0, true);
  for (const [dx, dy] of [[9,25],[31,25],[14,14],[26,14]]) add('dead_tree', dx, dy, 1.0, dx > 20);
  add('command_tent', 20, 4.8, 1.18); add('banner_camp', 16.5, 6.2, 1.0); add('banner_camp', 23.5, 6.2, 1.0, true);
  add('brazier_fire', 17.6, 8.2, 0.95); add('brazier_fire', 22.4, 8.2, 0.95, true);
  add('weapon_rack', 15.5, 9.4, 0.95); add('supply_cart', 24.5, 9.4, 0.95, true);
  return P;
}

const DUAL_CHAPTERS = {
  1: {
    pos: 1,
    title: 'Chương 1 — Vườn Đào Kết Nghĩa (1-1 → 1-2)',
    sub: 'Bản đồ kép 40×64: Cứu làng U Châu hạ Trình Viễn Chí → Vượt cổng bắc phá trại hạ Trương Bảo!',
    turns: 60, reward: 2000,
    stage1Theme: 'autumn', stage2Theme: 'autumn',
    stage1Label: 'Làng U Châu', stage2Label: 'Trại Khăn Vàng',
    stage1Boss: 'trinhvienchi', stage2Boss: 'zhangbao',
    gateHint: '🔒 MAP 1-2: Hạ Trình Viễn Chí mở Cổng Bắc',
    unlockTitle: 'MAP 1-2 MỞ KHÓA: TRẠI KHĂN VÀNG!',
    unlockSub: 'Làng U Châu đã yên! Toàn quân tiếp tế (+4 HP, +250 vàng) — Kéo thẳng lên bắc phá trại hạ Trương Bảo!',
    unlockGold: 250, panTarget: [20, 6],
    obj1: '[1-1] Vượt sông cứu làng U Châu, hạ Trình Viễn Chí (Boss 1-1) để mở Cổng Bắc tiến lên Map 1-2!',
    obj2: '[1-2] Phá trại Khăn Vàng trên đồi bắc, hạ Trương Bảo tại đài chỉ huy!',
    slots: [[20,59],[18,60],[22,60],[20,61],[19,58],[21,58],[17,59]],
    zone: [15, 56, 25, 62],
    buildGrid: buildMap1Grid, buildProps: buildMap1Props,
    stage1Enemies: [
      {id:'dengmou', x:10, y:44, troops:['bo','thuong']},
      {id:'batai', x:30, y:44, troops:['bo','cung']},
      {id:'trinhvienchi', x:20, y:35, troops:['ky','bo','cung']},
    ],
    stage2Enemies: [
      {id:'caothang', x:12, y:21, troops:['ky','bo']},
      {id:'truongmanthanh', x:28, y:21, troops:['muu','cung']},
      {id:'zhangliang', x:20, y:14, troops:['muu','thuong']},
      {id:'zhangbao', x:20, y:5, troops:['muu','cung','bo']},
    ],
    interactables: [
      {id:'c1_w', type:'chest', x:6, y:52, stage:1, gold:200, label:'Rương Báu Vườn Đào'},
      {id:'c1_e', type:'chest', x:33, y:43, stage:1, gold:200, label:'Rương Báu Bến Sông'},
      {id:'w1_s', type:'well',  x:20, y:54, stage:1, heal:4, label:'Giếng Làng U Châu'},
      {id:'d1_1', type:'drum',  x:18, y:36, stage:1, label:'Trống Chiến Lệnh'},
      {id:'w1_2', type:'well',  x:20, y:26, stage:2, heal:4, label:'Suối Đồi Bắc'},
      {id:'b1_w', type:'beacon',x:11, y:21, stage:2, gold:150, label:'Đài Phong Hỏa Tây'},
      {id:'b1_e', type:'beacon',x:29, y:21, stage:2, gold:150, label:'Đài Phong Hỏa Đông'},
      {id:'c1_2', type:'chest', x:32, y:12, stage:2, gold:300, label:'Kho Báu Trại Khăn Vàng'},
    ],
  },
  2: {
    pos: 2,
    title: 'Chương 2 — Đại Chiến Khăn Vàng (2-1 → 2-2)',
    sub: 'Bản đồ kép 40×64: Phá Trại Gỗ hạ Trương Bảo → Kéo thẳng lên Thánh Đàn hạ Trương Giác!',
    turns: 65, reward: 2400,
    stage1Theme: 'autumn', stage2Theme: 'mountain',
    stage1Label: 'Tiền Tuyến', stage2Label: 'Thánh Đàn',
    stage1Boss: 'zhangbao', stage2Boss: 'zhangjiao',
    gateHint: '🔒 MAP 2-2: Hạ Trương Bảo mở Cửa Ải Bắc',
    unlockTitle: 'MAP 2-2 MỞ KHÓA: THÁNH ĐÀN TRƯƠNG GIÁC!',
    unlockSub: 'Cổng Ải Bắc đã vỡ! Toàn quân tiếp tế (+4 HP, +300 vàng) — Kéo thẳng lên đỉnh thác hạ Trương Giác!',
    unlockGold: 300, panTarget: [20, 6],
    obj1: '[2-1] Vượt sông phá trại gỗ, hạ Trương Bảo (Boss 2-1) để mở Ải Bắc tiến lên Map 2-2!',
    obj2: '[2-2] Vượt Thác Đèo Bắc, dập Đài Phong Hỏa và hạ Trương Giác tại Thất Tinh Đàn!',
    slots: [[20,59],[18,60],[22,60],[20,61],[19,58],[21,58],[17,59]],
    zone: [15, 56, 25, 62],
    buildGrid: buildMap2Grid, buildProps: buildMap2Props,
    stage1Enemies: [
      {id:'dengmou', x:9, y:46, troops:['ky','thuong']},
      {id:'trinhvienchi', x:31, y:46, troops:['cung','bo']},
      {id:'banhthoat', x:20, y:42, troops:['thuong','bo']},
      {id:'batai', x:13, y:36, troops:['bo','cung']},
      {id:'zhangbao', x:20, y:34, troops:['muu','cung','bo']},
    ],
    stage2Enemies: [
      {id:'caothang', x:11, y:22, troops:['ky','bo']},
      {id:'truongmanthanh', x:29, y:22, troops:['muu','cung']},
      {id:'zhangliang', x:20, y:14, troops:['muu','thuong']},
      {id:'quanhai', x:13, y:8, troops:['bo','thuong']},
      {id:'zhangjiao', x:20, y:5, troops:['muu','cung','bo']},
    ],
    interactables: [
      {id:'c2_w', type:'chest', x:6, y:53, stage:1, gold:250, label:'Rương Báu Rừng Trúc'},
      {id:'c2_e', type:'chest', x:33, y:44, stage:1, gold:250, label:'Rương Báu Bến Sông'},
      {id:'w2_s', type:'well',  x:15, y:55, stage:1, heal:4, label:'Giếng Đá Làng Nam'},
      {id:'w2_m', type:'well',  x:20, y:41, stage:1, heal:4, label:'Giếng Tiền Đồn'},
      {id:'d2_1', type:'drum',  x:18, y:35, stage:1, label:'Trống Chiến Lệnh'},
      {id:'w2_2', type:'well',  x:20, y:26, stage:2, heal:4, label:'Suối Đá Thác Bắc'},
      {id:'b2_w', type:'beacon',x:10, y:22, stage:2, gold:150, label:'Đài Phong Hỏa Tây'},
      {id:'b2_e', type:'beacon',x:30, y:22, stage:2, gold:150, label:'Đài Phong Hỏa Đông'},
      {id:'c2_2', type:'chest', x:32, y:13, stage:2, gold:350, label:'Kho Báu Thánh Đàn'},
    ],
  },
  3: {
    pos: 3,
    title: 'Chương 3 — Tỷ Thủy Quan → Hổ Lao Quan (3-1 → 3-2)',
    sub: 'Bản đồ kép 40×64: Chém Hoa Hùng phá Tỷ Thủy Quan → Kéo thẳng lên Hổ Lao Quan chiến Lữ Bố!',
    turns: 65, reward: 2800,
    stage1Theme: 'mountain', stage2Theme: 'mountain',
    stage1Label: 'Tỷ Thủy Quan', stage2Label: 'Hổ Lao Quan',
    stage1Boss: 'huaxiong', stage2Boss: 'lubu',
    gateHint: '🔒 MAP 3-2: Hạ Hoa Hùng mở Ải Hổ Lao',
    unlockTitle: 'MAP 3-2 MỞ KHÓA: ĐẠI MÔN HỔ LAO QUAN!',
    unlockSub: 'Hoa Hùng đã gục! Toàn quân tiếp tế (+4 HP, +350 vàng) — Tiến lên Hổ Lao Quan quyết chiến Lữ Bố!',
    unlockGold: 350, panTarget: [20, 8],
    obj1: '[3-1] Xuyên hẻm đá đỏ Tỷ Thủy Quan, hạ Hoa Hùng (Boss 3-1) để mở cửa tiến lên Hổ Lao Quan!',
    obj2: '[3-2] Đột phá Đại Môn Hổ Lao Quan, đánh bại Chiến Thần Lữ Bố tại quảng trường đá!',
    slots: [[20,59],[18,60],[22,60],[20,61],[19,58],[21,58],[17,59]],
    zone: [15, 56, 25, 62],
    buildGrid: buildMap3Grid, buildProps: buildMap3Props,
    stage1Enemies: [
      {id:'truongte', x:11, y:47, troops:['ky','bo']},
      {id:'quachty',  x:28, y:47, troops:['ky','cung']},
      {id:'lithoi',   x:20, y:42, troops:['thuong','bo']},
      {id:'huaxiong', x:20, y:34, troops:['bo','ky','thuong']},
    ],
    stage2Enemies: [
      {id:'phantru',  x:20, y:19, troops:['bo','thuan']},
      {id:'batai',    x:12, y:10, troops:['thuong','cung']},
      {id:'zhanghe',  x:28, y:10, troops:['ky','bo']},
      {id:'lubu',     x:20, y:7,  troops:['ky','truongthuong','cung']},
    ],
    interactables: [
      {id:'c3_w', type:'chest', x:10, y:50, stage:1, gold:250, label:'Rương Quân Nhu Tây Lương'},
      {id:'c3_e', type:'chest', x:30, y:42, stage:1, gold:250, label:'Rương Chiến Lợi Phẩm'},
      {id:'w3_1', type:'well',  x:20, y:49, stage:1, heal:4, label:'Giếng Đá Hẻm Núi'},
      {id:'d3_1', type:'drum',  x:18, y:35, stage:1, label:'Trống Trận Tỷ Thủy'},
      {id:'b3_w', type:'beacon',x:16, y:31, stage:2, gold:150, label:'Đài Phong Hỏa Tây'},
      {id:'b3_e', type:'beacon',x:24, y:31, stage:2, gold:150, label:'Đài Phong Hỏa Đông'},
      {id:'w3_2', type:'well',  x:20, y:25, stage:2, heal:4, label:'Suối Chân Thành Hổ Lao'},
      {id:'c3_2', type:'chest', x:11, y:6,  stage:2, gold:400, label:'Kho Vũ Khí Đổng Trác'},
    ],
  },
  4: {
    pos: 4,
    title: 'Chương 4 — Từ Châu → Đêm Tập Kích Ô Sào (4-1 → 4-2)',
    sub: 'Bản đồ kép 40×64: Triệu Vân gia nhập phá vây Từ Châu → Vượt cầu đá tập kích đêm Ô Sào!',
    turns: 65, reward: 3200,
    join: ['zhaoyun'],
    stage1Theme: 'city_siege', stage2Theme: 'night_raid',
    stage1Label: 'Thành Từ Châu', stage2Label: 'Đêm Ô Sào',
    stage1Boss: 'vienthuat', stage2Boss: 'yuanshao',
    gateHint: '🔒 MAP 4-2: Hạ Viên Thuật vượt Cầu Đá sang Ô Sào',
    unlockTitle: 'MAP 4-2 MỞ KHÓA: ĐÊM HỎA CÔNG Ô SÀO!',
    unlockSub: 'Vòng vây Từ Châu đã tan! Màn đêm buông xuống (+4 HP, +350 vàng) — Vượt cầu đốt kho lương hạ Viên Thiệu!',
    unlockGold: 350, panTarget: [20, 9],
    obj1: '[4-1] Phá vòng vây Thành Từ Châu, hạ Viên Thuật (Boss 4-1) giữ Cầu Đá Bắc để sang Ô Sào!',
    obj2: '[4-2] Tập kích đêm Ô Sào, đốt các Kho Lương và hạ Viên Thiệu tại doanh trại bắc!',
    slots: [[20,48],[18,49],[22,49],[20,50],[19,47],[21,47],[17,48]],
    zone: [14, 43, 26, 53],
    buildGrid: buildMap4Grid, buildProps: buildMap4Props,
    stage1Enemies: [
      {id:'taonhan',   x:7,  y:48, troops:['bo','thuong']},
      {id:'hahoudon',  x:33, y:48, troops:['ky','bo']},
      {id:'taothuan',  x:20, y:59, troops:['ky','cung']},
      {id:'vienthuat', x:20, y:34, troops:['muu','bo','cung']},
    ],
    stage2Enemies: [
      {id:'guotu',        x:10, y:14, troops:['muu','bo']},
      {id:'phungky',      x:30, y:14, troops:['muu','cung']},
      {id:'thuanvuquynh', x:20, y:14, troops:['ky','bo']},
      {id:'caolam',       x:14, y:9,  troops:['bo','thuong']},
      {id:'yuanshao',     x:20, y:6,  troops:['bo','thuan','cung']},
    ],
    interactables: [
      {id:'w4_1', type:'well',   x:24, y:45, stage:1, heal:4, label:'Giếng Thành Từ Châu'},
      {id:'c4_1', type:'chest',  x:6,  y:53, stage:1, gold:300, label:'Rương Quân Lương Từ Châu'},
      {id:'w4_2', type:'well',   x:20, y:25, stage:2, heal:4, label:'Giếng Rừng Đêm'},
      {id:'g4_w', type:'beacon', x:10, y:14, stage:2, gold:200, label:'Kho Lương Ô Sào Tây'},
      {id:'g4_m', type:'beacon', x:20, y:14, stage:2, gold:200, label:'Kho Lương Ô Sào Trung'},
      {id:'g4_e', type:'beacon', x:30, y:14, stage:2, gold:200, label:'Kho Lương Ô Sào Đông'},
      {id:'c4_2', type:'chest',  x:33, y:9,  stage:2, gold:400, label:'Kho Báu Viên Thiệu'},
    ],
  },
  5: {
    pos: 5,
    title: 'Chương 5 — Xích Bích → Kinh Châu (5-1 → 5-2 · Chia 3 Phe)',
    sub: 'Đại chiến cuối trước khi Chia 3 Phe! Gia Cát Lượng & Chu Du hỏa công Xích Bích → Công hạ Kinh Châu!',
    turns: 70, reward: 4000,
    join: ['zhugeliang', 'chudu'],
    stage1Theme: 'night_raid', stage2Theme: 'city_siege',
    stage1Label: 'Xích Bích', stage2Label: 'Kinh Châu',
    stage1Boss: 'thaimo', stage2Boss: 'caocao',
    gateHint: '🔒 MAP 5-2: Hạ Thái Mạo đổ bộ Thành Kinh Châu',
    unlockTitle: 'MAP 5-2 MỞ KHÓA: THÀNH CỔ KINH CHÂU!',
    unlockSub: 'Liên hoàn thuyền bốc cháy! Đổ bộ bờ bắc (+4 HP, +400 vàng) — Hạ Tào Tháo định đoạt Thiên Hạ Chia Ba!',
    unlockGold: 400, panTarget: [20, 8],
    obj1: '[5-1] Đánh xuyên Liên Hoàn Thuyền Xích Bích, hạ Đô Đốc Thái Mạo (Boss 5-1) đổ bộ bờ bắc!',
    obj2: '[5-2] Tiến công Thành Cổ Kinh Châu, hạ Tào Tháo để mở đại cục Thiên Hạ Chia Ba (Chọn 3 Phe)!',
    slots: [[20,58],[18,59],[22,59],[20,60],[19,57],[21,57],[17,58]],
    zone: [15, 55, 25, 61],
    buildGrid: buildMap5Grid, buildProps: buildMap5Props,
    stage1Enemies: [
      {id:'hoangto',  x:10, y:47, troops:['cung','bo']},
      {id:'taothuan', x:30, y:47, troops:['ky','bo']},
      {id:'xuhuang',  x:20, y:42, troops:['bo','thuong']},
      {id:'thaimo',   x:20, y:36, troops:['cung','muu','bo']},
    ],
    stage2Enemies: [
      {id:'zhangliao', x:12, y:12, troops:['ky','thuong']},
      {id:'taonhan',   x:28, y:12, troops:['bo','thuan']},
      {id:'hahoudon',  x:20, y:17, troops:['ky','bo']},
      {id:'caocao',    x:20, y:7,  troops:['bo','ky','muu']},
    ],
    interactables: [
      {id:'c5_1', type:'chest',  x:7,  y:56, stage:1, gold:300, label:'Rương Quân Nhu Giang Đông'},
      {id:'b5_w', type:'beacon', x:16, y:31, stage:2, gold:200, label:'Đài Phong Hỏa Bến Bắc'},
      {id:'b5_e', type:'beacon', x:24, y:31, stage:2, gold:200, label:'Đài Phong Hỏa Bến Đông'},
      {id:'w5_2', type:'well',   x:20, y:27, stage:2, heal:4, label:'Giếng Ngoại Thành Kinh Châu'},
      {id:'c5_w', type:'chest',  x:11, y:7,  stage:2, gold:400, label:'Kho Báu Tây Kinh Châu'},
      {id:'c5_e', type:'chest',  x:29, y:7,  stage:2, gold:400, label:'Kho Báu Đông Kinh Châu'},
    ],
  },
};

// Ensure Quản Hợi exists in ENEMY_DEFS
try {
  if (typeof ENEMY_DEFS !== 'undefined' && !ENEMY_DEFS.quanhai) {
    ENEMY_DEFS.quanhai = {
      name: 'Quản Hợi', title: 'Mãnh Tướng Khăn Vàng',
      hp: 34, at: 13, df: 10, move: 5, aura: 2,
      skill: 'Hoàng Cân Phá Trận', skillDesc: 'Đại đao càn quét hạng nặng tầm gần'
    };
  }
} catch (e) {}

function applyAllDualChapters(){
  try {
    const chs = global.__TUYENDAI && global.__TUYENDAI.chapters;
    if (!chs) return false;
    for (const posKey of Object.keys(DUAL_CHAPTERS)) {
      const cfg = DUAL_CHAPTERS[posKey];
      const ch = chs.find(c => c.route === 'common' && c.pos === cfg.pos);
      if (!ch) continue;
      ch.title = cfg.title;
      ch.obj = cfg.obj1;
      ch.sub = cfg.sub;
      ch.turns = cfg.turns;
      ch.reward = cfg.reward;
      ch.objType = null;   // Pure Dual-Stage Boss victory progression
      ch.points = null;
      ch.surviveTurns = null;
      if (cfg.join) ch.join = cfg.join.slice();
      ch.map = cfg.buildGrid();
      ch.slots = cfg.slots.map(s => s.slice());
      ch._zone = cfg.zone.slice();
      ch.enemies = cfg.stage1Enemies.map(e => ({...e, troops: e.troops.slice()}));
      ch.reinforce = null;
      ch.bosses = [...cfg.stage1Enemies.map(e => e.id), ...cfg.stage2Enemies.map(e => e.id)];
      ch._big5 = true;
      ch._dualStage40x64 = true;
      ch._dualCfg = cfg;
      ch._activeTheme = cfg.stage1Theme;
      ch._customProps = cfg.buildProps();
    }
    return true;
  } catch (e) {
    console.warn('[DualStageCampaign] applyAllDualChapters error:', e);
    return false;
  }
}

let fogAlpha = 1.0;
let fogFading = false;

function showPhaseBanner(title, sub){
  try {
    let el = document.getElementById('dualPhaseBanner');
    if (el) el.remove();
    el = document.createElement('div');
    el.id = 'dualPhaseBanner';
    el.style.cssText =
      'position:fixed;inset:0;z-index:120;display:flex;align-items:center;justify-content:center;' +
      'pointer-events:none;background:radial-gradient(circle,rgba(255,190,70,.22) 0%,rgba(8,6,4,.74) 72%);';
    el.innerHTML =
      '<div style="width:92%;max-width:365px;padding:18px 16px;border-radius:14px;text-align:center;' +
      'background:linear-gradient(180deg,rgba(42,24,10,.96),rgba(16,10,6,.97));' +
      'border:2px solid #f2c45a;box-shadow:0 0 32px rgba(242,196,90,.45);">' +
      '<div style="font-size:11px;letter-spacing:2px;color:#ffd97d;font-weight:800;margin-bottom:4px;">⚔ MỞ RỘNG CHIẾN TUYẾN LIỀN MẠCH ⚔</div>' +
      '<div style="font-size:18px;font-weight:900;color:#fff4d2;margin-bottom:6px;">' + title + '</div>' +
      '<div style="font-size:12.5px;color:#e0cca2;line-height:1.45;">' + sub + '</div>' +
      '</div>';
    document.body.appendChild(el);
    setTimeout(() => {
      if (el) { el.style.transition = 'opacity .55s'; el.style.opacity = '0'; }
      setTimeout(() => { if (el && el.parentNode) el.remove(); }, 600);
    }, 3100);
  } catch (e) {}
}

function smoothPanTo(tx, ty, durationMs, cb){
  try {
    const wrap = $('mapWrap');
    if (!wrap) { if (cb) cb(); return; }
    const startX = camX, startY = camY;
    const targetX = Math.max(0, Math.min(Math.max(0, tile * W - wrap.clientWidth), (tx + 0.5) * tile - wrap.clientWidth / 2));
    const targetY = Math.max(0, Math.min(Math.max(0, tile * H - wrap.clientHeight), (ty + 0.5) * tile - wrap.clientHeight / 2));
    const t0 = performance.now();
    function step(now){
      const p = Math.min(1, (now - t0) / durationMs);
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      camX = startX + (targetX - startX) * ease;
      camY = startY + (targetY - startY) * ease;
      try { drawMap(); } catch (e) {}
      if (p < 1) requestAnimationFrame(step);
      else if (cb) cb();
    }
    requestAnimationFrame(step);
  } catch (e) { if (cb) cb(); }
}

function spawnStage2Army(b, cfg){
  for (const e of cfg.stage2Enemies) {
    const d = (typeof ENEMY_DEFS !== 'undefined' && ENEMY_DEFS[e.id]) || null;
    if (!d) continue;
    const u = enemyUnit(e);
    if (e.id === 'quanhai') { u.sprite = 'huaxiong'; u.portrait = 'huaxiong'; }
    u.maxHp = 10; u.hp = 10;
    u._active = false;
    u._home = {x: u.x, y: u.y};
    u._stage2 = true;
    b.units.push(u);
    const beforeLen = b.units.length;
    addEnemyTroops(b.units, e);
    for (let i = beforeLen; i < b.units.length; i++) {
      const t = b.units[i];
      t.maxHp = 10; t.hp = 10;
      t._active = false;
      t._home = {x: t.x, y: t.y};
      t._stage2 = true;
    }
  }
}

function unlockDualStage2(){
  const cfg = getDualCfg();
  const b = B();
  if (!cfg || !b || b._dualStage === 2) return false;
  b._dualStage = 2;
  b._dualStage2Turn = b.turn;

  // 1. Spawn entire Stage X-2 army!
  spawnStage2Army(b, cfg);

  // 2. Forward Resupply: +4 HP to all surviving player units + gold bonus
  for (const u of alive()) {
    if (u.faction === 'player') {
      const heal = Math.min(4, u.maxHp - u.hp);
      if (heal > 0) {
        u.hp += heal;
        try { addFloat(u.x, u.y, '+' + heal + ' HP', '#7dff9b'); } catch (e) {}
      }
    }
  }
  b.goldEarned = (b.goldEarned || 0) + (cfg.unlockGold || 300);

  // 3. Switch atmosphere dynamically (e.g. Dusk -> Night Raid in Map 4, Night -> City Siege in Map 5)!
  const ch = curChapter();
  if (ch) {
    ch.obj = cfg.obj2;
    ch._activeTheme = cfg.stage2Theme;
  }
  try { updateTop(); } catch (e) {}

  // 4. Dissolve fog smoothly + Banner + Camera sweep up to Stage X-2 Boss!
  fogFading = true;
  const fadeStart = performance.now();
  function fadeStep(now){
    fogAlpha = Math.max(0, 1 - (now - fadeStart) / 1100);
    try { drawMap(); } catch (e) {}
    if (fogAlpha > 0) requestAnimationFrame(fadeStep);
    else fogFading = false;
  }
  requestAnimationFrame(fadeStep);

  showPhaseBanner(cfg.unlockTitle, cfg.unlockSub);
  try { if (typeof SFX !== 'undefined' && SFX.win) SFX.win(); } catch (e) {}

  const [ptx, pty] = cfg.panTarget || [20, 7];
  setTimeout(() => {
    smoothPanTo(ptx, pty, 1250, () => {
      setTimeout(() => {
        const pg = alive().filter(u => u.faction === 'player' && u.general);
        const cx = pg.length ? pg.reduce((s, u) => s + u.x, 0) / pg.length : 20;
        const cy = pg.length ? pg.reduce((s, u) => s + u.y, 0) / pg.length : 34;
        smoothPanTo(cx, Math.max(26, cy - 3), 900);
      }, 950);
    });
  }, 450);

  try { if (typeof save === 'function') save(); } catch (e) {}
  return true;
}

function checkInteractablesFor(u){
  const cfg = getDualCfg();
  if (!cfg || !u || u.dead || u.faction !== 'player') return;
  const b = B(); if (!b) return;
  b._dualUsed = b._dualUsed || {};
  const stage = b._dualStage || 1;
  for (const it of (cfg.interactables || [])) {
    if (it.stage > stage) continue;
    if (Math.abs(u.x - it.x) + Math.abs(u.y - it.y) > 1) continue;
    if (it.type === 'chest' && !b._dualUsed[it.id]) {
      b._dualUsed[it.id] = true;
      b.goldEarned = (b.goldEarned || 0) + it.gold;
      try { addFloat(u.x, u.y, '+' + it.gold + '💰', '#ffd966'); } catch (e) {}
      try { toast('💎 Mở ' + it.label + ': +' + it.gold + ' vàng!'); } catch (e) {}
      try { if (typeof SFX !== 'undefined' && SFX.win) SFX.win(); } catch (e) {}
    } else if (it.type === 'well') {
      const uk = it.id + ':' + u.uid;
      if (!b._dualUsed[uk] && u.hp < u.maxHp) {
        b._dualUsed[uk] = true;
        const h = Math.min(it.heal, u.maxHp - u.hp);
        u.hp += h;
        try { addFloat(u.x, u.y, '+' + h + ' HP', '#7dff9b'); } catch (e) {}
        try { toast('💧 ' + u.name + ' hồi phục tại ' + it.label + ' (+' + h + ' HP)!'); } catch (e) {}
      }
    } else if (it.type === 'drum' && !b._dualUsed[it.id]) {
      b._dualUsed[it.id] = true;
      for (const a of alive()) if (a.faction === 'player') a.atkUp = Math.max(a.atkUp || 0, 2);
      try { addFloat(u.x, u.y, '⚔ SĨ KHÍ +2', '#ffbe55'); } catch (e) {}
      try { toast('🥁 Đánh ' + it.label + ' — Toàn quân tăng Công 2 lượt!'); } catch (e) {}
    } else if (it.type === 'beacon' && !b._dualUsed[it.id]) {
      b._dualUsed[it.id] = true;
      b.goldEarned = (b.goldEarned || 0) + it.gold;
      try { addFloat(u.x, u.y, '🔥 +' + it.gold + '💰', '#8fe3ff'); } catch (e) {}
      try { toast('🔥 Đã phá ' + it.label + ' (+' + it.gold + ' vàng)!'); } catch (e) {}
    }
  }
}

// Fog-of-War & Locked Pass Barrier Overlay
global.__DUAL_DRAW_OVERLAY = function(ctx, wrap){
  const cfg = getDualCfg();
  if (!cfg) return;
  const b = B(); if (!b) return;
  const stage = b._dualStage || 1;
  if (stage === 1 || fogFading) {
    const a = stage === 1 ? 1.0 : fogAlpha;
    if (a <= 0.01) return;
    const c = $('map');
    const sx = c.width / (wrap.clientWidth || 375);
    const sy = c.height / (wrap.clientHeight || 553);
    ctx.save();
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.translate(-camX, -camY);
    const splitPx = SPLIT_Y * tile, mapWpx = W * tile;
    const grad = ctx.createLinearGradient(0, splitPx - tile * 3, 0, splitPx + tile * 1.4);
    grad.addColorStop(0, `rgba(14, 18, 26, ${0.88 * a})`);
    grad.addColorStop(0.7, `rgba(22, 26, 36, ${0.72 * a})`);
    grad.addColorStop(1, 'rgba(22, 26, 36, 0)');
    ctx.fillStyle = `rgba(14, 18, 26, ${0.88 * a})`;
    ctx.fillRect(0, 0, mapWpx, Math.max(0, splitPx - tile * 3));
    ctx.fillStyle = grad;
    ctx.fillRect(0, splitPx - tile * 3, mapWpx, tile * 4.4);

    // Seal line across the Pass Gate
    const gx = 18 * tile, gw = 5 * tile, gy = 31.8 * tile;
    ctx.strokeStyle = `rgba(255, 198, 86, ${0.85 * a})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + gw, gy); ctx.stroke();
    ctx.setLineDash([]);

    // Clear floating badge over the gate (clear of top HUD)
    const bx = 20.5 * tile, by = 31.3 * tile;
    ctx.fillStyle = `rgba(20, 14, 8, ${0.92 * a})`;
    ctx.strokeStyle = `rgba(242, 196, 90, ${0.95 * a})`;
    ctx.lineWidth = 1.6;
    const bw = 250, bh = 30;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 8) : ctx.rect(bx - bw / 2, by - bh / 2, bw, bh);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = `rgba(255, 232, 155, ${a})`;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(cfg.gateHint, bx, by);
    ctx.restore();
  }
};
global.__CH2_DRAW_OVERLAY = global.__DUAL_DRAW_OVERLAY;

function installHooks(){
  if (global.__DUAL_CAMPAIGN_INSTALLED) return;
  applyAllDualChapters();

  // 1. Lock y < 32 during Stage X-1
  if (typeof terrainCost === 'function') {
    const _prevTC = terrainCost;
    terrainCost = function(u, x, y){
      if (getDualCfg()) {
        const b = B();
        if (b && (b._dualStage || 1) === 1 && y < SPLIT_Y) return 999;
      }
      return _prevTC.apply(this, arguments);
    };
  }

  // 2. Rapid March (+2 MOV when out of combat >6 tiles from any enemy)
  if (typeof reachable === 'function') {
    const _prevReach = reachable;
    reachable = function(u){
      if (getDualCfg() && u && u.faction === 'player') {
        const nearEnemy = alive().some(e => e.faction === 'enemy' && dist(u, e) <= 6);
        if (!nearEnemy) {
          const origMov = u.move;
          u.move = origMov + 2;
          try { return _prevReach.apply(this, arguments); }
          finally { u.move = origMov; }
        }
      }
      return _prevReach.apply(this, arguments);
    };
  }

  // 3. Clamp camera cleanly to Stage X-1 until Stage X-2 unlocks
  if (typeof clampCam === 'function') {
    const _prevClamp = clampCam;
    clampCam = function(){
      _prevClamp.apply(this, arguments);
      if (getDualCfg()) {
        const b = B();
        if (b && !b.prep && (b._dualStage || 1) === 1 && !fogFading) {
          const minCamY = Math.max(0, (SPLIT_Y - 2.5) * tile);
          if (camY < minCamY) camY = minCamY;
        }
      }
    };
  }

  // 4. Reset Stage X-1 cleanly on startBattle()
  if (typeof startBattle === 'function') {
    const _prevSB = startBattle;
    startBattle = function(){
      const cfgBefore = getDualCfg();
      if (cfgBefore && curChapter()) {
        curChapter()._activeTheme = cfgBefore.stage1Theme;
        curChapter().obj = cfgBefore.obj1;
      }
      const r = _prevSB.apply(this, arguments);
      try {
        const cfg = getDualCfg();
        if (cfg && B()) {
          const b = B();
          b._dualStage = 1;
          b._dualUsed = {};
          fogAlpha = 1.0;
          fogFading = false;
          try { updateTop(); } catch (e) {}
          const anchor = cfg.slots[0] || [20, 59];
          requestAnimationFrame(() => requestAnimationFrame(() => {
            try {
              const wrap = $('mapWrap');
              if (wrap) {
                camX = (anchor[0] + 0.5) * tile - wrap.clientWidth / 2;
                camY = (anchor[1] + 0.5) * tile - wrap.clientHeight * 0.62;
                clampCam();
                drawMap();
              }
            } catch (e) {}
          }));
        }
      } catch (e) {}
      return r;
    };
  }

  // 5. Seamless Transition in checkEnd() for all Dual-Stage chapters (Maps 2, 3, 4, 5)
  if (typeof checkEnd === 'function') {
    const _prevCE = checkEnd;
    checkEnd = function(){
      const cfg = getDualCfg();
      if (cfg) {
        const b = B();
        if (b && !b.over && !b.test) {
          const lordAlive = alive().some(u => u.faction === 'player' && u.general);
          if (!lordAlive) return 'lose';
          if (b.turn > (curChapter().turns || 65)) return 'lose';

          const stage = b._dualStage || 1;
          if (stage === 1) {
            const b1Alive = alive().some(u => u.faction === 'enemy' && u.general && u.genId === cfg.stage1Boss);
            const anyEnemyGen = alive().some(u => u.faction === 'enemy' && u.general);
            if (!b1Alive || !anyEnemyGen) {
              unlockDualStage2();
              return null;
            }
            return null;
          } else {
            const b2Alive = alive().some(u => u.faction === 'enemy' && u.general && u.genId === cfg.stage2Boss);
            const anyEnemyGen = alive().some(u => u.faction === 'enemy' && u.general);
            if (!b2Alive || !anyEnemyGen) return 'win';
            return null;
          }
        }
      }
      return _prevCE.apply(this, arguments);
    };
  }

  // 6. Trigger interactive tiles on player move
  if (typeof animateMove === 'function') {
    const _prevAM = animateMove;
    animateMove = async function(u){
      const res = await _prevAM.apply(this, arguments);
      try { checkInteractablesFor(u); } catch (e) {}
      return res;
    };
  }

  // 7. Dynamic HUD header ("Chương 3-1 (Tỷ Thủy Quan)" -> "Chương 3-2 (Hổ Lao Quan)")
  if (typeof updateTop === 'function') {
    const _prevUT = updateTop;
    updateTop = function(){
      const r = _prevUT.apply(this, arguments);
      try {
        const cfg = getDualCfg();
        if (cfg && B() && !B().test) {
          const b = B(), ch = curChapter();
          const st = b._dualStage || 1;
          const lbl = st === 1 ? cfg.stage1Label : cfg.stage2Label;
          const el = $('battleTitle');
          if (el) el.textContent = `Chương ${cfg.pos}-${st} (${lbl}) · Lượt ${b.turn}/${ch.turns} · ${b.phase==='player'?'Quân ta':'Quân địch'}`;
        }
      } catch (e) {}
      return r;
    };
  }

  global.__DUAL_CAMPAIGN_INSTALLED = true;
  global.__DUAL_CAMPAIGN = {
    W: MW, H: MH, SPLIT_Y,
    CHAPTERS: DUAL_CHAPTERS,
    applyAllDualChapters,
    unlockDualStage2,
    smoothPanTo,
  };
}

installHooks();
})(typeof window !== 'undefined' ? window : globalThis);
