// FB Comment Assist v14.4 — Unified Single-Wave Scroll-Morphing Pure-Particle Engine
// - ONE single continuous optical-fiber wave (~94,500 crisp particles + subtle ambient stars):
//   * Page Load: Sweeps seamlessly from Left -> Right across Hero, then floats continuously.
//   * Hero -> #aim (Right): Flows out Hero's right exit, banks around the right screen margin
//     in a sweeping ocean U-turn, and curls cleanly into Stage 1's Comment Bubble.
//   * #aim -> #how-it-works (Left): Unspools in a 3D braided helical corkscrew to the
//     left screen boundary and loops back into Stage 2's Precision Gears.
//   * #how-it-works -> #capabilities (Right): Soars out from the left edge in a wide feathered
//     parabolic aurora arch, hooks the right margin, and weaves into Stage 3's Guard Shield.
//   * #capabilities -> CTA Dawn: Unravels right -> sweeps wide across CTA & Footer Horizon.
// - Strict Constraints Preserved:
//   ZERO lines, ZERO ctx.stroke(), ZERO radial glow halos, ZERO additive-blend bloom,
//   ZERO ctx.filter blur, ZERO external CDN runtime dependencies, ZERO background images.

(function () {
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(cA, cB, t) {
    const k = clamp(t, 0, 1);
    return [
      Math.round(cA[0] + (cB[0] - cA[0]) * k),
      Math.round(cA[1] + (cB[1] - cA[1]) * k),
      Math.round(cA[2] + (cB[2] - cA[2]) * k),
    ];
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  // Fast 1024-entry trigonometric LUT
  const LUT_MASK = 1023;
  const SIN_LUT = new Float32Array(1024);
  const COS_LUT = new Float32Array(1024);
  const TWO_PI_TO_LUT = 1024 / (Math.PI * 2);
  for (let i = 0; i < 1024; i++) {
    const a = (i / 1024) * Math.PI * 2;
    SIN_LUT[i] = Math.sin(a);
    COS_LUT[i] = Math.cos(a);
  }
  function fastSin(rad) {
    return SIN_LUT[((rad * TWO_PI_TO_LUT) | 0) & LUT_MASK];
  }
  function fastCos(rad) {
    return COS_LUT[((rad * TWO_PI_TO_LUT) | 0) & LUT_MASK];
  }

  // High-contrast saturation-preserving ink opacity curve (0..2047 accumulated density -> 0..255 alpha)
  const TONE_MAX = 2048;
  const TONE_LUT = new Uint8Array(TONE_MAX);
  for (let i = 0; i < TONE_MAX; i++) {
    const x = i / 255;
    const mapped = x <= 0.08
      ? x * 0.92
      : 0.0736 + (1 - Math.exp(-(x - 0.08) * 1.38)) * 0.89;
    TONE_LUT[i] = Math.min(244, Math.round(mapped * 255));
  }

  // Master S-Curve Waveform Control Points matching organic warm sage + champagne gold crest top-left -> ribbon curve behind right workbench
  const MASTER_SPINE_PTS = [
    [-0.04, 0.230, 0.085],
    [0.10, 0.140, 0.092],
    [0.24, 0.115, 0.086],
    [0.37, 0.245, 0.068],
    [0.48, 0.455, 0.062],
    [0.60, 0.565, 0.088],
    [0.74, 0.470, 0.084],
    [0.86, 0.340, 0.076],
    [0.95, 0.365, 0.064],
    [1.04, 0.425, 0.052],
  ];

  // Horizon bottom waveform control points (for CTA / Footer finale)
  const HORIZON_SPINE_PTS = [
    [-0.04, 0.56, 0.062],
    [0.18, 0.34, 0.078],
    [0.44, 0.64, 0.074],
    [0.72, 0.38, 0.080],
    [1.04, 0.52, 0.058],
  ];

  // Secondary clipped waveform inside #sleekWaveCanvas
  const SLEEK_SPINE_PTS = [
    [-0.04, 0.72, 0.16],
    [0.18, 0.42, 0.19],
    [0.48, 0.84, 0.21],
    [0.76, 0.56, 0.17],
    [1.04, 0.48, 0.13],
  ];

  function evalCatmullRom(pts, steps, W, H) {
    const n = pts.length;
    const x = new Float32Array(steps + 1);
    const y = new Float32Array(steps + 1);
    const hw = new Float32Array(steps + 1);
    const tx = new Float32Array(steps + 1);
    const ty = new Float32Array(steps + 1);
    const sx = new Float32Array(steps + 1);
    const sy = new Float32Array(steps + 1);

    for (let s = 0; s <= steps; s++) {
      const gt = (s / steps) * (n - 1);
      const i = Math.min(Math.floor(gt), n - 2);
      const t = gt - i;
      const t2 = t * t;
      const t3 = t2 * t;

      const p0 = pts[i > 0 ? i - 1 : 0];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2 < n ? i + 2 : n - 1];

      x[s] = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3) * W;
      y[s] = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3) * H;
      hw[s] = 0.5 * (2 * p1[2] + (-p0[2] + p2[2]) * t + (2 * p0[2] - 5 * p1[2] + 4 * p2[2] - p3[2]) * t2 + (-p0[2] + 3 * p1[2] - 3 * p2[2] + p3[2]) * t3) * H;
    }

    for (let s = 0; s <= steps; s++) {
      const a = s > 0 ? s - 1 : 0;
      const b = s < steps ? s + 1 : steps;
      const dx = x[b] - x[a];
      const dy = y[b] - y[a];
      const d = Math.hypot(dx, dy) || 1;
      tx[s] = dx / d;
      ty[s] = dy / d;
      sx[s] = (-dy / d) * 0.25;
      sy[s] = 0.58 + 0.42 * Math.abs(dx / d);
    }

    return { x, y, hw, tx, ty, sx, sy };
  }

  // Zero-allocation live 2D Catmull-Rom bridge spline updater in viewport coordinates
  function updateBridgeSpline(pts, steps, dst) {
    const n = pts.length;
    const x = dst.x;
    const y = dst.y;
    const hw = dst.hw;
    const sx = dst.sx;
    const sy = dst.sy;

    for (let s = 0; s <= steps; s++) {
      const gt = (s / steps) * (n - 1);
      const i = Math.min(Math.floor(gt), n - 2);
      const t = gt - i;
      const t2 = t * t;
      const t3 = t2 * t;

      const p0 = pts[i > 0 ? i - 1 : 0];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2 < n ? i + 2 : n - 1];

      x[s] = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      y[s] = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      hw[s] = 0.5 * (2 * p1[2] + (-p0[2] + p2[2]) * t + (2 * p0[2] - 5 * p1[2] + 4 * p2[2] - p3[2]) * t2 + (-p0[2] + 3 * p1[2] - 3 * p2[2] + p3[2]) * t3);
    }

    // Wide ±7-sample smoothed normals + curvature-safe width cap prevent inside-bend folding & caustic knots
    for (let s = 0; s <= steps; s++) {
      const a = Math.max(0, s - 7);
      const b = Math.min(steps, s + 7);
      const dx = x[b] - x[a];
      const dy = y[b] - y[a];
      const d = Math.hypot(dx, dy) || 1;
      sx[s] = -dy / d;
      sy[s] = dx / d;

      if (s > 3 && s < steps - 3) {
        const vx1 = x[s] - x[s - 3];
        const vy1 = y[s] - y[s - 3];
        const vx2 = x[s + 3] - x[s];
        const vy2 = y[s + 3] - y[s];
        const l1 = Math.hypot(vx1, vy1) || 1;
        const l2 = Math.hypot(vx2, vy2) || 1;
        const dot = clamp((vx1 * vx2 + vy1 * vy2) / (l1 * l2), -1, 1);
        const ang = Math.acos(dot);
        if (ang > 0.08) {
          const rCurv = (0.5 * (l1 + l2)) / ang;
          hw[s] = Math.min(hw[s], rCurv * 0.62);
        }
      }
    }
  }

  function buildStreamTables(steps) {
    const STREAM_COUNT = 5;
    const tables = [];
    for (let st = 0; st < STREAM_COUNT; st++) {
      tables.push({
        lx: new Float32Array(steps + 1),
        ly: new Float32Array(steps + 1),
        lhw: new Float32Array(steps + 1),
        lsx: new Float32Array(steps + 1),
        lsy: new Float32Array(steps + 1),
        ltx: new Float32Array(steps + 1),
        lty: new Float32Array(steps + 1),
      });
    }
    return tables;
  }

  function updateStreamTables(master, tables, steps, W, H, t, ptrUn, ptrWaveAmp) {
    const STREAM_COUNT = tables.length;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const mx = master.x[s];
      const my = master.y[s];
      const mhw = master.hw[s];
      const msx = master.sx[s];
      const msy = master.sy[s];
      const mtx = master.tx[s];
      const mty = master.ty[s];

      const edgeDamp = fastSin(u * Math.PI) * 0.72 + 0.28;
      const swell = (
        fastSin(u * 6.2831853 * 1.15 - t * 0.76) * (0.019 * H) +
        fastCos(u * 7.4 + t * 0.42) * (0.006 * H)
      ) * edgeDamp;

      const duPtr = u - ptrUn;
      const ptrWave = ptrWaveAmp > 0.2
        ? Math.exp(-(duPtr * duPtr) * 44) * fastSin(duPtr * 18 - t * 5.2) * ptrWaveAmp * edgeDamp
        : 0;

      const rightSplit = smoothstep(0.48, 0.96, u);
      const leftSplit = smoothstep(0.32, 0.0, u);
      const centerTrough = Math.exp(-Math.pow((u - 0.52) / 0.14, 2));
      const leftCrest = Math.exp(-Math.pow((u - 0.19) / 0.11, 2));

      for (let st = 0; st < STREAM_COUNT; st++) {
        const tb = tables[st];
        const braid = fastSin(u * 9.5 - t * 0.46 + st * 1.32);

        let offN = 0;
        let widthMul = 1.0;

        if (st === 0) {
          offN = (-0.24 * (1 - rightSplit * 0.55) + 0.10 * rightSplit + braid * 0.12) * mhw;
          widthMul = 0.94 + 0.24 * leftCrest + 0.18 * centerTrough;
        } else if (st === 1) {
          offN = (lerp(0.14, -0.22, rightSplit * 0.65) + braid * 0.15) * mhw;
          widthMul = 0.94 + 0.16 * leftSplit;
        } else if (st === 2) {
          const archSwitch = smoothstep(0.28, 0.78, u);
          offN = lerp(0.52, -0.56, archSwitch) * mhw + braid * 0.14 * mhw;
          widthMul = 0.86 + 0.26 * rightSplit;
        } else if (st === 3) {
          offN = lerp(0.20, 0.46, rightSplit) * mhw + fastSin(u * 10.8 + t * 0.42) * 0.16 * mhw;
          widthMul = 0.64 + 0.54 * rightSplit;
        } else {
          offN = (-0.48 * leftCrest + 0.22 * centerTrough + 0.06 * fastCos(u * 11.5 - t * 0.48)) * mhw;
          widthMul = 0.54 + 0.20 * (leftCrest + centerTrough);
        }

        const twistAngle = u * (2.6 + st * 0.42) + t * 0.22 + st * 0.85;
        const twistScale = 0.58 + 0.42 * Math.abs(fastCos(twistAngle));

        tb.lx[s] = mx + msx * offN;
        tb.ly[s] = my + swell + ptrWave + msy * offN;
        tb.lhw[s] = mhw * widthMul * twistScale;
        tb.lsx[s] = msx;
        tb.lsy[s] = msy;
        tb.ltx[s] = mtx;
        tb.lty[s] = mty;
      }
    }
  }

  // Reusable polyline point sampler (zero per-call allocation via out tuple!)
  function samplePoly(pts, closed, pFrac, out) {
    const n = pts.length;
    const segs = closed ? n : n - 1;
    const f = clamp(pFrac, 0, 0.99999) * segs;
    const i = f | 0;
    const lt = f - i;
    const a = pts[i];
    const b = pts[(i + 1) % n];
    out[0] = a[0] + (b[0] - a[0]) * lt;
    out[1] = a[1] + (b[1] - a[1]) * lt;
  }

  // Precomputed crisp geometric closed-loop shapes centered in normalized unit space [-1..1]
  // 1) Lightning bolt ⚡ vertices
  const BOLT_PTS = [
    [0.08, -0.96],
    [-0.48, 0.06],
    [-0.04, 0.06],
    [-0.24, 0.98],
    [0.52, -0.10],
    [0.04, -0.10],
  ];

  // 2) Security Shield 🛡 outline vertices (5-zone symmetric classic shield)
  const SHIELD_PTS = [];
  (function buildShieldOutline() {
    const segs = 36;
    for (let i = 0; i < segs; i++) {
      const f = i / segs;
      let x = 0, y = 0;
      if (f < 0.25) {
        // Top arched crown left -> right
        const t = f / 0.25;
        x = lerp(-0.74, 0.74, t);
        y = -0.82 - 0.14 * Math.cos((t - 0.5) * Math.PI);
      } else if (f < 0.625) {
        // Right side curving down smoothly to bottom tip
        const t = (f - 0.25) / 0.375;
        x = 0.74 * (1 - t * t * 0.98);
        y = lerp(-0.78, 0.94, Math.pow(t, 0.88));
      } else {
        // Bottom tip curving back up left side
        const t = (f - 0.625) / 0.375;
        const u = 1 - t;
        x = -0.74 * (1 - u * u * 0.98);
        y = lerp(0.94, -0.78, 1 - Math.pow(u, 0.88));
      }
      SHIELD_PTS.push([x, y]);
    }
  })();

  // 3) Checkmark ✓ polyline vertices
  const CHECK_PTS = [
    [-0.38, 0.04],
    [-0.10, 0.36],
    [0.44, -0.32],
  ];

  // 4) Comment Speech Bubble perimeter (smooth squircle + bottom-left pointer tail)
  const BUBBLE_PTS = [];
  (function buildBubbleOutline() {
    const segs = 48;
    for (let i = 0; i < segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      const ca = Math.cos(th);
      const sa = Math.sin(th);
      // Superellipse n=3.6
      let x = Math.sign(ca) * Math.pow(Math.abs(ca), 0.58) * 0.86;
      let y = Math.sign(sa) * Math.pow(Math.abs(sa), 0.58) * 0.66;
      // Add subtle pointer tail around angle 125deg..145deg (bottom-left)
      const tailDist = Math.abs(th - 2.32);
      if (tailDist < 0.24) {
        const push = (1 - tailDist / 0.24);
        x -= push * 0.22;
        y += push * 0.32;
      }
      BUBBLE_PTS.push([x, y]);
    }
  })();

  // 5) Sharp 10-Tooth & 8-Tooth Mechanical Gear Polygons (uniform perimeter sampling = crisp teeth!)
  function buildGearPoly(teeth, rootR, tipR) {
    const pts = [];
    const stepAng = (Math.PI * 2) / teeth;
    for (let k = 0; k < teeth; k++) {
      const a0 = k * stepAng;
      const ptsPerTooth = [
        [a0 + stepAng * 0.00, rootR],
        [a0 + stepAng * 0.16, rootR],
        [a0 + stepAng * 0.24, tipR],
        [a0 + stepAng * 0.48, tipR],
        [a0 + stepAng * 0.56, rootR],
        [a0 + stepAng * 0.80, rootR],
      ];
      for (const [ang, r] of ptsPerTooth) {
        pts.push([Math.cos(ang) * r, Math.sin(ang) * r]);
      }
    }
    return pts;
  }
  const GEAR1_PTS = buildGearPoly(10, 0.78, 1.0);
  const GEAR2_PTS = buildGearPoly(8, 0.76, 1.0);

  function addDotHDR(hdr, W, H, x, y, r, g, b, weight) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const idx = (y * W + x) * 4;
    hdr[idx] += r * weight;
    hdr[idx + 1] += g * weight;
    hdr[idx + 2] += b * weight;
    hdr[idx + 3] += weight * 255;
  }

  function plotCrispHDR(hdr, W, H, x, y, sz, r, g, b, w) {
    const ix = x | 0;
    const iy = y | 0;
    if (sz === 0) {
      addDotHDR(hdr, W, H, ix, iy, r, g, b, w);
    } else if (sz === 1) {
      addDotHDR(hdr, W, H, ix, iy, r, g, b, w);
      addDotHDR(hdr, W, H, ix + 1, iy, r, g, b, w * 0.62);
      addDotHDR(hdr, W, H, ix, iy + 1, r, g, b, w * 0.62);
    } else if (sz === 2) {
      addDotHDR(hdr, W, H, ix, iy, r, g, b, w);
      addDotHDR(hdr, W, H, ix + 1, iy, r, g, b, w * 0.92);
      addDotHDR(hdr, W, H, ix, iy + 1, r, g, b, w * 0.92);
      addDotHDR(hdr, W, H, ix + 1, iy + 1, r, g, b, w * 0.78);
    } else {
      const edge = w * 0.72;
      addDotHDR(hdr, W, H, ix, iy, r, g, b, w);
      addDotHDR(hdr, W, H, ix - 1, iy, r, g, b, edge);
      addDotHDR(hdr, W, H, ix + 1, iy, r, g, b, edge);
      addDotHDR(hdr, W, H, ix, iy - 1, r, g, b, edge);
      addDotHDR(hdr, W, H, ix, iy + 1, r, g, b, edge);
    }
  }

  function plotSleekPixel(data, W, H, x, y, r, g, b, a) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const idx = (y * W + x) * 4;
    const k = a > 1 ? 1 : a;
    const prevA = data[idx + 3] / 255;
    const outA = prevA + k * (1 - prevA);
    if (outA <= 0.001) return;
    data[idx] = Math.round((data[idx] * prevA + r * k * (1 - prevA)) / outA);
    data[idx + 1] = Math.round((data[idx + 1] * prevA + g * k * (1 - prevA)) / outA);
    data[idx + 2] = Math.round((data[idx + 2] * prevA + b * k * (1 - prevA)) / outA);
    data[idx + 3] = Math.min(255, Math.round(outA * 255));
  }

  function initContinuousMorphEngine() {
    const canvas = document.getElementById('auroraWaveCanvas');
    const host = document.querySelector('.hero-aurora');
    if (!canvas || !host) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasGsap = typeof window.gsap !== 'undefined';

    const ctx = canvas.getContext('2d', { alpha: true });
    const sleekCanvas = document.getElementById('sleekWaveCanvas');
    const sleekCtx = sleekCanvas ? sleekCanvas.getContext('2d') : null;

    // Olive-Sage Greens & Warm Sand-Champagne Gold Ink layered transparently over Warm Alabaster Linen (#EFEDE6)
    const COL = {
      whiteHot: [54, 86, 60],    // Deep Pine Olive Core
      aqua: [74, 108, 78],       // Botanical Sage Green
      cyan: [62, 96, 70],        // Forest Moss Green
      azure: [176, 146, 98],     // Warm Champagne Gold Braid
      violet: [158, 128, 88],    // Burnished Sand Ochre
      magenta: [134, 114, 86],   // Muted Earth Umber
      lavender: [188, 162, 116], // Pale Honey Gold
      mint: [88, 122, 86],       // Sunlit Leaf Sage
      teal: [68, 102, 74],       // Eucalyptus Leaf
    };

    const rand = mulberry32(20261255);

    const UNI_MAX = 112000;
    const pSt = new Uint8Array(UNI_MAX);
    const pLayer = new Uint8Array(UNI_MAX);
    const pSize = new Uint8Array(UNI_MAX);
    const pGlyph = new Uint8Array(UNI_MAX);
    const pR = new Uint8Array(UNI_MAX);
    const pG = new Uint8Array(UNI_MAX);
    const pB = new Uint8Array(UNI_MAX);
    const pU = new Float32Array(UNI_MAX);
    const pU0 = new Float32Array(UNI_MAX);
    const pU1 = new Float32Array(UNI_MAX);
    const pV = new Float32Array(UNI_MAX);
    const pAbsS = new Float32Array(UNI_MAX);
    const pPart = new Float32Array(UNI_MAX);
    const pNorm = new Float32Array(UNI_MAX);
    const pWeight = new Float32Array(UNI_MAX);
    const pPhase = new Float32Array(UNI_MAX);
    const pFadeIn = new Float32Array(UNI_MAX);
    const pFadeOt = new Float32Array(UNI_MAX);
    const pDispX = new Float32Array(UNI_MAX);
    const pDispY = new Float32Array(UNI_MAX);
    const pVelX = new Float32Array(UNI_MAX);
    const pVelY = new Float32Array(UNI_MAX);
    let pCursor = 0;

    function gradeUniStream(st, u, strand, coreInt, r) {
      if (st === 0) {
        const c = lerpColor(COL.azure, COL.cyan, smoothstep(-0.8, 0.45, strand));
        const whiteMix = Math.pow(coreInt, 1.7) * 0.72 * (0.45 + 0.55 * (1 - smoothstep(0.65, 1.0, u)));
        return lerpColor(c, COL.whiteHot, clamp(whiteMix + (r > 0.90 ? 0.25 : 0), 0, 0.88));
      }
      if (st === 1) {
        const c = lerpColor(COL.azure, COL.cyan, 0.46 + 0.30 * Math.sin(u * 6.0));
        return lerpColor(c, COL.mint, smoothstep(0.68, 0.98, u) * 0.58);
      }
      if (st === 2) {
        let c = lerpColor(COL.violet, COL.magenta, smoothstep(0.18, 0.86, u) * 0.75 + r * 0.2);
        c = lerpColor(c, COL.lavender, smoothstep(0.45, 0.90, u) * (strand < 0 ? 0.65 : 0.35));
        return lerpColor(c, COL.whiteHot, Math.pow(coreInt, 2.3) * 0.28);
      }
      if (st === 3) {
        const c = lerpColor(COL.cyan, COL.mint, smoothstep(0.26, 0.70, u));
        return lerpColor(c, COL.whiteHot, Math.pow(coreInt, 2.2) * 0.36);
      }
      return lerpColor(COL.cyan, COL.whiteHot, 0.55 + Math.pow(coreInt, 1.8) * 0.35);
    }

    const uniStreams = [
      { st: 0, u0: 0.0, u1: 1.0, strands: 18, perStrand: 1380, spread: 0.90, wMin: 0.30, wMax: 0.74, fadeIn: 0.03, fadeOt: 0.08 },
      { st: 1, u0: 0.0, u1: 1.0, strands: 14, perStrand: 1240, spread: 0.92, wMin: 0.24, wMax: 0.60, fadeIn: 0.04, fadeOt: 0.09 },
      { st: 2, u0: 0.0, u1: 1.0, strands: 15, perStrand: 1280, spread: 0.92, wMin: 0.26, wMax: 0.62, fadeIn: 0.04, fadeOt: 0.09 },
      { st: 3, u0: 0.14, u1: 1.0, strands: 12, perStrand: 1180, spread: 0.94, wMin: 0.26, wMax: 0.64, fadeIn: 0.18, fadeOt: 0.08 },
      { st: 4, u0: 0.02, u1: 0.84, strands: 8, perStrand: 1120, spread: 0.80, wMin: 0.34, wMax: 0.78, fadeIn: 0.12, fadeOt: 0.16 },
    ];
    for (const def of uniStreams) {
      const span = def.u1 - def.u0;
      for (let f = 0; f < def.strands && pCursor < UNI_MAX; f++) {
        const raw = def.strands === 1 ? 0 : (f / (def.strands - 1)) * 2 - 1;
        const baseStrand = Math.sign(raw) * Math.pow(Math.abs(raw), 1.15);
        const absS = Math.abs(baseStrand);
        const ridge = Math.pow(0.5 + 0.5 * Math.cos(baseStrand * 24.0), 1.85);
        const env = Math.exp(-baseStrand * baseStrand * 1.35);
        const coreInt = env * (0.42 + 0.58 * ridge);
        const edgeRoll = 1 - smoothstep(0.86, 1.0, absS) * 0.42;
        const count = Math.max(320, Math.round(def.perStrand * (0.58 + 0.56 * coreInt)));
        const uOff = rand() * span;

        for (let j = 0; j < count && pCursor < UNI_MAX; j++) {
          let u = def.u0 + ((j / count) * span + (rand() - 0.5) * (span / count) * 0.35 + uOff) % span;
          if (u < def.u0) u += span;
          const col = gradeUniStream(def.st, u, baseStrand, coreInt, rand());
          const sr = rand();
          const id = pCursor++;
          pSt[id] = def.st;
          pLayer[id] = 0;
          pSize[id] = sr < 0.38 ? 0 : sr < 0.94 ? 1 : 2;
          pGlyph[id] = ((id * 17) % 100) < 34 ? 1 : 0;
          pR[id] = col[0];
          pG[id] = col[1];
          pB[id] = col[2];
          pU[id] = u;
          pU0[id] = def.u0;
          pU1[id] = def.u1;
          pV[id] = baseStrand * def.spread + (rand() - 0.5) * 0.008;
          pAbsS[id] = absS;
          pPart[id] = (id * 0.6180339887) % 1;
          pNorm[id] = clamp(baseStrand, -1, 1);
          pWeight[id] = lerp(def.wMin, def.wMax, coreInt * 0.85 + rand() * 0.15) * edgeRoll;
          pPhase[id] = rand() * Math.PI * 2;
          pFadeIn[id] = def.fadeIn;
          pFadeOt[id] = def.fadeOt;
        }
      }
    }

    // Fine 1px volumetric depth particles (~16,000) riding directly with the unified wave
    for (let i = 0; i < 16000 && pCursor < UNI_MAX; i++) {
      const u = rand();
      const gauss = (rand() + rand() + rand()) / 3 - 0.5;
      const v = gauss * 1.9;
      const st = rand() < 0.36 ? 0 : rand() < 0.62 ? 1 : u > 0.52 && rand() < 0.38 ? 3 : 2;
      const env = Math.exp(-v * v * 1.85);
      const col = gradeUniStream(st, u, v, env * 0.6, rand());
      const id = pCursor++;
      pSt[id] = st;
      pLayer[id] = 1;
      pSize[id] = rand() < 0.76 ? 0 : 1;
      pGlyph[id] = (i % 8 === 0) ? 1 : 0;
      pR[id] = col[0];
      pG[id] = col[1];
      pB[id] = col[2];
      pU[id] = u;
      pU0[id] = 0;
      pU1[id] = 1;
      pV[id] = v;
      pAbsS[id] = clamp(Math.abs(v), 0, 1);
      pPart[id] = rand();
      pNorm[id] = clamp(v * 0.55, -1, 1);
      pWeight[id] = (0.14 + rand() * 0.16) * env;
      pPhase[id] = rand() * Math.PI * 2;
      pFadeIn[id] = st === 3 ? 0.22 : 0.04;
      pFadeOt[id] = 0.09;
    }

    // Curve-hugging sparkle spray (~6,500) travelling along Hero crests and turn-around waves
    const sprayDefs = [
      { st: 0, u0: 0.04, u1: 0.34, count: 1000, sMin: -1.16, sMax: -0.78, w: 0.78, fadeIn: 0.22, fadeOt: 0.28 },
      { st: 2, u0: 0.03, u1: 0.44, count: 1200, sMin: 0.80, sMax: 1.24, w: 0.74, fadeIn: 0.18, fadeOt: 0.30 },
      { st: 3, u0: 0.52, u1: 1.00, count: 2900, sMin: -0.22, sMax: 1.46, w: 0.86, fadeIn: 0.34, fadeOt: 0.08 },
      { st: 2, u0: 0.62, u1: 1.00, count: 1400, sMin: -1.24, sMax: -0.76, w: 0.80, fadeIn: 0.30, fadeOt: 0.10 },
    ];
    for (const sp of sprayDefs) {
      const span = sp.u1 - sp.u0;
      for (let i = 0; i < sp.count && pCursor < UNI_MAX; i++) {
        const tRaw = (i + rand() * 0.92) / sp.count;
        const u = sp.u0 + tRaw * span;
        const fan = sp.u0 >= 0.50 ? 0.36 + Math.pow(tRaw, 0.92) * 0.96 : 0.75 + 0.30 * Math.sin(tRaw * Math.PI);
        const v = lerp(sp.sMin, sp.sMax, Math.pow(rand(), 0.95)) * fan + (rand() - 0.5) * 0.18;
        const col = gradeUniStream(sp.st, u, v, rand() > 0.86 ? 0.95 : 0.35, rand());
        const sr = rand();
        const id = pCursor++;
        pSt[id] = sp.st;
        pLayer[id] = 2;
        pSize[id] = sr < 0.44 ? 0 : sr < 0.76 ? 1 : sr < 0.93 ? 2 : 3;
        pGlyph[id] = sr > 0.88 ? 1 : 0;
        pR[id] = col[0];
        pG[id] = col[1];
        pB[id] = col[2];
        pU[id] = u;
        pU0[id] = sp.u0;
        pU1[id] = sp.u1;
        pV[id] = v;
        pAbsS[id] = clamp(Math.abs(v), 0, 1);
        pPart[id] = rand();
        pNorm[id] = clamp(v * 0.5, -1, 1);
        pWeight[id] = sr > 0.91 ? 1.15 : sp.w * (0.56 + rand() * 0.44);
        pPhase[id] = rand() * Math.PI * 2;
        pFadeIn[id] = sp.fadeIn;
        pFadeOt[id] = sp.fadeOt;
      }
    }
    const UNI_COUNT = pCursor;

    // 2,500 quiet deep-obsidian background stars for full-document atmospheric continuity
    const DUST_COUNT = 2500;
    const dustX = new Float32Array(DUST_COUNT);
    const dustY = new Float32Array(DUST_COUNT);
    const dustR = new Uint8Array(DUST_COUNT);
    const dustG = new Uint8Array(DUST_COUNT);
    const dustB = new Uint8Array(DUST_COUNT);
    const dustW = new Float32Array(DUST_COUNT);
    for (let i = 0; i < DUST_COUNT; i++) {
      dustX[i] = rand();
      dustY[i] = rand();
      const c = i % 3 === 0 ? COL.aqua : i % 3 === 1 ? COL.lavender : COL.mint;
      dustR[i] = c[0]; dustG[i] = c[1]; dustB[i] = c[2];
      dustW[i] = 0.14 + rand() * 0.16;
    }

    // -----------------------------------------------------------------------
    // PARTICLE POOL 3: 8,000 Filament Particles Clipped INSIDE #sleekWaveCanvas
    // -----------------------------------------------------------------------
    const SLEEK_COUNT = 8000;
    const spU = new Float32Array(SLEEK_COUNT);
    const spV = new Float32Array(SLEEK_COUNT);
    const spSpd = new Float32Array(SLEEK_COUNT);
    const spSz = new Uint8Array(SLEEK_COUNT);
    const spR = new Uint8Array(SLEEK_COUNT);
    const spG = new Uint8Array(SLEEK_COUNT);
    const spB = new Uint8Array(SLEEK_COUNT);
    const spAlpha = new Float32Array(SLEEK_COUNT);
    const SLEEK_STRANDS = 20;
    for (let i = 0; i < SLEEK_COUNT; i++) {
      const f = i % SLEEK_STRANDS;
      const nl = (f / (SLEEK_STRANDS - 1)) * 2 - 1;
      const ridge = Math.pow(0.5 + 0.5 * Math.cos(nl * 26.0), 2.0);
      const r = rand();
      const col = r < 0.36 ? COL.violet : r < 0.72 ? COL.cyan : r < 0.90 ? COL.mint : COL.lavender;
      spU[i] = rand();
      spV[i] = nl * 0.92 + (rand() - 0.5) * 0.024;
      spSpd[i] = 0.014 + rand() * 0.012;
      spSz[i] = rand() < 0.68 ? 0 : 1;
      spR[i] = col[0]; spG[i] = col[1]; spB[i] = col[2];
      spAlpha[i] = (0.14 + 0.24 * ridge) * (1 - Math.abs(nl) * 0.35);
    }

    const trail = [];
    const MAX_TRAIL = 140;

    const STEPS = 280;
    let cssW = 0, cssH = 0, W = 0, H = 0, SW = 0, SH = 0;
    let heroCssH = 786;
    let scaleX = 1, scaleY = 1;
    let masterGuide = null;
    let horizonGuide = null;
    let streamTables = buildStreamTables(STEPS);
    let horizonTables = buildStreamTables(STEPS);
    const B_STEPS = 120;
    const bridgeTbl = {
      x: new Float32Array(B_STEPS + 1),
      y: new Float32Array(B_STEPS + 1),
      hw: new Float32Array(B_STEPS + 1),
      sx: new Float32Array(B_STEPS + 1),
      sy: new Float32Array(B_STEPS + 1),
    };
    const bPts5 = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const bPts7 = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
    let sleekGuide = null;
    let bgHDR = null;
    let hdr = null;
    let frameImg = null;
    let sleekImg = null;

    // Measured document landmarks for DOM-anchored .anim-stage tracking across desktop/tablet/mobile
    const landmarks = {
      scrollTriggers: [0, 700, 1450, 2250, 2950],
      stageDocX: [0.54, 0.74, 0.26, 0.74, 0.5],
      stageDocY: [0, 1080, 1820, 2560, 3260],
      stageRadius: [96, 98, 100, 100, 96],
      stageDimBehind: [1, 1, 1, 1, 0.68],
      heroBottomDoc: 820,
      heroExitDocY: 430,
      navHeightCss: 74,
      docH: 3600,
    };

    function measureLandmarks() {
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const sx = W / Math.max(1, cssW);
      const sy = H / Math.max(1, cssH);

      const headerEl = document.querySelector('.header-wrap') || document.querySelector('.site-header');
      const navCssH = headerEl ? Math.max(56, headerEl.offsetHeight || 74) : 74;
      landmarks.navHeightCss = navCssH;

      const heroRect = host.getBoundingClientRect();
      heroCssH = heroRect.height || cssH;
      landmarks.heroBottomDoc = heroRect.bottom + scrollY;
      landmarks.heroExitDocY = (heroRect.top + scrollY) + heroCssH * 0.54;
      landmarks.docH = Math.max(document.documentElement.scrollHeight || 3600, cssH * 2);

      landmarks.scrollTriggers[0] = 0;
      const isCompact = cssW < 1024;

      for (let sIdx = 1; sIdx <= 3; sIdx++) {
        const stageEl = document.querySelector('.anim-stage[data-stage="' + sIdx + '"]');
        if (!stageEl) continue;
        const sRect = stageEl.getBoundingClientRect();
        const sCenterDocY = sRect.top + scrollY + sRect.height * 0.5;
        landmarks.stageDocX[sIdx] = clamp(((sRect.left + sRect.width * 0.5) * sx) / W, 0.16, 0.84);
        landmarks.stageDocY[sIdx] = sCenterDocY * sy;
        landmarks.stageRadius[sIdx] = clamp(Math.min(sRect.width * sx, sRect.height * sy) * 0.36, 48, 114);
        landmarks.stageDimBehind[sIdx] = 1.0;

        const secEl = document.getElementById(sIdx === 1 ? 'aim' : sIdx === 2 ? 'how-it-works' : 'capabilities');
        const secTopDoc = secEl ? (secEl.getBoundingClientRect().top + scrollY) : (sCenterDocY - 120);
        // Settle icon formation just as section reaches comfortable upper-screen reading focus
        const readingStop = secTopDoc - cssH * 0.24;
        const stageCenterStop = isCompact
          ? sCenterDocY - (navCssH + sRect.height * 0.65 + Math.round(cssH * 0.22))
          : sCenterDocY - Math.round(cssH * 0.56);
        const prevMin = landmarks.scrollTriggers[sIdx - 1] + 240;
        landmarks.scrollTriggers[sIdx] = Math.max(prevMin, Math.min(readingStop, stageCenterStop));
      }

      const ctaEl = document.querySelector('.cta-minimal') || document.querySelector('.cta-section') || document.querySelector('.cta-banner');
      if (ctaEl) {
        const cRect = ctaEl.getBoundingClientRect();
        const cTopDoc = cRect.top + scrollY;
        const maxScroll = Math.max(landmarks.scrollTriggers[3] + 260, landmarks.docH - cssH);
        landmarks.scrollTriggers[4] = clamp(
          Math.max(landmarks.scrollTriggers[3] + 260, cTopDoc - cssH * 0.46),
          landmarks.scrollTriggers[3] + 260,
          maxScroll * 0.96
        );
        landmarks.stageDocX[4] = 0.5;
        landmarks.stageDocY[4] = (cTopDoc + cRect.height * 0.56) * sy;
        landmarks.stageRadius[4] = clamp(W * 0.24, 72, 132);
        landmarks.stageDimBehind[4] = 0.64;
      }
    }

    function buildBgHDR(w, h) {
      // Exact transparent 4-channel base so curated light-theme architectural washes shine through
      return new Uint16Array(w * h * 4);
    }

    function resize() {
      cssW = window.innerWidth || document.documentElement.clientWidth || 1440;
      cssH = window.innerHeight || document.documentElement.clientHeight || 860;
      const capScale = cssW > 1680 ? 1680 / cssW : 1;
      W = Math.max(320, Math.round(cssW * capScale));
      H = Math.max(360, Math.round(cssH * capScale));
      scaleX = W / Math.max(1, cssW);
      scaleY = H / Math.max(1, cssH);

      canvas.width = W;
      canvas.height = H;

      measureLandmarks();
      const navOffsetPx = landmarks.navHeightCss * scaleY;
      const rawHeroEffH = Math.max(380, heroCssH * scaleY - navOffsetPx * 0.28);
      // Preserve wide graceful S-wave aspect ratio on portrait tablets & phones instead of vertical pinching
      const heroEffH = cssW < cssH * 1.1
        ? clamp(W * 0.78, 280 * scaleY, rawHeroEffH * 0.84)
        : rawHeroEffH;
      masterGuide = evalCatmullRom(MASTER_SPINE_PTS, STEPS, W, heroEffH);
      // Shift Hero wave spine comfortably below fixed top navigation bar so zero particles touch navbar
      const yShift = cssW < cssH * 1.1
        ? navOffsetPx + Math.max(36 * scaleY, (rawHeroEffH - heroEffH) * 0.28)
        : navOffsetPx * 0.86;
      for (let s = 0; s <= STEPS; s++) {
        masterGuide.y[s] += yShift;
      }

      horizonGuide = evalCatmullRom(HORIZON_SPINE_PTS, STEPS, W, H * 0.72);
      bgHDR = buildBgHDR(W, H);
      hdr = new Uint16Array(W * H * 4);
      frameImg = ctx.createImageData(W, H);

      if (sleekCanvas && sleekCtx) {
        SW = Math.max(240, Math.min(1200, sleekCanvas.clientWidth || 960));
        SH = Math.max(180, Math.min(480, sleekCanvas.clientHeight || 290));
        sleekCanvas.width = SW;
        sleekCanvas.height = SH;
        sleekGuide = evalCatmullRom(SLEEK_SPINE_PTS, 120, SW, SH);
        sleekImg = sleekCtx.createImageData(SW, SH);
      }
    }

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('load', measureLandmarks);
    setTimeout(measureLandmarks, 450);

    // Smooth Wave-Swell + Crest Shimmer GSAP Loading Entrance
    const intro = { waveFront: 1.35, crestPulse: 1.40, settled: true };
    if (!reduceMotion) {
      intro.waveFront = 0.04;
      intro.crestPulse = -0.22;
      intro.settled = false;
      if (hasGsap) {
        const tl = gsap.timeline({
          defaults: { ease: 'power3.out' },
          onComplete: () => { intro.settled = true; },
        });
        tl.to(intro, { waveFront: 1.35, duration: 2.30, ease: 'power2.out' }, 0.04);
        tl.to(intro, { crestPulse: 1.40, duration: 1.95, ease: 'sine.inOut' }, 0.65);
      }
    }

    // Global Window Pointer Tracking (works continuously at any scroll depth!)
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, vx: 0, vy: 0, active: false, energy: 0 };
    const pulses = [];

    window.addEventListener('mousemove', (e) => {
      const nx = e.clientX * scaleX;
      const ny = e.clientY * scaleY;
      if (pointer.active) {
        pointer.vx = clamp((nx - pointer.tx) * 0.26, -12, 12);
        pointer.vy = clamp((ny - pointer.ty) * 0.26, -12, 12);
      }
      pointer.tx = nx;
      pointer.ty = ny;
      pointer.active = true;

      if (!reduceMotion) {
        for (let k = 0; k < 2; k++) {
          if (trail.length >= MAX_TRAIL) trail.shift();
          const cRoll = rand();
          const col = cRoll < 0.45 ? COL.aqua : cRoll < 0.78 ? COL.lavender : COL.mint;
          trail.push({
            x: nx + (rand() - 0.5) * 12,
            y: ny + (rand() - 0.5) * 12,
            vx: pointer.vx * 0.18 + (rand() - 0.5) * 0.45,
            vy: pointer.vy * 0.18 + (rand() - 0.5) * 0.45,
            r: col[0], g: col[1], b: col[2],
            sz: rand() < 0.72 ? 0 : 1,
            life: 1.0,
          });
        }
      }
    }, { passive: true });

    document.addEventListener('mouseleave', () => { pointer.active = false; });

    window.addEventListener('click', (e) => {
      if (reduceMotion || (e.target && e.target.closest('a, button, input, .modal-card'))) return;
      pulses.push({
        x: e.clientX * scaleX,
        y: e.clientY * scaleY,
        r: 6,
        alpha: 1.0,
      });
    });

    // Parametric Minimalist Architectural Glyph Evaluator (Stages 1..4)
    // Writes cleanly into reusable `out = [x, y, weightMul]` with zero per-call GC!
    const tmpPt = [0, 0];
    function evalMinimalIcon(stage, idx, part, u, norm, t, cx, cy, R, horzTables, scrollPx, out) {
      if (stage === 1) {
        // Stage 1 (#aim): Minimalist Comment Bubble + 3 AI Reply Bars + Corner Spark Bolt
        const bobY = fastSin(t * 1.1) * (R * 0.028);
        const bcx = cx - R * 0.06;
        const bcy = cy + bobY;
        const gap = norm * (R * 0.015);

        if (part < 0.52) {
          samplePoly(BUBBLE_PTS, true, (u + t * 0.032) % 1, tmpPt);
          const sc = R * 0.90 + gap;
          out[0] = bcx + tmpPt[0] * sc;
          out[1] = bcy + tmpPt[1] * sc;
          out[2] = 0.72;
        } else if (part < 0.78) {
          const barIdx = part < 0.61 ? 0 : part < 0.70 ? 1 : 2;
          const barY = bcy + (barIdx - 1) * (R * 0.20);
          const barW = barIdx === 1 ? R * 0.48 : R * (barIdx === 0 ? 0.40 : 0.30);
          const sweep = 0.64 + 0.36 * fastSin(t * 2.5 - barIdx * 0.9 - u * 4.2);
          out[0] = bcx - R * 0.24 + u * barW;
          out[1] = barY + gap * 0.75;
          out[2] = 0.62 * sweep;
        } else {
          samplePoly(BOLT_PTS, true, (u + t * 0.14) % 1, tmpPt);
          const sc = R * 0.36 + gap;
          out[0] = bcx + R * 0.72 + tmpPt[0] * sc;
          out[1] = bcy - R * 0.52 + tmpPt[1] * sc;
          out[2] = 0.70 + 0.18 * fastSin(t * 3.8 - u * 6.28);
        }
        return;
      }

      if (stage === 2) {
        // Stage 2 (#how-it-works): Precision Dual Interlocked Gears + Thin Telemetry Arc
        if (part < 0.56) {
          const gcx = cx - R * 0.24;
          const gcy = cy + R * 0.16;
          const gR = R * 0.52;
          const rot = t * 0.44;
          const cr = Math.cos(rot);
          const sr = Math.sin(rot);
          if (part < 0.40) {
            samplePoly(GEAR1_PTS, true, u, tmpPt);
            const rx = tmpPt[0] * cr - tmpPt[1] * sr;
            const ry = tmpPt[0] * sr + tmpPt[1] * cr;
            const sc = gR + norm * R * 0.013;
            out[0] = gcx + rx * sc;
            out[1] = gcy + ry * sc;
            out[2] = 0.58;
          } else if (part < 0.49) {
            const ang = u * 6.2831853;
            const r = gR * 0.34 + norm * R * 0.011;
            out[0] = gcx + fastCos(ang) * r;
            out[1] = gcy + fastSin(ang) * r;
            out[2] = 0.52;
          } else {
            const sp = Math.floor(((part - 0.49) / 0.07) * 5);
            const spAng = sp * 1.256637 + rot;
            const rSp = lerp(gR * 0.34, gR * 0.76, u);
            const ca = Math.cos(spAng);
            const sa = Math.sin(spAng);
            out[0] = gcx + ca * rSp - sa * norm * 0.9;
            out[1] = gcy + sa * rSp + ca * norm * 0.9;
            out[2] = 0.46;
          }
        } else if (part < 0.88) {
          const gcx = cx + R * 0.38;
          const gcy = cy - R * 0.30;
          const gR = R * 0.35;
          const rot = -t * 0.55 + 0.38;
          const cr = Math.cos(rot);
          const sr = Math.sin(rot);
          if (part < 0.80) {
            samplePoly(GEAR2_PTS, true, u, tmpPt);
            const rx = tmpPt[0] * cr - tmpPt[1] * sr;
            const ry = tmpPt[0] * sr + tmpPt[1] * cr;
            const sc = gR + norm * R * 0.012;
            out[0] = gcx + rx * sc;
            out[1] = gcy + ry * sc;
            out[2] = 0.60;
          } else {
            const ang = u * 6.2831853;
            const r = gR * 0.32 + norm * R * 0.010;
            out[0] = gcx + fastCos(ang) * r;
            out[1] = gcy + fastSin(ang) * r;
            out[2] = 0.52;
          }
        } else {
          const pAng = u * 6.2831853;
          const packet = Math.pow(0.5 + 0.5 * fastCos((u - t * 0.20) * 6.2831853 * 2), 6.0);
          out[0] = cx + fastCos(pAng) * (R * 1.12 + norm * R * 0.011);
          out[1] = cy + fastSin(pAng) * (R * 0.92 + norm * R * 0.011);
          out[2] = 0.28 + packet * 0.68;
        }
        return;
      }

      if (stage === 3) {
        // Stage 3 (#capabilities): Guard Shield + Clean Checkmark + Subtle Telemetry Ring
        const yawCos = Math.cos(0.18 * fastSin(t * 0.82));
        const bobY = fastSin(t * 1.05) * (R * 0.032);
        const scanY = cy + fastSin(t * 1.65) * (R * 0.78);

        if (part < 0.58) {
          samplePoly(SHIELD_PTS, true, (u + t * 0.035) % 1, tmpPt);
          const sc = R * 0.92 + norm * R * 0.019;
          const sx = cx + tmpPt[0] * sc * yawCos;
          const sy = cy + bobY + tmpPt[1] * sc;
          const scanHit = Math.exp(-Math.pow((sy - scanY) / (R * 0.16), 2));
          out[0] = sx;
          out[1] = sy;
          out[2] = 0.64 + scanHit * 0.48;
        } else if (part < 0.86) {
          samplePoly(CHECK_PTS, false, u, tmpPt);
          const perp = norm * R * 0.017;
          const sx = cx + (tmpPt[0] * R * 0.86 + perp) * yawCos;
          const sy = cy + bobY + tmpPt[1] * R * 0.86 + perp * 0.55;
          const scanHit = Math.exp(-Math.pow((sy - scanY) / (R * 0.18), 2));
          out[0] = sx;
          out[1] = sy;
          out[2] = 0.78 + scanHit * 0.52;
        } else {
          const ang = u * 6.2831853 - t * 0.46;
          out[0] = cx + fastCos(ang) * (R * 1.14 + norm * R * 0.012);
          out[1] = cy + bobY + fastSin(ang) * (R * 1.14 + norm * R * 0.012);
          out[2] = 0.36 + 0.24 * fastSin(ang * 3.0 + t * 1.8);
        }
        return;
      }

      // Stage 4 (Minimalist CTA & Footer): Full-Width Dawn Horizon Waveform
      const tb = horzTables[pSt[idx]];
      const fu = u * STEPS;
      const i0 = fu | 0;
      const i1 = i0 < STEPS ? i0 + 1 : STEPS;
      const ft = fu - i0;
      const bx = tb.lx[i0] + (tb.lx[i1] - tb.lx[i0]) * ft;
      const by = tb.ly[i0] + (tb.ly[i1] - tb.ly[i0]) * ft + (cy - H * 0.42);
      const sx = tb.lsx[i0] + (tb.lsx[i1] - tb.lsx[i0]) * ft;
      const sy = tb.lsy[i0] + (tb.lsy[i1] - tb.lsy[i0]) * ft;
      const hw = tb.lhw[i0] + (tb.lhw[i1] - tb.lhw[i0]) * ft;
      const dist = pV[idx] * hw;
      out[0] = bx + sx * dist;
      out[1] = by + sy * dist;
      const centerQuiet = 1 - Math.exp(-Math.pow((u - 0.50) / 0.24, 2)) * (cssW < 1024 ? 0.62 : 0.54);
      out[2] = 0.74 * fastSin(u * Math.PI) * centerQuiet;
    }

    function evalHeroPoint(idx, u, v, layer, st, t, microDriftT, scrollPx, out) {
      const tb = streamTables[st];
      const fu = clamp(u, 0, 1) * STEPS;
      const i0 = fu | 0;
      const i1 = i0 < STEPS ? i0 + 1 : STEPS;
      const ft = fu - i0;

      const baseX = tb.lx[i0] + (tb.lx[i1] - tb.lx[i0]) * ft;
      const baseY = tb.ly[i0] + (tb.ly[i1] - tb.ly[i0]) * ft - scrollPx;
      const sx = tb.lsx[i0] + (tb.lsx[i1] - tb.lsx[i0]) * ft;
      const sy = tb.lsy[i0] + (tb.lsy[i1] - tb.lsy[i0]) * ft;
      const hw = tb.lhw[i0] + (tb.lhw[i1] - tb.lhw[i0]) * ft;

      const microRipple = layer === 0
        ? fastSin(u * 20.0 - microDriftT * 1.35 + v * 7.0 + st) * 0.052
        : fastSin(u * 11.0 - microDriftT + pPhase[idx]) * 0.068;
      const rightSplit = u > 0.50 ? (u - 0.50) * 2.0 : 0;
      const flare = layer === 0 ? 1.0 + 0.24 * rightSplit * pAbsS[idx] : 1.0;
      const dist = (v + microRipple) * hw * flare;

      out[0] = baseX + sx * dist;
      out[1] = baseY + sy * dist;
      out[2] = 1.0;
    }

    // Soft large-radius sinusoidal bridge curves + orbital swirl convergence (zero hairline knots!)
    function evalBridgePoint(styleIdx, q, idx, st, v, layer, t, out) {
      const qClamped = clamp(q, 0, 1);
      const fq = qClamped * B_STEPS;
      const i0 = fq | 0;
      const i1 = i0 < B_STEPS ? i0 + 1 : B_STEPS;
      const ft = fq - i0;

      const bx = bridgeTbl.x[i0] + (bridgeTbl.x[i1] - bridgeTbl.x[i0]) * ft;
      const by = bridgeTbl.y[i0] + (bridgeTbl.y[i1] - bridgeTbl.y[i0]) * ft;
      const bsx = bridgeTbl.sx[i0] + (bridgeTbl.sx[i1] - bridgeTbl.sx[i0]) * ft;
      const bsy = bridgeTbl.sy[i0] + (bridgeTbl.sy[i1] - bridgeTbl.sy[i0]) * ft;
      const bhw = bridgeTbl.hw[i0] + (bridgeTbl.hw[i1] - bridgeTbl.hw[i0]) * ft;

      // Full Hero-grade 5-stream optical-fiber braid + undulating crest swell along bridge!
      const env = fastSin(qClamped * Math.PI);
      const ph = pPhase[idx];
      const braid = fastSin(qClamped * 9.5 - t * 1.1 + st * 1.32);
      const twist = qClamped * 6.8 + st * 0.85 - t * 0.68;
      const twistScale = 0.64 + 0.36 * Math.abs(fastCos(twist));

      let stOff = 0;
      let wMul = 1.0;
      if (st === 0) {
        stOff = (-0.22 + braid * 0.14);
        wMul = 1.08;
      } else if (st === 1) {
        stOff = (0.12 - braid * 0.16);
        wMul = 0.96;
      } else if (st === 2) {
        stOff = (fastCos(qClamped * 5.0 - t * 0.78) * 0.34 + braid * 0.12);
        wMul = 1.04;
      } else if (st === 3) {
        stOff = (0.26 + fastSin(qClamped * 9.0 + t * 0.85) * 0.16);
        wMul = 0.92;
      } else {
        stOff = (-0.28 * Math.cos(qClamped * 4.2) + braid * 0.10);
        wMul = 0.76;
      }

      // Layer-aware volumetric aurora dispersion + crest sprays
      let vEff = v;
      let waveRipple = fastSin(qClamped * 15.0 - t * 1.65 + v * 6.0 + st) * 0.072;
      if (layer === 1) {
        vEff *= 1.16;
        waveRipple *= 1.25;
      } else if (layer === 2) {
        vEff = v * (1.26 + 0.25 * Math.sin(ph)) + fastSin(ph * 2.0 + t * 0.8) * 0.22;
      }

      // Gentle ocean wave breathing perpendicular to spline (scales gently near ends)
      const swellScale = env * (styleIdx === 1 ? 0.36 : styleIdx === 2 ? 0.34 : 0.28);
      const globalSwell = fastSin(qClamped * 8.5 - t * 1.25 + (styleIdx === 1 ? st * 0.5 : 0)) * bhw * swellScale;

      // Soft large-radius normals prevent inside-bend caustic pinching
      const sx = bsx * (0.76 + 0.24 * Math.abs(bsy));
      const sy = bsy;
      const dist = (vEff * twistScale * wMul + stOff * (0.42 + 0.58 * env) + waveRipple) * bhw + globalSwell;

      const flowTwinkle = layer === 0
        ? 0.86 + 0.14 * fastSin(qClamped * 20.0 - t * 2.2 + ph)
        : 0.72 + 0.28 * fastSin(qClamped * 13.0 - t * 1.7 + ph);

      out[0] = bx + sx * dist;
      out[1] = by + sy * dist;
      out[2] = 0.84 * flowTwinkle;
    }

    // Unified 100%-conservation Icon Weight Helper (zero sudden popping between icons and waves!)
    function getIconWeightMul(isGlyph, layer, part, baseW) {
      if (isGlyph) return baseW * 0.23;
      if (layer === 2) return baseW * 0.085;
      return baseW * (part > 0.82 ? 0.048 : 0.036);
    }

    let lastNow = performance.now();
    const startNow = lastNow;
    let smoothScrollStage = -1;
    const ptA = [0, 0, 1];
    const ptB = [0, 0, 1];
    const ptBr = [0, 0, 1];

    function frame(now) {
      if (document.hidden && !reduceMotion) {
        lastNow = now;
        requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min(0.032, (now - lastNow) * 0.001);
      lastNow = now;
      const t = reduceMotion ? 0 : (now - startNow) * 0.001;
      const scrollPx = (window.scrollY || window.pageYOffset || 0) * scaleY;
      const rawScroll = window.scrollY || window.pageYOffset || 0;

      if (!hasGsap && !reduceMotion && !intro.settled) {
        const p1 = clamp(t / 2.25, 0, 1);
        const e1 = 1 - Math.pow(1 - p1, 2.2);
        intro.waveFront = 0.02 + e1 * 1.28;
        const p2 = clamp((t - 0.60) / 1.90, 0, 1);
        const e2 = 0.5 - 0.5 * Math.cos(p2 * Math.PI);
        intro.crestPulse = -0.22 + e2 * 1.60;
        if (t >= 2.55) intro.settled = true;
      }

      if (pointer.active) {
        pointer.x += (pointer.tx - pointer.x) * 0.11;
        pointer.y += (pointer.ty - pointer.y) * 0.11;
        pointer.energy += (1 - pointer.energy) * 0.09;
      } else {
        pointer.energy += (0 - pointer.energy) * 0.04;
      }
      pointer.vx *= 0.89;
      pointer.vy *= 0.89;

      for (let k = pulses.length - 1; k >= 0; k--) {
        pulses[k].r += 235 * dt;
        pulses[k].alpha *= 0.952;
        if (pulses[k].alpha < 0.03) pulses.splice(k, 1);
      }

      const ptrUn = clamp(pointer.x / (W || 1), 0, 1);
      const ptrWaveAmp = pointer.energy * (Math.hypot(pointer.vx, pointer.vy) * 0.55 + 4.5);

      const triggers = landmarks.scrollTriggers;
      let targetStage = 0;
      if (rawScroll <= triggers[0]) {
        targetStage = 0;
      } else if (rawScroll >= triggers[4]) {
        targetStage = 4;
      } else {
        for (let k = 0; k < 4; k++) {
          if (rawScroll >= triggers[k] && rawScroll <= triggers[k + 1]) {
            const span = Math.max(1, triggers[k + 1] - triggers[k]);
            targetStage = k + clamp((rawScroll - triggers[k]) / span, 0, 1);
            break;
          }
        }
      }

      // Velvety 2.15/sec damping + unhurried scroll-to-form pacing so morphing never rushes
      if (smoothScrollStage < 0 || reduceMotion) {
        smoothScrollStage = targetStage;
      } else {
        const followRate = 2.15;
        smoothScrollStage += (targetStage - smoothScrollStage) * (1.0 - Math.exp(-followRate * dt));
        if (Math.abs(targetStage - smoothScrollStage) < 0.0008) {
          smoothScrollStage = targetStage;
        }
      }

      const stA = Math.min(3, Math.floor(smoothScrollStage));
      const stB = stA + 1;
      const stageFrac = smoothScrollStage - stA;

      const heroTopClear = landmarks.navHeightCss * scaleY + 6 * scaleY;
      const heroFadeSpan = 32 * scaleY;
      const rawHeroEffH = Math.max(380, heroCssH * scaleY - landmarks.navHeightCss * scaleY * 0.28);
      const heroEffH = cssW < cssH * 1.1
        ? clamp(W * 0.78, 280 * scaleY, rawHeroEffH * 0.84)
        : rawHeroEffH;

      // Smooth gentle S-curve pacing with clean settled plateaus at both ends
      const linStage = clamp((stageFrac - 0.04) / 0.90, 0, 1);
      const dwellFrac = lerp(linStage, smoothstep(0.04, 0.94, stageFrac), 0.36);
      const isDwellingA = dwellFrac <= 0.001;
      const isDwellingB = dwellFrac >= 0.999;

      if (stA === 0) {
        updateStreamTables(masterGuide, streamTables, STEPS, W, heroEffH, t, ptrUn, ptrWaveAmp);
      }
      if (stB === 4 || stA === 4) {
        updateStreamTables(horizonGuide, horizonTables, STEPS, W, H * 0.72, t * 0.85, ptrUn, ptrWaveAmp * 0.7);
      }

      const cxA = landmarks.stageDocX[stA] * W;
      const cyA = landmarks.stageDocY[stA] - scrollPx;
      const radA = landmarks.stageRadius[stA];

      const cxB = landmarks.stageDocX[stB] * W;
      const cyB = landmarks.stageDocY[stB] - scrollPx;
      const radB = landmarks.stageRadius[stB];

      // Build wide-radius 7-point C1 Catmull-Rom ocean wave splines (Hero leaves screen completely & loops back naturally!)
      if (!isDwellingA && !isDwellingB) {
        const isCompact = cssW < 1024;
        if (stA === 0) {
          // Style 1: Hero wave exits OFF-SCREEN RIGHT (1.04W -> 1.14W), arcs naturally outside right edge, re-enters cleanly below Sleek Showcase!
          const tbC = streamTables[0];
          const hxEnd = tbC.lx[STEPS];
          const hyEnd = tbC.ly[STEPS] - scrollPx;
          const tdx = tbC.lx[STEPS] - tbC.lx[STEPS - 8];
          const tdy = tbC.ly[STEPS] - tbC.ly[STEPS - 8];
          const tdLen = Math.hypot(tdx, tdy) || 1;
          const hHwEnd = Math.max(30, tbC.lhw[STEPS]);
          const ySpan = Math.max(220, (cyB - hyEnd));
          const p1x = hxEnd + (tdx / tdLen) * (W * 0.085);
          const p1y = hyEnd + (tdy / tdLen) * (W * 0.085) + ySpan * 0.08;
          const turnApexX = isCompact ? W * 1.12 : W * 1.15;

          bPts7[0][0] = hxEnd; bPts7[0][1] = hyEnd; bPts7[0][2] = hHwEnd;
          bPts7[1][0] = p1x; bPts7[1][1] = p1y; bPts7[1][2] = Math.max(34, H * 0.062);
          bPts7[2][0] = turnApexX; bPts7[2][1] = hyEnd + ySpan * 0.32; bPts7[2][2] = Math.max(34, H * 0.064);
          bPts7[3][0] = isCompact ? W * 0.88 : W * 0.96; bPts7[3][1] = hyEnd + ySpan * 0.52; bPts7[3][2] = Math.max(32, H * 0.060);
          bPts7[4][0] = isCompact ? W * 0.64 : clamp(cxB - W * 0.02, W * 0.64, W * 0.78); bPts7[4][1] = hyEnd + ySpan * 0.70; bPts7[4][2] = Math.max(36, H * 0.056);
          bPts7[5][0] = isCompact ? W * 0.53 : clamp(cxB - W * 0.07, W * 0.59, W * 0.71); bPts7[5][1] = hyEnd + ySpan * 0.86; bPts7[5][2] = Math.max(44, radB * 0.64);
          bPts7[6][0] = cxB; bPts7[6][1] = cyB; bPts7[6][2] = Math.max(48, radB * 0.76);
          updateBridgeSpline(bPts7, B_STEPS, bridgeTbl);
        } else if (stA === 1) {
          // Style 2: Balanced wide-radius 7-point S-wave unspooling seamlessly out of Stage 1 -> Stage 2 Gears
          const yStart = cyA + radA * 0.06;
          const yEnd = cyB;
          if (isCompact) {
            bPts7[0][0] = cxA; bPts7[0][1] = yStart; bPts7[0][2] = Math.max(48, radA * 0.76);
            bPts7[1][0] = W * 0.75; bPts7[1][1] = lerp(yStart, yEnd, 0.16); bPts7[1][2] = Math.max(32, H * 0.044);
            bPts7[2][0] = W * 0.92; bPts7[2][1] = lerp(yStart, yEnd, 0.34); bPts7[2][2] = Math.max(28, H * 0.040);
            bPts7[3][0] = W * 0.94; bPts7[3][1] = lerp(yStart, yEnd, 0.52); bPts7[3][2] = Math.max(28, H * 0.040);
            bPts7[4][0] = W * 0.84; bPts7[4][1] = lerp(yStart, yEnd, 0.70); bPts7[4][2] = Math.max(32, H * 0.044);
            bPts7[5][0] = W * 0.64; bPts7[5][1] = lerp(yStart, yEnd, 0.86); bPts7[5][2] = Math.max(42, radB * 0.64);
            bPts7[6][0] = cxB; bPts7[6][1] = yEnd; bPts7[6][2] = Math.max(48, radB * 0.76);
          } else {
            bPts7[0][0] = cxA; bPts7[0][1] = yStart; bPts7[0][2] = Math.max(48, radA * 0.76);
            bPts7[1][0] = clamp(cxA + W * 0.035, W * 0.68, W * 0.84); bPts7[1][1] = lerp(yStart, yEnd, 0.16); bPts7[1][2] = Math.max(42, H * 0.056);
            bPts7[2][0] = clamp(cxA + W * 0.015, W * 0.64, W * 0.82); bPts7[2][1] = lerp(yStart, yEnd, 0.34); bPts7[2][2] = Math.max(38, H * 0.060);
            bPts7[3][0] = lerp(cxA, cxB, 0.44); bPts7[3][1] = lerp(yStart, yEnd, 0.54); bPts7[3][2] = Math.max(38, H * 0.064);
            bPts7[4][0] = clamp(cxB - W * 0.025, W * 0.16, W * 0.34); bPts7[4][1] = lerp(yStart, yEnd, 0.74); bPts7[4][2] = Math.max(38, H * 0.058);
            bPts7[5][0] = clamp(cxB - W * 0.035, W * 0.15, W * 0.32); bPts7[5][1] = lerp(yStart, yEnd, 0.88); bPts7[5][2] = Math.max(44, radB * 0.66);
            bPts7[6][0] = cxB; bPts7[6][1] = yEnd; bPts7[6][2] = Math.max(48, radB * 0.76);
          }
          updateBridgeSpline(bPts7, B_STEPS, bridgeTbl);
        } else if (stA === 2) {
          // Style 3: Balanced wide-radius 7-point S-wave unspooling seamlessly out of Stage 2 -> Stage 3 Shield
          const yStart = cyA + radA * 0.06;
          const yEnd = cyB;
          if (isCompact) {
            bPts7[0][0] = cxA; bPts7[0][1] = yStart; bPts7[0][2] = Math.max(48, radA * 0.76);
            bPts7[1][0] = W * 0.72; bPts7[1][1] = lerp(yStart, yEnd, 0.18); bPts7[1][2] = Math.max(32, H * 0.044);
            bPts7[2][0] = W * 0.89; bPts7[2][1] = lerp(yStart, yEnd, 0.36); bPts7[2][2] = Math.max(28, H * 0.040);
            bPts7[3][0] = W * 0.91; bPts7[3][1] = lerp(yStart, yEnd, 0.54); bPts7[3][2] = Math.max(28, H * 0.040);
            bPts7[4][0] = W * 0.80; bPts7[4][1] = lerp(yStart, yEnd, 0.72); bPts7[4][2] = Math.max(32, H * 0.044);
            bPts7[5][0] = W * 0.62; bPts7[5][1] = lerp(yStart, yEnd, 0.88); bPts7[5][2] = Math.max(42, radB * 0.64);
            bPts7[6][0] = cxB; bPts7[6][1] = yEnd; bPts7[6][2] = Math.max(48, radB * 0.76);
          } else {
            bPts7[0][0] = cxA; bPts7[0][1] = yStart; bPts7[0][2] = Math.max(48, radA * 0.76);
            bPts7[1][0] = clamp(cxA - W * 0.035, W * 0.16, W * 0.32); bPts7[1][1] = lerp(yStart, yEnd, 0.16); bPts7[1][2] = Math.max(42, H * 0.056);
            bPts7[2][0] = clamp(cxA - W * 0.015, W * 0.18, W * 0.36); bPts7[2][1] = lerp(yStart, yEnd, 0.34); bPts7[2][2] = Math.max(38, H * 0.060);
            bPts7[3][0] = lerp(cxA, cxB, 0.44); bPts7[3][1] = lerp(yStart, yEnd, 0.54); bPts7[3][2] = Math.max(38, H * 0.064);
            bPts7[4][0] = clamp(cxB + W * 0.025, W * 0.66, W * 0.84); bPts7[4][1] = lerp(yStart, yEnd, 0.74); bPts7[4][2] = Math.max(38, H * 0.058);
            bPts7[5][0] = clamp(cxB + W * 0.035, W * 0.68, W * 0.85); bPts7[5][1] = lerp(yStart, yEnd, 0.88); bPts7[5][2] = Math.max(44, radB * 0.66);
            bPts7[6][0] = cxB; bPts7[6][1] = yEnd; bPts7[6][2] = Math.max(48, radB * 0.76);
          }
          updateBridgeSpline(bPts7, B_STEPS, bridgeTbl);
        } else {
          // Style 4: Stage 3 Shield Base -> Wide Sweeping Wave -> CTA Horizon Wave
          bPts5[0][0] = cxA; bPts5[0][1] = cyA + radA * 0.08; bPts5[0][2] = Math.max(48, radA * 0.76);
          bPts5[1][0] = isCompact ? W * 0.72 : W * 0.78; bPts5[1][1] = lerp(cyA, cyB, 0.30); bPts5[1][2] = Math.max(36, H * 0.058);
          bPts5[2][0] = isCompact ? W * 0.78 : W * 0.48; bPts5[2][1] = lerp(cyA, cyB, 0.58); bPts5[2][2] = Math.max(38, H * 0.064);
          bPts5[3][0] = isCompact ? W * 0.62 : W * 0.24; bPts5[3][1] = lerp(cyA, cyB, 0.82); bPts5[3][2] = Math.max(38, H * 0.058);
          bPts5[4][0] = W * 0.50; bPts5[4][1] = cyB + H * 0.02; bPts5[4][2] = Math.max(48, H * 0.068);
          updateBridgeSpline(bPts5, B_STEPS, bridgeTbl);
        }
      }

      hdr.set(bgHDR);

      const waveFront = intro.waveFront;
      const crestPulse = intro.crestPulse;
      const isSettled = intro.settled;
      const mouseR = 148;
      const mouseR2 = mouseR * mouseR;
      const hasMouse = pointer.energy > 0.02;
      const hasPulses = pulses.length > 0;
      const dtStep = reduceMotion ? 0 : dt;
      const microDriftT = t * 1.15;
      const twT = t * 2.2;
      const isCompact = cssW < 1024;

      // Continuous flight parameterization across bridges (zero freeze knots at start/end!)
      const flightSpan = 1.56;
      const packetSpan = 0.86;
      const advTotal = flightSpan + packetSpan;

      // =====================================================================
      // 1. Render Unified Continuous Wave Particles (100% Conserved Every Frame)
      // =====================================================================
      for (let i = 0; i < UNI_COUNT; i++) {
        const st = pSt[i];
        const u = pU[i];
        const v = pV[i];
        const layer = pLayer[i];
        const part = pPart[i];
        const norm = pNorm[i];
        const isGlyph = pGlyph[i] === 1;
        const ph = pPhase[i];
        const uSpan = Math.max(0.001, pU1[i] - pU0[i]);
        const uNorm = (u - pU0[i]) / uSpan;

        let x = 0;
        let y = 0;
        let w = pWeight[i];
        let boost = 1.0;

        if (isDwellingA && stA === 0) {
          // Pure Hero resting state: full 5-stream optical-fiber glow + Left->Right load arrival
          let loadAlpha = 1.0;
          let loadTx = 0.0;
          let loadTy = 0.0;
          if (!isSettled) {
            const uArr = clamp(u * 0.88 + st * 0.015, 0, 1);
            const arrival = clamp((waveFront - uArr) / 0.20, 0, 1);
            if (arrival <= 0.004) continue;
            const eased = arrival * arrival * (3 - 2 * arrival);
            const rem = 1 - eased;
            loadTx = -rem * (110 * scaleX);
            loadTy = fastSin(eased * Math.PI * 1.4 - u * 4.5) * rem * (42 * scaleY);
            loadAlpha = eased * eased;
            const dp = u - crestPulse;
            if (dp > -0.18 && dp < 0.18) {
              const k = 1 - Math.abs(dp) / 0.18;
              boost = 1 + k * k * 0.48;
            }
          }
          evalHeroPoint(i, u, v, layer, st, t, microDriftT, scrollPx, ptA);
          x = ptA[0] + loadTx;
          y = ptA[1] + loadTy;
          const fIn = pFadeIn[i];
          const fOt = pFadeOt[i];
          const eA = fIn <= 0 ? 1 : clamp(uNorm / fIn, 0, 1);
          const eB = fOt <= 0 ? 1 : clamp((1 - uNorm) / fOt, 0, 1);
          const endFade = eA * eA * (3 - 2 * eA) * (eB * eB * (3 - 2 * eB));
          const flowPulse = 0.86 + 0.14 * fastSin(u * 26.0 - t * 2.8 + ph);
          const tw = layer === 0 ? flowPulse : 0.72 + 0.28 * fastSin(twT * 1.4 + ph);
          w *= endFade * tw * loadAlpha;
        } else if (isDwellingA || isDwellingB) {
          // 100%-conserved Icon / Horizon resting state (zero skipped particles!)
          const stActive = isDwellingA ? stA : stB;
          const cAx = isDwellingA ? cxA : cxB;
          const cAy = isDwellingA ? cyA : cyB;
          const cR = isDwellingA ? radA : radB;
          if (stActive === 4) {
            evalMinimalIcon(4, i, part, u, norm, t, cAx, cAy, cR, horizonTables, scrollPx, ptA);
            x = ptA[0];
            y = ptA[1];
            w *= ptA[2] * 0.84 * (0.85 + 0.15 * fastSin(u * 20.0 - t * 2.2 + ph));
          } else {
            const effPart = (!isGlyph && part > 0.82) ? 0.90 : part;
            evalMinimalIcon(stActive, i, effPart, u, norm, t, cAx, cAy, cR, horizonTables, scrollPx, ptA);
            x = ptA[0];
            y = ptA[1];
            w = getIconWeightMul(isGlyph, layer, part, w * ptA[2]);
          }
        } else if (stA === 0) {
          // Active Transition 0 -> 1: Hero flows OUT right screen edge (s <= 1.0), curves offscreen, re-enters smoothly & continuously weaves into Stage 1!
          const moveAmt = smoothstep(0.0, 0.22, dwellFrac);
          const tailMin = lerp(0.0, 2.44, Math.pow(dwellFrac, 1.38));
          const headMax = lerp(1.0, 2.66, Math.pow(dwellFrac, 0.84));
          const stagger = (pAbsS[i] * 0.07 + (ph / 6.2831853) * 0.12 - 0.05) * moveAmt;
          const s = lerp(u, lerp(tailMin, headMax, uNorm), moveAmt) + stagger;

          const fIn = lerp(pFadeIn[i], 0.34, moveAmt);
          const fOt = lerp(pFadeOt[i], 0.20, moveAmt);
          const eA = smoothstep(0.0, fIn, uNorm);
          const eB = smoothstep(0.0, fOt, 1.0 - uNorm);
          const eWave = eA * lerp(eB, 0.55 + 0.45 * eB, smoothstep(0.88, 1.24, s));
          const tailMist = 1.0 + moveAmt * Math.pow(1.0 - uNorm, 1.5) * 0.44;
          const vFeathered = v * tailMist;
          const effPart = (!isGlyph && part > 0.82) ? 0.90 : part;
          const qBridge = clamp((s - 0.88) / 1.50, 0, 1);

          if (s <= 0.88) {
            evalHeroPoint(i, s, vFeathered, layer, st, t, microDriftT, scrollPx, ptA);
            x = ptA[0];
            y = ptA[1];
            const flowPulse = 0.86 + 0.14 * fastSin(s * 26.0 - t * 2.8 + ph);
            w *= eA * eB * flowPulse;
          } else if (s < 1.04) {
            // Smooth offscreen-right C1 frame blend [0.88 .. 1.04] while wave is already past viewport right edge!
            const cBlend = smoothstep(0.88, 1.04, s);
            evalHeroPoint(i, Math.min(1.0, s), vFeathered, layer, st, t, microDriftT, scrollPx, ptA);
            evalBridgePoint(0, qBridge, i, st, vFeathered, layer, t, ptBr);
            x = lerp(ptA[0], ptBr[0], cBlend);
            y = lerp(ptA[1], ptBr[1], cBlend);
            const heroW = eA * eB * (0.86 + 0.14 * fastSin(s * 26.0 - t * 2.8 + ph));
            const bridgeW = eWave * ptBr[2] * (isCompact ? 0.72 : 1.0);
            w *= lerp(heroW, bridgeW, cBlend);
          } else if (s < 1.72) {
            evalBridgePoint(0, qBridge, i, st, vFeathered, layer, t, ptBr);
            x = ptBr[0];
            y = ptBr[1];
            w *= eWave * ptBr[2] * (isCompact ? 0.72 : 1.0);
          } else {
            // Continuous wave-to-form weaving condensation (qBridge continues advancing 0.56->1.0 while settling!)
            const settle = smoothstep(1.72, 2.38, s);
            evalBridgePoint(0, qBridge, i, st, vFeathered * (1.0 + fastSin(settle * Math.PI) * 0.24), layer, t, ptBr);
            evalMinimalIcon(1, i, effPart, u, norm, t, cxB, cyB, radB, horizonTables, scrollPx, ptB);
            const orbAng = ph + part * 6.2831853 + (1.0 - settle) * 1.6;
            const arcR = fastSin(settle * Math.PI) * radB * 0.34;
            const curveArc = smoothstep(0.0, 0.88, settle);
            x = lerp(ptBr[0], ptB[0], curveArc) + fastCos(orbAng) * arcR * (1.0 - settle * 0.35);
            y = lerp(ptBr[1], ptB[1], curveArc) + fastSin(orbAng) * arcR * 0.72 * (1.0 - settle * 0.35);
            const wWave = w * ptBr[2] * eWave * (isCompact ? 0.72 : 1.0);
            const wIcon = getIconWeightMul(isGlyph, layer, part, w * ptB[2]);
            w = lerp(wWave, wIcon, settle);
          }
        } else {
          // Active Transitions 1->2, 2->3, 3->4: Non-Stalling Continuous Curved Erase (ptA -> bridge) & Curved Weave Create (bridge -> ptB)
          const traceOrd = clamp(part * 0.56 + uNorm * 0.24 + (ph / 6.2831853) * 0.20, 0, 1);
          const travel = dwellFrac * advTotal - (1.0 - traceOrd) * packetSpan;
          const f = clamp(travel / flightSpan, 0, 1);
          const rearFeather = 0.55 + 0.45 * smoothstep(0.0, 0.32, traceOrd);
          const effPart = (!isGlyph && part > 0.82) ? 0.90 : part;
          const compactWaveFade = isCompact ? (1.0 - 0.50 * fastSin(f * Math.PI)) : 1.0;

          if (travel <= 0.0) {
            evalMinimalIcon(stA, i, effPart, u, norm, t, cxA, cyA, radA, horizonTables, scrollPx, ptA);
            x = ptA[0];
            y = ptA[1];
            w = getIconWeightMul(isGlyph, layer, part, w * ptA[2]);
          } else if (f < 0.34) {
            // Smooth Continuous Curved Erasure: strokes peel off Stage A while advancing directly along bridge (q = f)!
            const unspool = smoothstep(0.0, 0.34, f);
            evalMinimalIcon(stA, i, effPart, u, norm, t, cxA, cyA, radA, horizonTables, scrollPx, ptA);
            evalBridgePoint(stA, f, i, st, v * (1.0 + (1.0 - unspool) * 0.25), layer, t, ptBr);
            const peelAng = ph + part * 6.2831853 + unspool * 1.45;
            const peelR = fastSin(unspool * Math.PI) * radA * 0.36;
            x = lerp(ptA[0], ptBr[0], unspool) + fastCos(peelAng) * peelR;
            y = lerp(ptA[1], ptBr[1], unspool) + fastSin(peelAng) * peelR * 0.72;
            const wIconA = getIconWeightMul(isGlyph, layer, part, w * ptA[2]);
            const wWave = w * ptBr[2] * rearFeather * compactWaveFade;
            w = lerp(wIconA, wWave, unspool);
          } else if (f < 0.66) {
            const tailMist = 1.0 + Math.pow(1.0 - traceOrd, 1.4) * 0.38;
            evalBridgePoint(stA, f, i, st, v * tailMist, layer, t, ptBr);
            x = ptBr[0];
            y = ptBr[1];
            w *= ptBr[2] * rearFeather * compactWaveFade;
          } else {
            // Smooth Continuous Curved Creation: wave keeps gliding (q = f) & blossoms smoothly onto Stage B strokes!
            const settle = smoothstep(0.66, 1.0, f);
            evalBridgePoint(stA, f, i, st, v * (1.0 + fastSin(settle * Math.PI) * 0.24), layer, t, ptBr);
            evalMinimalIcon(stB, i, effPart, u, norm, t, cxB, cyB, radB, horizonTables, scrollPx, ptB);
            if (stB === 4) {
              x = lerp(ptBr[0], ptB[0], settle);
              y = lerp(ptBr[1], ptB[1], settle);
              w *= lerp(ptBr[2] * rearFeather * compactWaveFade, ptB[2] * 0.84, settle);
            } else {
              const weaveAng = ph + part * 6.2831853 - (1.0 - settle) * 1.55;
              const weaveR = fastSin(settle * Math.PI) * radB * 0.34;
              const curveArc = smoothstep(0.0, 0.88, settle);
              x = lerp(ptBr[0], ptB[0], curveArc) + fastCos(weaveAng) * weaveR * (1.0 - settle * 0.35);
              y = lerp(ptBr[1], ptB[1], curveArc) + fastSin(weaveAng) * weaveR * 0.72 * (1.0 - settle * 0.35);
              const wWave = w * ptBr[2] * rearFeather * compactWaveFade;
              const wIconB = getIconWeightMul(isGlyph, layer, part, w * ptB[2]);
              w = lerp(wWave, wIconB, settle);
            }
          }
        }

        // Strict top navbar clearance fade & viewport cull
        if (y <= heroTopClear || y >= H + 4 || x < -4 || x >= W + 4) continue;

        if (hasMouse) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < mouseR2) {
            const d = Math.sqrt(d2) || 1;
            const f = 1 - d / mouseR;
            const inf = f * f * pointer.energy;
            const rx = dx / d;
            const ry = dy / d;
            const swirlSign = pPhase[i] > 3.14159 ? 1.0 : -1.0;
            const mob = layer === 2 ? 1.48 : 0.94;
            const harm = 0.78 + 0.22 * fastSin(d * 0.08 - t * 6.0);
            pVelX[i] += (rx * 1.95 * harm - ry * 1.25 * swirlSign + pointer.vx * 0.22) * inf * mob;
            pVelY[i] += (ry * 1.95 * harm + rx * 1.25 * swirlSign + pointer.vy * 0.22) * inf * mob;
            boost *= 1.0 + inf * 0.45;
          }
        }

        if (hasPulses) {
          for (let k = 0; k < pulses.length; k++) {
            const rp = pulses[k];
            const dx = x - rp.x;
            const dy = y - rp.y;
            const d = Math.hypot(dx, dy) || 1;
            const band = Math.abs(d - rp.r);
            if (band < 46) {
              const ringF = (1 - band / 46) * rp.alpha;
              pVelX[i] += (dx / d) * ringF * 1.65;
              pVelY[i] += (dy / d) * ringF * 1.65;
              boost *= 1.0 + ringF * 0.42;
            }
          }
        }

        if (pDispX[i] !== 0 || pDispY[i] !== 0 || pVelX[i] !== 0 || pVelY[i] !== 0) {
          pVelX[i] = (pVelX[i] - pDispX[i] * 0.026) * 0.914;
          pVelY[i] = (pVelY[i] - pDispY[i] * 0.026) * 0.914;
          pDispX[i] += pVelX[i];
          pDispY[i] += pVelY[i];
          if (Math.abs(pDispX[i]) < 0.04 && Math.abs(pVelX[i]) < 0.04) { pDispX[i] = 0; pVelX[i] = 0; }
          if (Math.abs(pDispY[i]) < 0.04 && Math.abs(pVelY[i]) < 0.04) { pDispY[i] = 0; pVelY[i] = 0; }
          x += pDispX[i];
          y += pDispY[i];
        }

        const topF = y < heroTopClear + heroFadeSpan
          ? smoothstep(heroTopClear, heroTopClear + heroFadeSpan, y)
          : 1;
        // Softly soften ink intensity strictly inside Hero text reading corridor (desktop left + tablet upper fold) while dwelling at top
        let heroTextSoft = 1.0;
        if (scrollPx < 140) {
          if (!isCompact && x < W * 0.46 && y > H * 0.25 && y < H * 0.80) {
            heroTextSoft = 0.42 + 0.58 * smoothstep(W * 0.32, W * 0.46, x);
          } else if (isCompact && y > H * 0.14 && y < H * 0.46) {
            heroTextSoft = 0.46 + 0.54 * smoothstep(H * 0.30, H * 0.46, y);
          }
        }
        w *= boost * topF * heroTextSoft;
        if (w < 0.022) continue;
        plotCrispHDR(hdr, W, H, x, y, pSize[i], pR[i], pG[i], pB[i], w);
      }

      // 2. Render subtle deep obsidian parallax sky specs for unbroken page atmosphere
      for (let i = 0; i < DUST_COUNT; i++) {
        const pyFrac = dustY[i];
        const vy = ((pyFrac * H * 1.85 - scrollPx * 0.28) % H + H) % H;
        if (vy <= heroTopClear || vy >= H) continue;
        const vx = dustX[i] * W + fastSin(t * 0.22 + pyFrac * 16.0) * 16;
        const w = dustW[i] * (0.7 + 0.3 * fastSin(t * 1.4 + dustX[i] * 12.0));
        plotCrispHDR(hdr, W, H, vx, vy, 0, dustR[i], dustG[i], dustB[i], w);
      }

      // 3. Crisp micro-particle cursor trail (zero glow halos!)
      for (let k = trail.length - 1; k >= 0; k--) {
        const tp = trail[k];
        tp.x += tp.vx;
        tp.y += tp.vy;
        tp.vx *= 0.95;
        tp.vy *= 0.95;
        tp.life -= dt * 1.15;
        if (tp.life <= 0) {
          trail.splice(k, 1);
          continue;
        }
        plotCrispHDR(hdr, W, H, tp.x, tp.y, tp.sz, tp.r, tp.g, tp.b, tp.life * 0.95);
      }

      // Transparent premultiplied mineral-ink HDR output -> ImageData RGBA
      const out = frameImg.data;
      const totalPx = W * H;
      for (let p = 0, h4 = 0; p < totalPx; p++, h4 += 4) {
        const ws = hdr[h4 + 3];
        if (ws === 0) {
          out[h4 + 3] = 0;
          continue;
        }
        const inv = 255 / ws;
        const rr = (hdr[h4] * inv) | 0;
        const gg = (hdr[h4 + 1] * inv) | 0;
        const bb = (hdr[h4 + 2] * inv) | 0;
        out[h4] = rr > 255 ? 255 : rr;
        out[h4 + 1] = gg > 255 ? 255 : gg;
        out[h4 + 2] = bb > 255 ? 255 : bb;
        out[h4 + 3] = ws < TONE_MAX ? TONE_LUT[ws] : 255;
      }

      ctx.putImageData(frameImg, 0, 0);

      // 4. Lower optical-fiber wave reflection strictly clipped INSIDE #sleekWaveCanvas
      const heroVisible = scrollPx < landmarks.heroBottomDoc * scaleY + H * 0.25;
      if (sleekCtx && sleekImg && sleekGuide && heroVisible) {
        const sData = sleekImg.data;
        sData.fill(0);
        const sg = sleekGuide;
        const sleekLoadFade = isSettled ? 1 : clamp(waveFront * 0.9, 0, 1);
        for (let i = 0; i < SLEEK_COUNT; i++) {
          let u = spU[i];
          if (dtStep > 0) {
            u += spSpd[i] * dtStep;
            if (u > 1) u -= 1;
            spU[i] = u;
          }
          const fu = u * 120;
          const i0 = fu | 0;
          const i1 = i0 < 120 ? i0 + 1 : 120;
          const ft = fu - i0;
          const x = sg.x[i0] + (sg.x[i1] - sg.x[i0]) * ft;
          const und = fastSin(u * Math.PI * 2.2 - t * 0.72) * SH * 0.036;
          const y = sg.y[i0] + (sg.y[i1] - sg.y[i0]) * ft + und + spV[i] * (sg.hw[i0] + (sg.hw[i1] - sg.hw[i0]) * ft);
          const a = spAlpha[i] * fastSin(u * Math.PI) * sleekLoadFade;
          if (a < 0.025) continue;
          const ix = x | 0;
          const iy = y | 0;
          plotSleekPixel(sData, SW, SH, ix, iy, spR[i], spG[i], spB[i], a);
          if (spSz[i] === 1) {
            plotSleekPixel(sData, SW, SH, ix + 1, iy, spR[i], spG[i], spB[i], a * 0.55);
          }
        }
        sleekCtx.putImageData(sleekImg, 0, 0);
      }

      if (!reduceMotion) requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  document.addEventListener('DOMContentLoaded', initContinuousMorphEngine);
})();
