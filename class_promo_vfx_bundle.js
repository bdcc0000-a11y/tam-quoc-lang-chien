// ===== TAM QUỐC LÀNG CHIẾN — AAA 5-ELEMENT SPRITE EVOLUTION VFX ENGINE (v1.0) =====
// Drop-in upgrade for #cfx2: wraps around the game's pixel-sprite silhouette evolution
// (pixOldC -> pixOldW -> pixNewW -> pixNewC) with true 3D Back + Front elemental spectacles:
//   1. 'dragon'    : Rồng Bay Quấn Thân (3D Articulated Coiling Emerald/Gold Spirit Dragon)
//   2. 'lightning' : Thiên Lôi Giáng Thế (Recursive Branching Sky Bolts + Thunder Crater + Plasma Arcs)
//   3. 'fire'      : Hỏa Long Phần Thiên (Twin 3D Helical Fire Ribbons + Flame Wings + 130 Embers)
//   4. 'water'     : Thủy Long Xoáy Trời (3D Perspective Whirlpool + Tidal Tornado Ribbons + Geyser)
//   5. 'wind'      : Cuồng Phong Bát Quái (Spinning Bagua Array + Gale Ribbons + Talismans & Feathers)
(function(global){
'use strict';

const THEMES = {
  dragon:    { name:'Thanh Long Đằng Vân',  primary:'#2cf2b3', secondary:'#ffe27a', deep:'#062920', glow:'rgba(44,242,179,.85)',  badge:'🐉 Rồng Bay' },
  lightning: { name:'Thiên Lôi Giáng Thế',  primary:'#7be3ff', secondary:'#ffd84d', deep:'#160933', glow:'rgba(123,227,255,.88)', badge:'⚡ Sét Đánh' },
  fire:      { name:'Hỏa Long Phần Thiên',  primary:'#ff6b2b', secondary:'#ffe066', deep:'#360c05', glow:'rgba(255,107,43,.88)',  badge:'🔥 Lửa Bay' },
  water:     { name:'Thủy Long Xoáy Trời',  primary:'#38dcff', secondary:'#d6fbff', deep:'#062038', glow:'rgba(56,220,255,.86)',  badge:'🌊 Nước Xoáy' },
  wind:      { name:'Cuồng Phong Bát Quái', primary:'#56f5c0', secondary:'#ffe98a', deep:'#092924', glow:'rgba(86,245,192,.84)',  badge:'🌪 Bát Quái' }
};

// Automatic 60-general element mapping (works for ALL 60 generals + any future additions)
const GEN_ELEMENT = {
  // Dragon (Rồng Bay)
  guanyu:'dragon', zhaoyun:'dragon', liubei:'dragon', machao:'dragon', jiangwei:'dragon',
  guanxing:'dragon', guanping:'dragon', liushan:'dragon', sunce:'dragon',
  // Fire (Lửa Bay)
  zhangfei:'fire', zhouyu:'fire', luxun:'fire', huaxiong:'fire', hahoudon:'fire',
  dianwei:'fire', huanggai:'fire', weiyan:'fire', dengmou:'fire', xuchu:'fire',
  zhangbao_son:'fire', liaohua:'fire', taothuan:'fire',
  // Lightning (Sét Đánh)
  zhangjiao:'lightning', zhangbao:'lightning', lubu:'lightning', caocao:'lightning',
  simayi:'lightning', vienthuat:'lightning', xiahouyuan:'lightning', zhangliao:'lightning',
  xuhuang:'lightning', zhanghe:'lightning', lithoi:'lightning', yuanshao:'lightning',
  // Water (Nước Xoáy)
  sunquan:'water', ganning:'water', thaimo:'water', zhoutai:'water', lumeng:'water',
  lusu:'water', liubiao:'water', taonhan:'water', chuthuong:'water', hoangto:'water',
  // Wind / Bagua (Cuồng Phong Bát Quái)
  zhugeliang:'wind', pangtong:'wind', zhangliang:'wind', huangzhong:'wind',
  trinhvienchi:'wind', guojia:'wind', jiaxu:'wind', fazheng:'wind', xunyu:'wind',
  kongrong:'wind', taoqian:'wind'
};

function elementOf(genId, branch, tier2){
  const g = String(genId || '').toLowerCase();
  if (GEN_ELEMENT[g]) return GEN_ELEMENT[g];
  // Fallback for any other general out of 60 via deterministic hash + branch hint
  if (branch === 'B' && !tier2) return 'fire';
  const pool = ['dragon', 'lightning', 'fire', 'water', 'wind'];
  let h = 0;
  for (let i = 0; i < g.length; i++) h = (h * 31 + g.charCodeAt(i)) >>> 0;
  return pool[h % pool.length];
}

// Deterministic pseudo-random helper for consistent jagged lightning & particles
function seeded(seed){
  let s = (seed | 0) || 1337;
  return function(){
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp01(v){ return v < 0 ? 0 : v > 1 ? 1 : v; }
function easeOut(v){ const u = 1 - clamp01(v); return 1 - u*u*u; }
function easeInOut(v){ const u = clamp01(v); return u < 0.5 ? 4*u*u*u : 1 - Math.pow(-2*u+2, 3)/2; }

// Build jagged recursive lightning bolt path between (x1,y1) -> (x2,y2)
function makeBolt(x1, y1, x2, y2, disp, depth, rng){
  const segs = [];
  function subdiv(ax, ay, bx, by, d, lvl){
    if (lvl <= 0){ segs.push([ax, ay, bx, by, 1]); return; }
    const mx = (ax + bx) * 0.5 + (rng() - 0.5) * d;
    const my = (ay + by) * 0.5 + (rng() - 0.5) * d * 0.35;
    subdiv(ax, ay, mx, my, d * 0.55, lvl - 1);
    subdiv(mx, my, bx, by, d * 0.55, lvl - 1);
    if (lvl >= 2 && rng() < 0.52){
      const ang = Math.atan2(by - ay, bx - ax) + (rng() < 0.5 ? -0.58 : 0.58) * (0.6 + rng()*0.6);
      const len = Math.hypot(bx - ax, by - ay) * (0.38 + rng() * 0.35);
      const fx = mx + Math.cos(ang) * len;
      const fy = my + Math.sin(ang) * len;
      segs.push([mx, my, (mx+fx)*0.5 + (rng()-0.5)*14, (my+fy)*0.5, 0.45]);
      segs.push([(mx+fx)*0.5 + (rng()-0.5)*14, (my+fy)*0.5, fx, fy, 0.3]);
    }
  }
  subdiv(x1, y1, x2, y2, disp, depth);
  return segs;
}

function strokeBolt(ctx, segs, alpha, mainCol, coreCol){
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  // Pass 1: wide outer plasma glow
  ctx.strokeStyle = mainCol;
  for (const [x1,y1,x2,y2,w] of segs){
    ctx.globalAlpha = alpha * 0.32 * w;
    ctx.lineWidth = 16 * w;
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  }
  // Pass 2: vibrant mid glow
  ctx.strokeStyle = mainCol;
  for (const [x1,y1,x2,y2,w] of segs){
    ctx.globalAlpha = alpha * 0.82 * w;
    ctx.lineWidth = 5.5 * w;
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  }
  // Pass 3: blazing white-hot core
  ctx.strokeStyle = coreCol || '#ffffff';
  for (const [x1,y1,x2,y2,w] of segs){
    ctx.globalAlpha = alpha * w;
    ctx.lineWidth = 2.1 * w;
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  }
  ctx.restore();
}

function createEngine(element, isTier2){
  const el = THEMES[element] ? element : 'dragon';
  const th = THEMES[el];
  const goldBoost = !!isTier2;
  const mainCol = goldBoost && el === 'dragon' ? '#ffd95e' : th.primary;
  const subCol  = goldBoost ? '#fff0a8' : th.secondary;
  const rng = seeded(el.charCodeAt(0) * 997 + (goldBoost ? 77 : 13));

  // Pre-allocate rich ambient & burst particles (0 GC churn per frame!)
  const sparks = Array.from({length: goldBoost ? 120 : 95}, (_, i) => ({
    ang: rng() * Math.PI * 2,
    rad: 26 + rng() * 110,
    yOff: rng() * 240,
    spd: 0.7 + rng() * 1.6,
    sz: 1.8 + rng() * 4.2,
    ph: rng() * Math.PI * 2,
    bAng: rng() * Math.PI * 2,
    bSpd: 140 + rng() * 340,
    bLife: 0.65 + rng() * 0.75,
    col: i % 3 === 0 ? '#ffffff' : (i % 2 ? mainCol : subCol),
    kind: i % 5 // used for talismans/feathers/droplets/embers
  }));

  // Pre-generate lightning strikes with timed hit windows
  const boltSchedule = [
    { at: 460,  dur: 280, xOff: -42 },
    { at: 840,  dur: 260, xOff: 38  },
    { at: 1180, dur: 250, xOff: -14 },
    { at: 1500, dur: 460, xOff: 0, mega: true },
    { at: 2050, dur: 280, xOff: 56  }
  ];

  // Shared Ritual Ground Seal
  function drawGroundSeal(ctx, cx, baseY, t, charge, burstP, isBack){
    if (!isBack) return;
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(1, 0.34);
    ctx.globalCompositeOperation = 'lighter';

    const alpha = clamp01(t / 350) * (0.45 + 0.55 * charge);
    const maxR = (118 + 32 * charge + 18 * burstP);

    // Base glow pool
    const pool = ctx.createRadialGradient(0, 0, 8, 0, 0, maxR * 1.15);
    pool.addColorStop(0, mainCol);
    pool.addColorStop(0.55, th.glow);
    pool.addColorStop(1, 'transparent');
    ctx.fillStyle = pool;
    ctx.globalAlpha = alpha * 0.34;
    ctx.beginPath(); ctx.arc(0, 0, maxR * 1.15, 0, Math.PI * 2); ctx.fill();

    if (el === 'water'){
      // Swirling 3D Whirlpool Arms
      ctx.save();
      ctx.rotate(t * 0.0042);
      for (let arm = 0; arm < 5; arm++){
        ctx.rotate((Math.PI * 2) / 5);
        ctx.strokeStyle = arm % 2 ? '#aef4ff' : mainCol;
        ctx.lineWidth = 5;
        ctx.globalAlpha = alpha * 0.72;
        ctx.beginPath();
        for (let s = 0; s < 26; s++){
          const f = s / 25;
          const a = f * 2.6;
          const r = 18 + f * maxR;
          const px = Math.cos(a) * r, py = Math.sin(a) * r;
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    } else if (el === 'lightning'){
      // Cracked Glowing Thunder Crater
      ctx.strokeStyle = mainCol;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, maxR * 0.88, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      for (let k = 0; k < 8; k++){
        const a = (k * Math.PI) / 4 + 0.2;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a)*20, Math.sin(a)*20);
        ctx.lineTo(Math.cos(a+0.12)*maxR*0.58, Math.sin(a+0.12)*maxR*0.58);
        ctx.lineTo(Math.cos(a-0.08)*maxR*1.05, Math.sin(a-0.08)*maxR*1.05);
        ctx.stroke();
      }
    } else {
      // Bagua / Imperial Octagon / Fire Seal
      ctx.save();
      ctx.rotate(t * 0.0018);
      ctx.strokeStyle = mainCol; ctx.lineWidth = 3.2; ctx.globalAlpha = alpha * 0.88;
      ctx.beginPath(); ctx.arc(0, 0, maxR, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([14, 9]);
      ctx.strokeStyle = subCol; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, maxR * 0.82, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      // 8 Trigram bars
      for (let i = 0; i < 8; i++){
        ctx.save(); ctx.rotate((i * Math.PI) / 4);
        ctx.fillStyle = subCol;
        ctx.fillRect(-13, -maxR * 0.94, 26, 3.5);
        ctx.fillRect(-10, -maxR * 0.87, 20, 2.5);
        ctx.restore();
      }
      ctx.restore();

      // Inner counter-rotating star polygon
      ctx.save();
      ctx.rotate(-t * 0.0026);
      ctx.strokeStyle = subCol; ctx.lineWidth = 2.2; ctx.globalAlpha = alpha * 0.7;
      ctx.beginPath();
      for (let i = 0; i < 8; i++){
        const a = (i * Math.PI) / 4;
        const r = maxR * 0.64;
        if (i === 0) ctx.moveTo(Math.cos(a)*r, Math.sin(a)*r);
        else ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r);
      }
      ctx.closePath(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // 3D Helical Ribbon Renderer (used for Fire, Water, Wind — splits back z<0 & front z>=0!)
  function drawHelixRibbons(ctx, cx, cy, baseY, t, charge, burstP, isBack, count, radiusX, height, speed, widthMul){
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const steps = 34;
    const postFade = isBack ? (1 - 0.35 * clamp01((t - 2100) / 900)) : (1 - clamp01((t - 1520) / 360));
    const vis = clamp01(t / 320) * postFade;
    if (vis <= 0.01){ ctx.restore(); return; }

    for (let r = 0; r < count; r++){
      const phase0 = (r / count) * Math.PI * 2;
      const colOuter = r % 2 === 0 ? mainCol : subCol;
      for (let i = 0; i < steps - 1; i++){
        const f1 = i / (steps - 1), f2 = (i + 1) / (steps - 1);
        const a1 = phase0 + f1 * Math.PI * 4.4 - t * speed;
        const a2 = phase0 + f2 * Math.PI * 4.4 - t * speed;
        const z = Math.sin((a1 + a2) * 0.5);
        if (isBack ? z >= 0 : z < 0) continue;

        const rad1 = (radiusX * (1.15 - 0.52 * f1) + 26 * burstP) * (0.72 + 0.35 * charge);
        const rad2 = (radiusX * (1.15 - 0.52 * f2) + 26 * burstP) * (0.72 + 0.35 * charge);
        const x1 = cx + Math.cos(a1) * rad1;
        const y1 = baseY - f1 * height + Math.sin(a1) * 18;
        const x2 = cx + Math.cos(a2) * rad2;
        const y2 = baseY - f2 * height + Math.sin(a2) * 18;

        const taper = Math.sin(f1 * Math.PI);
        const depthFade = isBack ? 0.45 : 0.95;
        const w = (2 + 12 * taper) * widthMul * (isBack ? 0.8 : 1.08);

        // Outer glow stroke
        ctx.strokeStyle = colOuter;
        ctx.globalAlpha = vis * taper * depthFade * 0.45;
        ctx.lineWidth = w * 2.1;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

        // Bright hot inner ribbon
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = vis * taper * depthFade * 0.78;
        ctx.lineWidth = w * 0.55;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 3D Articulated Coiling Chinese Spirit Dragon (wide majestic serpentine sweep; Twin Dragons on Tier 2!)
  function drawSpiritDragon(ctx, cx, cy, baseY, t, burstT, isBack){
    const dragonCount = goldBoost ? 2 : 1;
    const post = t >= burstT;
    const prog = post ? clamp01((t - burstT) / 1400) : clamp01(t / burstT);
    const alpha = clamp01(t / 260);
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let dIdx = 0; dIdx < dragonCount; dIdx++){
      const segs = 46;
      const pts = [];
      const phaseShift = dIdx * Math.PI;
      const bodyCol  = dIdx === 1 ? '#ffd859' : mainCol;
      const bellyCol = dIdx === 1 ? '#fff9d6' : '#dcfff4';
      const finCol   = dIdx === 1 ? '#ff9b26' : '#ffe885';

      for (let i = 0; i < segs; i++){
        const u = i / (segs - 1); // 0 = head, 1 = tail
        let ang, rad, y, z;
        if (!post){
          // Sweeping wide 3D helix wrapping cleanly OUTSIDE sprite silhouette (below title y>=108)
          const headA = phaseShift + prog * Math.PI * 3.8 + 0.3;
          ang = headA - u * Math.PI * 2.65;
          const dive = clamp01((prog - 0.80) / 0.20);
          rad = (138 - 18 * u) * (1 - 0.55 * dive * (1 - u * 0.6));
          const climb = clamp01(prog * 1.15 - u * 0.45);
          y = Math.max(108, (baseY + 8) - climb * 215 + Math.sin(ang * 2) * 18);
          z = Math.sin(ang);
        } else {
          // Post-burst: Dragon sweeps majestically BEHIND the newly evolved sprite in a grand S-arc!
          const soar = easeOut(prog);
          const headA = phaseShift - Math.PI * 0.45 + prog * Math.PI * 2.1;
          ang = headA - u * Math.PI * 2.3;
          rad = 112 + 42 * soar + Math.sin(u * 5 + t * 0.005) * 14;
          y = Math.max(106, (cy + 10) + Math.sin(ang * 1.35) * 92 - 20 * soar);
          // Push dragon mostly behind evolved sprite after burst so sprite stays 100% clear!
          z = Math.sin(ang) - 0.72 * soar;
        }
        pts.push({ x: cx + Math.cos(ang) * rad, y, z, u });
      }

      for (let i = segs - 1; i >= 1; i--){
        const p1 = pts[i], p2 = pts[i - 1];
        const zMid = (p1.z + p2.z) * 0.5;
        if (isBack ? zMid >= 0 : zMid < 0) continue;

        const taper = Math.sin(Math.pow(1 - p2.u, 0.72) * Math.PI * 0.85 + 0.15);
        const thickness = (6 + 15 * taper) * (1 - p2.u * 0.55) * (isBack ? 0.82 : 1.05);
        const segAlpha = alpha * (1 - p2.u * 0.32) * (isBack ? 0.66 : 0.96);

        // Wide spirit mist halo
        ctx.strokeStyle = bodyCol;
        ctx.globalAlpha = segAlpha * 0.34;
        ctx.lineWidth = thickness * 2.3;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();

        // Main sinuous dragon body
        ctx.strokeStyle = bodyCol;
        ctx.globalAlpha = segAlpha * 0.92;
        ctx.lineWidth = thickness;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();

        // Bright glowing spine ridge
        ctx.strokeStyle = bellyCol;
        ctx.globalAlpha = segAlpha * 0.82;
        ctx.lineWidth = Math.max(1.8, thickness * 0.34);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();

        // Swept dorsal fin crests along back
        if (i % 3 === 0 && i < segs - 4){
          const dx = p2.x - p1.x, dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len, ny = dx / len;
          const fh = thickness * 1.1;
          ctx.fillStyle = finCol;
          ctx.globalAlpha = segAlpha * 0.88;
          ctx.beginPath();
          ctx.moveTo(p2.x, p2.y);
          ctx.lineTo(p2.x + nx * fh - dx * 0.6, p2.y + ny * fh - dy * 0.6);
          ctx.lineTo(p1.x, p1.y);
          ctx.closePath(); ctx.fill();
        }
      }

      // Fierce Horned Dragon Head
      const hd = pts[0], nk = pts[2];
      if (isBack ? hd.z < 0 : hd.z >= 0){
        const dir = Math.atan2(hd.y - nk.y, hd.x - nk.x);
        ctx.save();
        ctx.translate(hd.x, hd.y);
        ctx.rotate(dir);
        ctx.globalAlpha = alpha * (isBack ? 0.78 : 1);

        const hg = ctx.createRadialGradient(0, 0, 2, 0, 0, 40);
        hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.42, bodyCol); hg.addColorStop(1, 'transparent');
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();

        // Sculpted dragon head + jaw + mane spikes
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.moveTo(26, -2); ctx.lineTo(6, -13); ctx.lineTo(-16, -11);
        ctx.lineTo(-22, 0); ctx.lineTo(-16, 11); ctx.lineTo(6, 13); ctx.lineTo(24, 4);
        ctx.closePath(); ctx.fill();

        // Golden Antler Horns
        ctx.strokeStyle = finCol; ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(-4, -10); ctx.quadraticCurveTo(-20, -26, -38, -18);
        ctx.moveTo(-4, 10);  ctx.quadraticCurveTo(-20, 26,  -38, 18);
        ctx.stroke();

        // Flowing Twin Whiskers
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        const wv = Math.sin(t * 0.015 + dIdx) * 7;
        ctx.beginPath();
        ctx.moveTo(18, -5); ctx.quadraticCurveTo(0, -22 + wv, -26, -28 - wv);
        ctx.moveTo(18, 5);  ctx.quadraticCurveTo(0,  22 - wv, -26,  28 + wv);
        ctx.stroke();

        // Blazing Eyes
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(6, -5.5, 3.4, 0, Math.PI * 2); ctx.arc(6, 5.5, 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Blazing Flame / Phoenix Wings flaring behind the newly evolved sprite (Fire element)
  function drawFlameWings(ctx, cx, cy, bt){
    const p = easeOut(bt / 520);
    if (p <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(cx, cy + 6);
    const fade = 1 - 0.38 * clamp01((bt - 900) / 900);
    for (const side of [-1, 1]){
      ctx.save();
      ctx.scale(side * p, p);
      for (let f = 0; f < 5; f++){
        const ang = -0.58 + f * 0.25 + Math.sin(bt * 0.008 + f) * 0.05;
        const len = (155 - f * 18) * (0.85 + 0.15 * Math.sin(bt * 0.012 + f));
        ctx.save();
        ctx.rotate(ang);
        const g = ctx.createLinearGradient(0, 0, len, 0);
        g.addColorStop(0, '#fff7cc'); g.addColorStop(0.45, '#ff7b29'); g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.62 * fade;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.quadraticCurveTo(len * 0.55, -22, len, -4);
        ctx.quadraticCurveTo(len * 0.55, 16, 12, 6);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // Towering Water Geyser & Crashing Wave Crests (Water element burst)
  function drawTidalSurge(ctx, cx, baseY, bt){
    const p = easeOut(bt / 560);
    if (p <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fade = 1 - 0.45 * clamp01((bt - 750) / 950);
    // Central azure water pillar
    const pw = 66 * (1 - 0.3 * p);
    const ph = 310 * p;
    const g = ctx.createLinearGradient(cx, baseY, cx, baseY - ph);
    g.addColorStop(0, 'rgba(56,220,255,.78)'); g.addColorStop(0.6, 'rgba(180,250,255,.45)'); g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.globalAlpha = fade * 0.8;
    ctx.fillRect(cx - pw/2, baseY - ph, pw, ph);

    // Symmetrical curling wave crests
    for (const s of [-1, 1]){
      ctx.strokeStyle = '#c8fbff';
      ctx.lineWidth = 7 * (1 - 0.4 * p);
      ctx.globalAlpha = fade * 0.85;
      ctx.beginPath();
      ctx.moveTo(cx + s * 18, baseY - 12);
      ctx.bezierCurveTo(cx + s * (95 * p), baseY - 130 * p, cx + s * (160 * p), baseY - 175 * p, cx + s * (128 * p), baseY - 70 * p);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Main render entry: call with backCtx (behind #cfx2Stage) and frontCtx (in front of #cfx2Stage)
  function render(backCtx, frontCtx, W, H, t, dur, cx, cy, baseY){
    const BURST = Math.round(dur * 0.475); // ~1520ms for 3200ms ceremony
    const charge = easeOut((t - 260) / (BURST - 260));
    const post = t >= BURST;
    const bt = post ? t - BURST : 0;
    const burstP = post ? Math.max(0, 1 - bt / 620) : 0;

    backCtx.clearRect(0, 0, W, H);
    frontCtx.clearRect(0, 0, W, H);

    // === 1. BACK LAYER: Atmospheric elemental sky glow + rotating sunbeams ===
    backCtx.save();
    const bgGrad = backCtx.createRadialGradient(cx, cy, 18, cx, cy, Math.max(W, H) * 0.72);
    bgGrad.addColorStop(0, th.deep);
    bgGrad.addColorStop(0.65, '#070504');
    bgGrad.addColorStop(1, '#030202');
    backCtx.fillStyle = bgGrad;
    backCtx.fillRect(0, 0, W, H);

    // Dramatic storm clouds / sky glow for lightning
    if (el === 'lightning'){
      const cld = backCtx.createRadialGradient(cx, 30, 10, cx, 40, W * 0.65);
      cld.addColorStop(0, 'rgba(130,90,255,' + (0.28 + 0.35 * burstP) + ')');
      cld.addColorStop(1, 'transparent');
      backCtx.fillStyle = cld;
      backCtx.fillRect(0, 0, W, H * 0.5);
    }

    // Rotating radiant god-rays after burst
    if (post){
      const rayA = easeOut(bt / 320) * (goldBoost ? 0.34 : 0.24);
      backCtx.save();
      backCtx.globalCompositeOperation = 'lighter';
      backCtx.translate(cx, cy);
      backCtx.rotate(t * 0.00055);
      for (let i = 0; i < 12; i++){
        backCtx.rotate(Math.PI / 6);
        const rg = backCtx.createLinearGradient(0, 0, 0, -280);
        rg.addColorStop(0, mainCol); rg.addColorStop(1, 'transparent');
        backCtx.fillStyle = rg;
        backCtx.globalAlpha = rayA;
        backCtx.beginPath();
        backCtx.moveTo(-7, 0); backCtx.lineTo(7, 0);
        backCtx.lineTo(32, -280); backCtx.lineTo(-32, -280);
        backCtx.closePath(); backCtx.fill();
      }
      backCtx.restore();
    }
    backCtx.restore();

    // Ground ritual circle
    drawGroundSeal(backCtx, cx, baseY, t, charge, burstP, true);

    // === 2. ELEMENTAL BACK & FRONT SPECTACLES ===
    if (el === 'dragon'){
      drawSpiritDragon(backCtx, cx, cy, baseY, t, BURST, true);
      drawSpiritDragon(frontCtx, cx, cy, baseY, t, BURST, false);
    } else if (el === 'fire'){
      drawHelixRibbons(backCtx, cx, cy, baseY, t, charge, burstP, true, 3, 98, 265, 0.0068, 1.15);
      drawHelixRibbons(frontCtx, cx, cy, baseY, t, charge, burstP, false, 3, 98, 265, 0.0068, 1.15);
      if (post) drawFlameWings(backCtx, cx, cy, bt);
    } else if (el === 'water'){
      drawHelixRibbons(backCtx, cx, cy, baseY, t, charge, burstP, true, 4, 108, 275, 0.0076, 1.0);
      drawHelixRibbons(frontCtx, cx, cy, baseY, t, charge, burstP, false, 4, 108, 275, 0.0076, 1.0);
      if (post) drawTidalSurge(backCtx, cx, baseY, bt);
    } else if (el === 'wind'){
      drawHelixRibbons(backCtx, cx, cy, baseY, t, charge, burstP, true, 4, 114, 280, 0.0085, 0.85);
      drawHelixRibbons(frontCtx, cx, cy, baseY, t, charge, burstP, false, 4, 114, 280, 0.0085, 0.85);
    } else if (el === 'lightning'){
      // Timed recursive sky-to-sprite lightning bolts!
      for (let idx = 0; idx < boltSchedule.length; idx++){
        const b = boltSchedule[idx];
        const age = t - b.at;
        if (age >= 0 && age < b.dur){
          const ba = 1 - age / b.dur;
          const flick = Math.floor(age / 45);
          const brng = seeded(idx * 313 + flick * 97 + 19);
          const sx = cx + b.xOff * 1.4 + (brng() - 0.5) * 40;
          const tx = cx + b.xOff * 0.35;
          const ty = b.mega ? baseY - 8 : cy + 12;
          const segs = makeBolt(sx, -12, tx, ty, b.mega ? 62 : 48, 4, brng);
          strokeBolt(frontCtx, segs, ba, b.mega ? '#ffd84d' : mainCol, '#ffffff');
          if (b.mega){
            // Twin companion bolts on mega burst!
            strokeBolt(frontCtx, makeBolt(cx - 75, -10, cx - 18, baseY - 12, 48, 3, brng), ba * 0.9, '#7be3ff', '#ffffff');
            strokeBolt(frontCtx, makeBolt(cx + 75, -10, cx + 18, baseY - 12, 48, 3, brng), ba * 0.9, '#7be3ff', '#ffffff');
          }
        }
      }
      // Continuous crackling static arcs around white-hot sprite during charge
      if (t > 380 && t < BURST + 350){
        const flick = Math.floor(t / 65);
        const arng = seeded(flick * 521 + 7);
        for (let a = 0; a < 3; a++){
          const ang1 = arng() * Math.PI * 2;
          const ang2 = ang1 + 0.9 + arng() * 1.1;
          const r1 = 55 + arng() * 35;
          const segs = makeBolt(
            cx + Math.cos(ang1)*r1, cy + Math.sin(ang1)*r1*1.15,
            cx + Math.cos(ang2)*r1, cy + Math.sin(ang2)*r1*1.15,
            24, 3, arng
          );
          strokeBolt(frontCtx, segs, 0.72 * charge, mainCol, '#ffffff');
        }
      }
    }

    // === 3. DOUBLE SHOCKWAVE RINGS + EXPLODING PARTICLES AT EVOLUTION BURST ===
    if (post){
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      const rings = goldBoost ? 2 : 1;
      for (let r = 0; r < rings; r++){
        const rp = clamp01((bt - r * 110) / 560);
        if (rp > 0 && rp < 1){
          frontCtx.strokeStyle = r === 0 ? '#ffffff' : mainCol;
          frontCtx.lineWidth = (1 - rp) * 8;
          frontCtx.globalAlpha = (1 - rp) * 0.95;
          frontCtx.beginPath();
          frontCtx.arc(cx, cy, 24 + rp * 255, 0, Math.PI * 2);
          frontCtx.stroke();
        }
      }
      // Radial explosion sparks
      const bSec = bt / 1000;
      for (const s of sparks){
        const lp = bSec / s.bLife;
        if (lp >= 1) continue;
        const dist = s.bSpd * bSec * (1 - 0.32 * lp);
        const sx = cx + Math.cos(s.bAng) * dist;
        const sy = cy + Math.sin(s.bAng) * dist + bSec * bSec * (el === 'fire' ? -55 : 50);
        frontCtx.globalAlpha = (1 - lp) * 0.95;
        frontCtx.fillStyle = s.col;
        frontCtx.beginPath();
        frontCtx.arc(sx, sy, s.sz * (1 - lp * 0.45), 0, Math.PI * 2);
        frontCtx.fill();
      }
      frontCtx.restore();
    }

    // === 4. AMBIENT SWIRLING ELEMENTAL PARTICLES (EMBERS / DROPLETS / TALISMANS / SPARKS) ===
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    const ambA = clamp01(t / 300) * (post ? 0.75 : 1);
    for (const s of sparks){
      const yCycle = ((s.yOff + t * 0.14 * s.spd * (0.6 + 1.1 * charge)) % 270);
      const a = s.ang + t * 0.0028 * (el === 'wind' ? 1.8 : 1.0);
      const rx = s.rad * (0.8 + 0.35 * (1 - yCycle / 270));
      const x = cx + Math.cos(a) * rx;
      const y = baseY + 12 - yCycle;
      const pulse = 0.4 + 0.6 * Math.abs(Math.sin(s.ph + t * 0.008));
      frontCtx.globalAlpha = ambA * pulse * 0.85;

      if (el === 'wind' && s.kind === 0){
        // Floating glowing Daoist Talisman / Crane Feather
        frontCtx.save();
        frontCtx.translate(x, y);
        frontCtx.rotate(a + 0.5);
        frontCtx.fillStyle = '#ffe588';
        frontCtx.fillRect(-3.5, -8, 7, 16);
        frontCtx.fillStyle = '#d93c1e';
        frontCtx.fillRect(-1.5, -5, 3, 10);
        frontCtx.restore();
      } else if (el === 'water'){
        // Luminous water droplet / bubble ring
        frontCtx.strokeStyle = '#ccf9ff';
        frontCtx.lineWidth = 1.4;
        frontCtx.beginPath(); frontCtx.arc(x, y, s.sz * 0.95, 0, Math.PI * 2); frontCtx.stroke();
      } else {
        // Rising fire ember / dragon mote / electric spark
        frontCtx.fillStyle = s.col;
        frontCtx.fillRect(x - s.sz * 0.35, y - s.sz * 1.4, s.sz * 0.7, s.sz * 2.8);
      }
    }
    frontCtx.restore();

    // Return instantaneous camera shake & flash intensity for #cfx2 container!
    let shake = 0, flash = 0;
    if (el === 'lightning'){
      for (const b of boltSchedule){
        const age = t - b.at;
        if (age >= 0 && age < 180){
          const k = 1 - age / 180;
          shake = Math.max(shake, (b.mega ? 10 : 5.5) * k);
          flash = Math.max(flash, (b.mega ? 0.92 : 0.42) * k);
        }
      }
    }
    if (post && bt < 340){
      const k = 1 - bt / 340;
      shake = Math.max(shake, (goldBoost ? 10 : 7) * k);
      flash = Math.max(flash, 0.92 * Math.max(0, 1 - bt / 240));
    }
    return { burst: post, burstTime: bt, charge, shake, flash, theme: th };
  }

  return { element: el, theme: th, render };
}

// Zero-dependency Elemental Procedural Web Audio SFX
function playSfx(element, isTier2){
  try{
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const t0 = ctx.currentTime;

    // White noise buffer for thunder crackle / fire roar / water rush / wind gale
    const nBuf = ctx.createBuffer(1, ctx.sampleRate * 2.2, ctx.sampleRate);
    const ch = nBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;

    const noise = ctx.createBufferSource(); noise.buffer = nBuf;
    const flt = ctx.createBiquadFilter();
    const ng = ctx.createGain();

    if (element === 'lightning'){
      flt.type = 'bandpass'; flt.frequency.setValueAtTime(1400, t0); flt.Q.value = 1.2;
      ng.gain.setValueAtTime(0.001, t0);
      for (const hit of [0.46, 0.84, 1.18, 1.50]){
        ng.gain.setValueAtTime(hit >= 1.5 ? 0.28 : 0.14, t0 + hit);
        ng.gain.exponentialRampToValueAtTime(0.005, t0 + hit + 0.24);
      }
    } else if (element === 'fire'){
      flt.type = 'lowpass'; flt.frequency.setValueAtTime(320, t0);
      flt.frequency.exponentialRampToValueAtTime(1600, t0 + 1.5);
      ng.gain.setValueAtTime(0.01, t0);
      ng.gain.linearRampToValueAtTime(0.16, t0 + 1.48);
      ng.gain.exponentialRampToValueAtTime(0.001, t0 + 2.15);
    } else if (element === 'water' || element === 'wind'){
      flt.type = 'bandpass'; flt.frequency.setValueAtTime(420, t0);
      flt.frequency.exponentialRampToValueAtTime(1900, t0 + 1.5); flt.Q.value = 2.8;
      ng.gain.setValueAtTime(0.01, t0);
      ng.gain.linearRampToValueAtTime(0.15, t0 + 1.48);
      ng.gain.exponentialRampToValueAtTime(0.001, t0 + 2.15);
    } else {
      // Dragon mystic wind + deep temple resonance
      flt.type = 'bandpass'; flt.frequency.setValueAtTime(280, t0);
      flt.frequency.exponentialRampToValueAtTime(980, t0 + 1.5); flt.Q.value = 3.5;
      ng.gain.setValueAtTime(0.01, t0);
      ng.gain.linearRampToValueAtTime(0.13, t0 + 1.45);
      ng.gain.exponentialRampToValueAtTime(0.001, t0 + 2.1);
    }
    noise.connect(flt); flt.connect(ng); ng.connect(ctx.destination);
    noise.start(t0); noise.stop(t0 + 2.18);

    // Impact Boom at 1.50s (Evolution Burst!)
    const boom = ctx.createOscillator(), bg = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(150, t0 + 1.50);
    boom.frequency.exponentialRampToValueAtTime(34, t0 + 2.08);
    bg.gain.setValueAtTime(0.28, t0 + 1.50);
    bg.gain.exponentialRampToValueAtTime(0.001, t0 + 2.12);
    boom.connect(bg); bg.connect(ctx.destination);
    boom.start(t0 + 1.50); boom.stop(t0 + 2.15);

    // Triumphant Pentatonic Fanfare (1.62s..2.45s)
    const notes = isTier2 ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [440, 523.25, 659.25, 880];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      const st = t0 + 1.62 + i * 0.11;
      o.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.11, st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.62);
      o.connect(g); g.connect(ctx.destination);
      o.start(st); o.stop(st + 0.65);
    });
    setTimeout(() => { try{ ctx.close(); }catch(e){} }, 3400);
  }catch(e){}
}

global.PromoVFX = { THEMES, GEN_ELEMENT, elementOf, createEngine, playSfx };
})(typeof window !== 'undefined' ? window : globalThis);

