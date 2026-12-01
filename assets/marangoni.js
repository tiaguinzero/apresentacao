/* ==========================================================================
   marangoni.js — Navegação de apresentação + Animações físicas do Efeito
   Marangoni (Slide 4: Tensão Superficial & Casco 3D | Slide 5: Modelo Físico)
   ========================================================================== */

(() => {
  'use strict';

  const SLIDE_W = 1440;
  const SLIDE_H = 810;

  const slides = Array.from(document.querySelectorAll('.slide'));
  const totalSlides = slides.length;
  let currentIndex = 0;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Utility: Complementary error function erfc(x) (Abramowitz & Stegun) ----------
  function erfc(x) {
    const z = Math.abs(x);
    const t = 1.0 / (1.0 + 0.5 * z);
    const ans =
      t *
      Math.exp(
        -z * z -
          1.26551223 +
          t *
            (1.00002368 +
              t *
                (0.37409196 +
                  t *
                    (0.09678418 +
                      t *
                        (-0.18628806 +
                          t *
                            (0.27886807 +
                              t *
                                (-1.13520398 +
                                  t *
                                    (1.48851587 +
                                      t * (-0.82215223 + t * 0.17087277))))))))
      );
    return x >= 0 ? ans : 2.0 - ans;
  }

  // ---------- Utility: High-DPI canvas setup ----------
  function setupHiDPICanvas(canvas, logicalW, logicalH) {
    const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
    canvas.width = Math.round(logicalW * dpr);
    canvas.height = Math.round(logicalH * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  // ---------- Utility: Draw vector arrow over math symbol (e.g. F_M, F_arr) ----------
  function drawVectorLabel(ctx, mainChar, subText, cx, cy, fontSize, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.textBaseline = 'alphabetic';

    // Measure main italic letter
    ctx.font = `italic 600 ${fontSize}px Georgia, "Times New Roman", serif`;
    const mainW = ctx.measureText(mainChar).width;

    const subSize = Math.round(fontSize * 0.62);
    ctx.font = `600 ${subSize}px Georgia, "Times New Roman", serif`;
    const subW = subText ? ctx.measureText(subText).width : 0;

    const totalW = mainW + subW;
    const x0 = cx - totalW / 2;

    // Main char
    ctx.font = `italic 600 ${fontSize}px Georgia, "Times New Roman", serif`;
    ctx.fillText(mainChar, x0, cy);

    // Subscript
    if (subText) {
      ctx.font = `600 ${subSize}px Georgia, "Times New Roman", serif`;
      ctx.fillText(subText, x0 + mainW - 1, cy + fontSize * 0.22);
    }

    // Little vector arrow above mainChar
    const ay = cy - fontSize * 0.88;
    const ax1 = x0 + 2;
    const ax2 = x0 + mainW + 3;
    ctx.lineWidth = Math.max(1.25, fontSize * 0.068);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax1, ay);
    ctx.lineTo(ax2, ay);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(ax2, ay);
    ctx.lineTo(ax2 - fontSize * 0.22, ay - fontSize * 0.14);
    ctx.moveTo(ax2, ay);
    ctx.lineTo(ax2 - fontSize * 0.22, ay + fontSize * 0.14);
    ctx.stroke();
    ctx.restore();
  }

  // ---------- Utility: Draw sleek filled arrow ----------
  function drawArrow(ctx, x1, y1, x2, y2, headLen, headHalfW, shaftW, color) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const ang = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(ang);
    ctx.fillStyle = color;

    const shaftEnd = Math.max(0, len - headLen + 1);
    ctx.beginPath();
    ctx.moveTo(0, -shaftW / 2);
    ctx.lineTo(shaftEnd, -shaftW / 2);
    ctx.lineTo(shaftEnd, -headHalfW);
    ctx.lineTo(len, 0);
    ctx.lineTo(shaftEnd, headHalfW);
    ctx.lineTo(shaftEnd, shaftW / 2);
    ctx.lineTo(0, shaftW / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ==========================================================================
  // ANIMATION 1: Slide 4 Left — Molecular Surface Tension Diagram
  // Faithful to original p4_xref76 (537 x 362 space) with live molecular motion
  // ==========================================================================
  function createSurfaceTensionAnim(canvas) {
    const W = 537;
    const H = 362;
    const ctx = setupHiDPICanvas(canvas, W, H);

    // Deterministic seeded PRNG for natural liquid packing
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const bulkCenter = { x: 201, y: 229 };
    const surfCenter = { x: 347, y: 74 };

    // Build realistic water molecule rows below liquid surface (y ~ 68..338)
    const molecules = [];
    const rows = [71, 102, 134, 166, 198, 230, 263, 297, 332];
    const rMol = 12.2;

    rows.forEach((ry, rowIdx) => {
      const cols = rowIdx % 2 === 0 ? 17 : 16;
      const marginX = rowIdx % 2 === 0 ? 27 : 41;
      const spanX = W - 2 * marginX;
      for (let c = 0; c < cols; c++) {
        const bx = marginX + (c / (cols - 1)) * spanX + (rand() - 0.5) * 8.5;
        const by = ry + (rowIdx === 0 ? (rand() - 0.5) * 4.5 : (rand() - 0.5) * 9.0);

        // Keep arrow clearance zones around bulkCenter & surfCenter clean just like original!
        const dBulk = Math.hypot(bx - bulkCenter.x, by - bulkCenter.y);
        const dSurf = Math.hypot(bx - surfCenter.x, by - surfCenter.y);
        if (dBulk < 49) continue;
        if (dSurf < 54 && by > surfCenter.y - 16) continue;

        molecules.push({
          bx,
          by,
          isSurface: rowIdx === 0,
          phase1: rand() * Math.PI * 2,
          phase2: rand() * Math.PI * 2,
          freq1: 1.5 + rand() * 1.1,
          freq2: 1.3 + rand() * 1.0,
          amp: rowIdx === 0 ? 1.5 : 1.9,
        });
      }
    });

    let rippleOriginT = -10;

    function drawBlockArrow(x, y, angle, length, shaftW, headW, headL) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      const sEnd = length - headL;
      ctx.moveTo(0, -shaftW / 2);
      ctx.lineTo(sEnd, -shaftW / 2);
      ctx.lineTo(sEnd, -headW / 2);
      ctx.lineTo(length, 0);
      ctx.lineTo(sEnd, headW / 2);
      ctx.lineTo(sEnd, shaftW / 2);
      ctx.lineTo(0, shaftW / 2);
      ctx.closePath();
      ctx.fillStyle = '#ef6553';
      ctx.fill();
      ctx.lineWidth = 1.45;
      ctx.strokeStyle = '#33120e';
      ctx.stroke();
      ctx.restore();
    }

    function drawMolecule(x, y, radius, highlight) {
      const grad = ctx.createRadialGradient(
        x - radius * 0.3,
        y - radius * 0.3,
        radius * 0.12,
        x,
        y,
        radius
      );
      if (highlight) {
        grad.addColorStop(0, '#c2e4ff');
        grad.addColorStop(0.55, '#7fc2ff');
        grad.addColorStop(1, '#55a2f0');
      } else {
        grad.addColorStop(0, '#a8d8ff');
        grad.addColorStop(0.65, '#78bcf8');
        grad.addColorStop(1, '#5ca7ec');
      }
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = highlight ? 1.7 : 1.35;
      ctx.strokeStyle = highlight ? '#1f5596' : '#3a79bf';
      ctx.stroke();
    }

    function render(tSec) {
      const t = prefersReducedMotion ? 0.6 : tSec;
      ctx.clearRect(0, 0, W, H);

      // Medium gray background matching original exactly
      ctx.fillStyle = '#8e8e8e';
      ctx.fillRect(0, 0, W, H);

      // Subtle capillary wave offset for surface row
      const rippleAge = t - rippleOriginT;
      const surfaceWave = (x) => {
        let dy = Math.sin(x * 0.028 - t * 2.4) * 1.9;
        if (rippleAge > 0 && rippleAge < 2.8) {
          const dist = Math.abs(x - surfCenter.x);
          const waveFront = rippleAge * 210;
          const env = Math.exp(-Math.pow((dist - waveFront) / 48, 2)) * Math.exp(-rippleAge * 1.1);
          dy += Math.sin((dist - waveFront) * 0.15) * 6.5 * env;
        }
        return dy;
      };

      // Draw subtle elastic surface-tension arcs connecting adjacent top-row molecules
      const surfMols = molecules
        .filter((m) => m.isSurface)
        .map((m) => ({
          x: m.bx + Math.sin(t * m.freq1 + m.phase1) * m.amp,
          y: m.by + Math.cos(t * m.freq2 + m.phase2) * (m.amp * 0.6) + surfaceWave(m.bx),
        }))
        .sort((a, b) => a.x - b.x);

      ctx.save();
      ctx.strokeStyle = 'rgba(218, 240, 255, 0.34)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (let i = 0; i < surfMols.length; i++) {
        const pt = surfMols[i];
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      ctx.restore();

      // Draw background liquid molecules
      for (let i = 0; i < molecules.length; i++) {
        const m = molecules[i];
        const mx = m.bx + Math.sin(t * m.freq1 + m.phase1) * m.amp;
        const my =
          m.by +
          Math.cos(t * m.freq2 + m.phase2) * m.amp +
          (m.isSurface ? surfaceWave(m.bx) : 0);
        drawMolecule(mx, my, rMol, false);
      }

      // ---- Focal Bulk Molecule (balanced 8-way cohesive forces) ----
      const bulkPulse = 0.5 + 0.5 * Math.sin(t * 2.4);
      const bx = bulkCenter.x + Math.sin(t * 1.6) * 0.8;
      const by = bulkCenter.y + Math.cos(t * 1.8) * 0.8;

      // Soft symmetric balance halo
      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, 44 + bulkPulse * 6, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 220, 212, ${0.12 + bulkPulse * 0.16})`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      const bulkArrowLen = 33 + bulkPulse * 6.5;
      for (let k = 0; k < 8; k++) {
        const ang = (k * Math.PI) / 4;
        const startX = bx + Math.cos(ang) * (rMol + 2.5);
        const startY = by + Math.sin(ang) * (rMol + 2.5);
        drawBlockArrow(startX, startY, ang, bulkArrowLen, 6.2, 16.5, 13.5);
      }
      drawMolecule(bx, by, rMol + 0.8, true);

      // ---- Focal Surface Molecule (unbalanced 5-way inward/sideways cohesive forces) ----
      const surfPulse = 0.5 + 0.5 * Math.sin(t * 2.4 - 0.75);
      const sx = surfCenter.x;
      const sy = surfCenter.y + surfPulse * 3.8 + surfaceWave(surfCenter.x) * 0.5;

      // Subtle dashed arc above surface molecule hinting at missing neighbors in air
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, 28, Math.PI * 1.15, Math.PI * 1.85);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = `rgba(255, 236, 196, ${0.22 + surfPulse * 0.22})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      const surfAngles = [0, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75, Math.PI];
      const surfArrowLen = 34 + surfPulse * 8.5;
      for (const ang of surfAngles) {
        const startX = sx + Math.cos(ang) * (rMol + 2.5);
        const startY = sy + Math.sin(ang) * (rMol + 2.5);
        drawBlockArrow(startX, startY, ang, surfArrowLen, 6.4, 17, 13.5);
      }
      drawMolecule(sx, sy, rMol + 0.8, true);

      // ---- Yellow "liquid surface" callout box (exact original design) ----
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(76, 13);
      ctx.lineTo(234, 13);
      ctx.lineTo(234, 38);
      ctx.lineTo(186, 38);
      ctx.lineTo(155, 55);
      ctx.lineTo(123, 38);
      ctx.lineTo(76, 38);
      ctx.closePath();
      ctx.fillStyle = '#f6be5e';
      ctx.fill();
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = '#181818';
      ctx.stroke();

      ctx.fillStyle = '#111111';
      ctx.font = '500 22px Arial, Helvetica, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('liquid surface', 155, 26.5);
      ctx.restore();

      // Crisp outer black border
      ctx.strokeStyle = '#191919';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(1.1, 1.1, W - 2.2, H - 2.2);
    }

    return {
      render,
      trigger(tSec) {
        rippleOriginT = tSec;
      },
    };
  }

  // ==========================================================================
  // ANIMATION 2: Slide 4 Right — Top-View 3D Boat & Marangoni Soap Wake
  // Faithful to original p4_xref75 (438 x 318.75 space)
  // ==========================================================================
  function createBoatTopViewAnim(canvas) {
    const W = 438;
    const H = 318.75;
    const ctx = setupHiDPICanvas(canvas, W, H);

    // Card bounds
    const card = { x: 18, y: 4, w: 404, h: 252, r: 14 };

    // Surfactant particles streaming out from circular cavity through rear channel
    const particles = [];
    for (let i = 0; i < 42; i++) {
      particles.push({
        phase: i / 42,
        spread: (Math.sin(i * 12.9898) * 43758.5453) % 1,
        size: 1.6 + (i % 4) * 0.65,
        speed: 0.78 + (i % 5) * 0.11,
      });
    }

    // Water surface streamlines drifting past clean water
    const streamlines = [
      { y: 34, offset: 0.1, len: 52 },
      { y: 58, offset: 0.55, len: 64 },
      { y: 92, offset: 0.8, len: 48 },
      { y: 174, offset: 0.35, len: 56 },
      { y: 204, offset: 0.7, len: 62 },
      { y: 234, offset: 0.2, len: 48 },
    ];

    let manualDropT = -10;

    function roundedRectPath(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    function render(tSec) {
      const t = prefersReducedMotion ? 1.1 : tSec;
      ctx.clearRect(0, 0, W, H);

      // Periodic surfactant drop cycle (every 2.8 s)
      const cycle = ((t - Math.max(0, manualDropT)) % 2.8 + 2.8) % 2.8;
      const surge = Math.sin((cycle / 2.8) * Math.PI * 2 - 0.6) * 0.5 + 0.5;
      const boatDx = (surge - 0.45) * 7.5;

      // ---- Ice-blue rounded card ----
      ctx.save();
      roundedRectPath(card.x, card.y, card.w, card.h, card.r);
      ctx.fillStyle = '#edf7fc';
      ctx.fill();
      ctx.clip();

      // Subtle clean water streamlines drifting leftward (boat moves rightward into clean water)
      ctx.strokeStyle = 'rgba(46, 128, 168, 0.18)';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      streamlines.forEach((s) => {
        const prog = ((t * 0.24 + s.offset) % 1 + 1) % 1;
        const sx = card.x + card.w + s.len - prog * (card.w + s.len * 2);
        ctx.beginPath();
        ctx.moveTo(sx, s.y);
        ctx.lineTo(sx - s.len, s.y);
        ctx.stroke();
      });

      // Boat geometric anchors
      const cy = 129;
      const sternX = 148 + boatDx;
      const bodyEndX = 276 + boatDx;
      const bowX = 338 + boatDx;
      const halfH = 61;
      const cavCx = sternX + 60;
      const cavR = 22.5;
      const chanHalf = 10.2;

      // Subtle cyan V-shaped bow ripples propagating off triangular bow
      for (let wIdx = 0; wIdx < 2; wIdx++) {
        const wProg = ((t * 0.55 + wIdx * 0.5) % 1 + 1) % 1;
        const rx = bowX - wProg * 58;
        const spreadY = 12 + wProg * 58;
        const alpha = (1 - wProg) * 0.26;
        ctx.strokeStyle = `rgba(34, 126, 168, ${alpha})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bowX + 3 - wProg * 8, cy);
        ctx.quadraticCurveTo(rx + 18, cy - spreadY * 0.55, rx - 18, cy - spreadY);
        ctx.moveTo(bowX + 3 - wProg * 8, cy);
        ctx.quadraticCurveTo(rx + 18, cy + spreadY * 0.55, rx - 18, cy + spreadY);
        ctx.stroke();
      }

      // ---- Animated Expanding Soap Plume ("Região com sabão") ----
      const plumeLeft = 28;
      const plumeW = sternX - plumeLeft;
      const plumeGrad = ctx.createLinearGradient(cavCx, cy, plumeLeft, cy);
      plumeGrad.addColorStop(0, 'rgba(246, 198, 170, 0.92)');
      plumeGrad.addColorStop(0.55, 'rgba(247, 206, 182, 0.78)');
      plumeGrad.addColorStop(1, 'rgba(248, 214, 194, 0.22)');

      ctx.beginPath();
      ctx.moveTo(cavCx, cy - chanHalf);
      ctx.lineTo(sternX, cy - chanHalf);
      // Animated organic wavy upper edge of wake
      const steps = 16;
      for (let i = 1; i <= steps; i++) {
        const u = i / steps;
        const px = sternX - u * plumeW;
        const baseHalf = chanHalf + u * 23.5;
        const wave = Math.sin(u * 5.2 - t * 4.2) * (1.8 + u * 2.4);
        ctx.lineTo(px, cy - baseHalf + wave);
      }
      // Animated organic wavy lower edge of wake
      for (let i = steps; i >= 0; i--) {
        const u = i / steps;
        const px = sternX - u * plumeW;
        const baseHalf = chanHalf + u * 23.5;
        const wave = Math.sin(u * 5.2 - t * 4.2 + 1.4) * (1.8 + u * 2.4);
        ctx.lineTo(px, cy + baseHalf + wave);
      }
      ctx.lineTo(cavCx, cy + chanHalf);
      ctx.closePath();
      ctx.fillStyle = plumeGrad;
      ctx.fill();

      // Fill circular cavity with warm soap solution
      ctx.beginPath();
      ctx.arc(cavCx, cy, cavR, 0, Math.PI * 2);
      ctx.fillStyle = '#fae0cf';
      ctx.fill();

      // Expanding detergent drop ripple inside circular cavity
      const dropProg = Math.min(1, cycle / 1.35);
      if (dropProg < 1) {
        ctx.beginPath();
        ctx.arc(cavCx, cy, 4 + dropProg * (cavR - 4), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(214, 92, 54, ${(1 - dropProg) * 0.78})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cavCx, cy, 3.5 * (1 - dropProg * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(218, 96, 56, ${(1 - dropProg) * 0.85})`;
        ctx.fill();
      }

      // Drifting surfactant particles streaming out through rear channel into plume
      particles.forEach((p) => {
        const u = ((t * 0.42 * p.speed + p.phase) % 1 + 1) % 1;
        let px, py, alpha;
        if (u < 0.28) {
          // Inside cavity -> rear channel
          const k = u / 0.28;
          px = cavCx - k * (cavCx - sternX);
          py = cy + p.spread * (chanHalf - 3.2) * (0.5 + 0.5 * k);
          alpha = 0.72;
        } else {
          // Fanning out in soap wake
          const k = (u - 0.28) / 0.72;
          px = sternX - k * (plumeW + 4);
          const half = chanHalf + k * 21;
          py = cy + p.spread * half + Math.sin(k * 7 - t * 4.5 + p.phase * 10) * 1.8;
          alpha = (1 - k) * 0.75;
        }
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(208, 92, 56, ${alpha})`;
        ctx.fill();
      });

      // ---- Crisp Top-View 3D Boat Hull ("Casco 3D") ----
      const theta = Math.asin(chanHalf / cavR);
      const joinX = cavCx - Math.cos(theta) * cavR;

      ctx.save();
      ctx.beginPath();
      // Start at top-left outer corner of stern
      ctx.moveTo(sternX, cy - halfH);
      ctx.lineTo(bodyEndX, cy - halfH);
      ctx.lineTo(bowX, cy);
      ctx.lineTo(bodyEndX, cy + halfH);
      ctx.lineTo(sternX, cy + halfH);
      // Lower rear channel wall -> cavity arc -> upper rear channel wall
      ctx.lineTo(sternX, cy + chanHalf);
      ctx.lineTo(joinX, cy + chanHalf);
      ctx.arc(cavCx, cy, cavR, Math.PI - theta, -(Math.PI - theta), true);
      ctx.lineTo(sternX, cy - chanHalf);
      ctx.closePath();

      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#1e2c3a';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Label inside hull: "Casco 3D"
      ctx.fillStyle = '#243444';
      ctx.font = '600 13.5px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Casco 3D', sternX + 106, cy + 44);
      ctx.restore();

      // ---- Channel width double-arrow & w_c label ----
      const wcX = sternX - 14;
      ctx.save();
      ctx.strokeStyle = '#1f2d3a';
      ctx.fillStyle = '#1f2d3a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(wcX, cy - chanHalf + 1);
      ctx.lineTo(wcX, cy + chanHalf - 1);
      ctx.stroke();
      // Top arrowhead
      ctx.beginPath();
      ctx.moveTo(wcX, cy - chanHalf - 1);
      ctx.lineTo(wcX - 3.6, cy - chanHalf + 5.5);
      ctx.lineTo(wcX + 3.6, cy - chanHalf + 5.5);
      ctx.closePath();
      ctx.fill();
      // Bottom arrowhead
      ctx.beginPath();
      ctx.moveTo(wcX, cy + chanHalf + 1);
      ctx.lineTo(wcX - 3.6, cy + chanHalf - 5.5);
      ctx.lineTo(wcX + 3.6, cy + chanHalf - 5.5);
      ctx.closePath();
      ctx.fill();

      ctx.font = 'italic 600 14.5px "Times New Roman", Georgia, serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('w', wcX - 15, cy);
      ctx.font = '600 10.5px "Times New Roman", Georgia, serif';
      ctx.fillText('c', wcX - 9.5, cy + 4);
      ctx.restore();

      // ---- Top-right label: "Água limpa (γ₀)" ----
      ctx.save();
      ctx.fillStyle = '#276580';
      ctx.font = '600 15.5px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('Água limpa (', card.x + card.w - 42, 28);
      ctx.font = 'italic 600 16.5px "Times New Roman", Georgia, serif';
      ctx.fillText('γ', card.x + card.w - 31, 28);
      ctx.font = '600 11px "Times New Roman", Georgia, serif';
      ctx.fillText('0', card.x + card.w - 23, 32);
      ctx.font = '600 15.5px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(')', card.x + card.w - 15, 28);
      ctx.restore();

      // ---- Propulsion vector F_M (right of bow, pulsing forward) ----
      const fLen = 58 + surge * 9;
      const fx1 = bowX + 3;
      const fx2 = Math.min(card.x + card.w - 12, fx1 + fLen);
      drawArrow(ctx, fx1, cy, fx2, cy, 13, 6.2, 3.2, '#1d648b');
      drawVectorLabel(ctx, 'F', 'M', (fx1 + fx2) / 2 - 2, cy - 16, 17, '#1d648b');

      // ---- Bottom-left label: "Região com sabão / γ_s(C) < γ_0" + upward pointer ----
      const ptrX1 = 83;
      const ptrY1 = 199;
      const ptrX2 = 90;
      const ptrY2 = 158;
      drawArrow(ctx, ptrX1, ptrY1, ptrX2, ptrY2, 9, 4.0, 1.5, '#c45238');

      ctx.save();
      ctx.fillStyle = '#b94c34';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 14.5px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText('Região com sabão', 88, 214);

      // γ_s(C) < γ_0
      const gy = 234;
      let gx = 43;
      ctx.textAlign = 'left';
      ctx.font = 'italic 600 16px "Times New Roman", Georgia, serif';
      ctx.fillText('γ', gx, gy);
      gx += 8.5;
      ctx.font = '600 10.5px "Times New Roman", Georgia, serif';
      ctx.fillText('s', gx, gy + 4);
      gx += 6.5;
      ctx.font = '400 15px "Times New Roman", Georgia, serif';
      ctx.fillText('(', gx, gy);
      gx += 5.5;
      ctx.font = 'italic 400 15px "Times New Roman", Georgia, serif';
      ctx.fillText('C', gx, gy);
      gx += 10.5;
      ctx.font = '400 15px "Times New Roman", Georgia, serif';
      ctx.fillText(') < ', gx, gy);
      gx += 24;
      ctx.font = 'italic 600 16px "Times New Roman", Georgia, serif';
      ctx.fillText('γ', gx, gy);
      gx += 8.5;
      ctx.font = '600 10.5px "Times New Roman", Georgia, serif';
      ctx.fillText('0', gx, gy + 4);
      ctx.restore();

      ctx.restore(); // end card clip

      // ---- Exact centered caption below card (on Canva paper texture) ----
      ctx.save();
      ctx.fillStyle = '#6f7c85';
      ctx.textBaseline = 'alphabetic';
      ctx.font = '400 14.2px Georgia, "Times New Roman", serif';
      const cap1Left = 'Vista superior esquemática: tração resultante ';
      const cap1Right = ' na';
      const wL = ctx.measureText(cap1Left).width;
      const wFm = 22;
      const wR = ctx.measureText(cap1Right).width;
      const startX = (W - (wL + wFm + wR)) / 2;
      const capY1 = 283;
      ctx.fillText(cap1Left, startX, capY1);
      drawVectorLabel(ctx, 'F', 'M', startX + wL + wFm / 2, capY1, 14.2, '#6f7c85');
      ctx.fillText(cap1Right, startX + wL + wFm, capY1);

      // Line 2: "direção +x."
      const cap2Left = 'direção +';
      const w2L = ctx.measureText(cap2Left).width;
      ctx.font = 'italic 400 14.2px Georgia, "Times New Roman", serif';
      const w2X = ctx.measureText('x').width;
      ctx.font = '400 14.2px Georgia, "Times New Roman", serif';
      const w2Dot = ctx.measureText('.').width;
      const sx2 = (W - (w2L + w2X + w2Dot)) / 2;
      const capY2 = 304;
      ctx.fillText(cap2Left, sx2, capY2);
      ctx.font = 'italic 400 14.2px Georgia, "Times New Roman", serif';
      ctx.fillText('x', sx2 + w2L, capY2);
      ctx.font = '400 14.2px Georgia, "Times New Roman", serif';
      ctx.fillText('.', sx2 + w2L + w2X, capY2);
      ctx.restore();
    }

    return {
      render,
      trigger(tSec) {
        manualDropT = tSec;
      },
    };
  }

  // ==========================================================================
  // ANIMATION 3: Slide 5 — Side-View Transient Shear Model (MODELO FÍSICO)
  // MINIMALIST BOAT HULL (WITHOUT "Barco (m)" text, per user request!)
  // ==========================================================================
  function createSideModelAnim(canvas) {
    const W = 659.25;
    const H = 472.5;
    const ctx = setupHiDPICanvas(canvas, W, H);

    // Tank coordinates matching original p5_xref88 proportions
    const tank = { x: 80, y: 112, w: 508, h: 226 };
    const floorH = 22;

    // Fluid tracer dots organized in 5 vertical columns across water depth
    const tracerCols = [165, 228, 304, 412, 505];
    const tracerRows = 9;
    const tracers = [];
    for (let c = 0; c < tracerCols.length; c++) {
      for (let r = 0; r < tracerRows; r++) {
        const depthFrac = (r + 0.45) / tracerRows; // 0 = water surface, 1 = bottom
        tracers.push({
          baseX: tracerCols[c],
          x: tracerCols[c],
          depthFrac,
          y: tank.y + 18 + depthFrac * (tank.h - 28),
        });
      }
    }

    let cycleOriginT = -2.6;
    let lastT = null;

    function resetTracers() {
      tracers.forEach((tr) => {
        tr.x = tr.baseX;
      });
    }

    function render(tSec) {
      const t = prefersReducedMotion ? 2.6 : tSec;
      const dt = lastT === null ? 0.016 : Math.min(0.05, Math.max(0, t - lastT));
      lastT = t;

      // 7.2s smooth breathing transient shear diffusion cycle:
      // Smoothly develops from early transient profile -> full iconic 4-arrow
      // profile (t ~ 4 s << t_car), always pinned to v(z = 0) = 0 at tray bottom!
      const period = 7.2;
      const elapsed = ((t - cycleOriginT) % period + period) % period;
      let physT;
      if (elapsed < 4.4) {
        const u = elapsed / 4.4;
        physT = 1.1 + 2.9 * (1 - Math.pow(1 - u, 1.4));
      } else if (elapsed < 6.2) {
        physT = 4.0;
      } else {
        const u = (elapsed - 6.2) / 1.0;
        const ease = 0.5 - 0.5 * Math.cos(u * Math.PI);
        physT = 4.0 * (1 - ease) + 1.1 * ease;
      }

      // Transient Stokes shear diffusion profile (pinned to 0 at immovable floor z = 0)
      const diffLenMm = 3.25 * Math.sqrt(physT);
      const velocityAtDepthFrac = (depthFrac) => {
        const zFromTopMm = depthFrac * 9.0;
        const base = erfc(zFromTopMm / diffLenMm);
        const floorVal = erfc(9.0 / diffLenMm);
        return Math.max(0, (base - floorVal) / (1 - floorVal));
      };

      // Continuously advect fluid tracer dots at exact local shear velocity v(z, t)
      if (!prefersReducedMotion) {
        tracers.forEach((tr) => {
          const vNorm = velocityAtDepthFrac(tr.depthFrac);
          tr.x += vNorm * 78 * dt;
          if (tr.x > tank.x + tank.w - 14) {
            tr.x = tank.x + 16;
          }
        });
      }

      ctx.clearRect(0, 0, W, H);

      // Gentle boat glide & micro-bob
      const boatDx = prefersReducedMotion ? 0 : Math.sin(t * 1.45) * 7.5;
      const boatDy = prefersReducedMotion ? 0 : Math.sin(t * 2.6) * 1.3;

      // ---- Light ice-blue water volume ----
      ctx.save();
      ctx.fillStyle = '#ebf6fc';
      ctx.fillRect(tank.x, tank.y, tank.w, tank.h);

      // Delicate animated water surface capillary wave behind & ahead of boat
      ctx.beginPath();
      ctx.moveTo(tank.x, tank.y);
      for (let x = tank.x; x <= tank.x + tank.w; x += 6) {
        const wy = tank.y + Math.sin(x * 0.055 - t * 3.8) * 1.6;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(tank.x + tank.w, tank.y + 12);
      ctx.lineTo(tank.x, tank.y + 12);
      ctx.closePath();
      ctx.fillStyle = '#e2f2fb';
      ctx.fill();

      // Subtle thin coral surfactant ribbon along top surface behind boat stern
      const sternX = 236 + boatDx;
      const surfGrad = ctx.createLinearGradient(sternX, tank.y, tank.x + 38, tank.y);
      surfGrad.addColorStop(0, 'rgba(224, 114, 76, 0.65)');
      surfGrad.addColorStop(0.65, 'rgba(232, 136, 98, 0.28)');
      surfGrad.addColorStop(1, 'rgba(232, 136, 98, 0.0)');
      ctx.fillStyle = surfGrad;
      ctx.fillRect(tank.x + 36, tank.y, Math.max(0, sternX - (tank.x + 36)), 5);

      // ---- Fluid shear tracer dots ----
      tracers.forEach((tr) => {
        const vNorm = velocityAtDepthFrac(tr.depthFrac);
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 2.9, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(34, 116, 152, ${0.26 + vNorm * 0.42})`;
        ctx.fill();
      });

      // ---- Transient Shear Velocity Profile Curve ----
      const refX = 306 + boatDx * 0.35;
      const topY = tank.y + 18 + boatDy;
      const botY = tank.y + tank.h;
      const maxProfileW = 104 + (physT / 4.0) * 18;

      // Vertical dashed reference line from hull bottom to tray floor
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = '#8b9eab';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(refX, topY);
      ctx.lineTo(refX, botY);
      ctx.stroke();
      ctx.restore();

      // Soft shaded area inside velocity profile
      ctx.beginPath();
      ctx.moveTo(refX, topY);
      const nPts = 50;
      for (let i = 0; i <= nPts; i++) {
        const frac = i / nPts;
        const py = topY + frac * (botY - topY);
        const px = refX + maxProfileW * velocityAtDepthFrac(frac);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(refX, botY);
      ctx.closePath();
      const profFill = ctx.createLinearGradient(refX, topY, refX, botY);
      profFill.addColorStop(0, 'rgba(34, 116, 156, 0.14)');
      profFill.addColorStop(1, 'rgba(34, 116, 156, 0.01)');
      ctx.fillStyle = profFill;
      ctx.fill();

      // Crisp curved blue boundary-layer profile line
      ctx.beginPath();
      for (let i = 0; i <= nPts; i++) {
        const frac = i / nPts;
        const py = topY + frac * (botY - topY);
        const px = refX + maxProfileW * velocityAtDepthFrac(frac);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = '#256c8f';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // 4 horizontal velocity arrows inside the shear profile (matching Canva diagram!)
      const arrowFracs = [0.06, 0.21, 0.37, 0.55];
      arrowFracs.forEach((f) => {
        const ay = topY + f * (botY - topY);
        const aw = maxProfileW * velocityAtDepthFrac(f) - 4;
        if (aw > 6) {
          drawArrow(ctx, refX + 1, ay, refX + aw, ay, Math.min(12, aw * 0.52), 4.6, 2.0, '#256c8f');
        }
      });

      // ---- Left Depth Dimension Indicator ("h ≈ 9 mm") ----
      const dimX = tank.x + 36;
      ctx.save();
      ctx.strokeStyle = '#24303a';
      ctx.fillStyle = '#24303a';
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(dimX, tank.y + 4);
      ctx.lineTo(dimX, botY - 4);
      ctx.stroke();

      // Top & bottom triangles
      ctx.beginPath();
      ctx.moveTo(dimX, tank.y + 1);
      ctx.lineTo(dimX - 4.5, tank.y + 11);
      ctx.lineTo(dimX + 4.5, tank.y + 11);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(dimX, botY - 1);
      ctx.lineTo(dimX - 4.5, botY - 11);
      ctx.lineTo(dimX + 4.5, botY - 11);
      ctx.closePath();
      ctx.fill();

      // Pill label "h ≈ 9 mm" spanning the dimension arrow just like original
      const pillX = tank.x - 28;
      const pillY = tank.y + tank.h * 0.46 - 19;
      ctx.fillStyle = '#ebf6fc';
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, 128, 38, 6);
      ctx.fill();

      ctx.fillStyle = '#25313c';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      const labelY = pillY + 19.5;
      ctx.font = 'italic 600 20px Georgia, serif';
      ctx.fillText('h', pillX + 10, labelY);
      ctx.font = '500 20px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(' ≈ 9 mm', pillX + 23, labelY);
      ctx.restore();

      // ---- Text inside water: "Camada de cisalhamento transiente (t ≤ 4 s ≪ t_car)" ----
      ctx.save();
      ctx.fillStyle = '#236685';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = '500 20.5px system-ui, -apple-system, "Segoe UI", sans-serif';
      const tx = 406;
      ctx.fillText('Camada de', tx, 186);
      ctx.fillText('cisalhamento', tx, 213);
      ctx.fillText('transiente', tx, 240);

      // (t ≤ 4 s ≪ t_car)
      let mx = tx;
      const my = 270;
      ctx.font = '500 20px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText('(', mx, my);
      mx += 7.5;
      ctx.font = 'italic 600 20.5px Georgia, serif';
      ctx.fillText('t', mx, my);
      mx += 10;
      ctx.font = '500 20px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(' ≤ 4 s ≪ ', mx, my);
      mx += ctx.measureText(' ≤ 4 s ≪ ').width;
      ctx.font = 'italic 600 20.5px Georgia, serif';
      ctx.fillText('t', mx, my);
      mx += 8.5;
      ctx.font = '500 13.5px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText('car', mx, my + 5);
      mx += ctx.measureText('car').width + 1;
      ctx.font = '500 20px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(')', mx, my);
      ctx.restore();

      // ---- Immovable tray bottom wall ----
      ctx.fillStyle = '#57606a';
      ctx.fillRect(tank.x, botY, tank.w, floorH);
      ctx.restore();

      // ---- Minimalist Boat Side Profile (CLEAN — NO "Barco (m)" TEXT!) ----
      const bX1 = 236 + boatDx;
      const bX2 = 408 + boatDx;
      const bBowX = 452 + boatDx;
      const bTop = 84 + boatDy;
      const bBot = 131 + boatDy;

      ctx.save();
      // Subtle reflection shadow right under hull in water
      ctx.fillStyle = 'rgba(22, 62, 86, 0.12)';
      ctx.fillRect(bX1 + 2, bBot + 1, bX2 - bX1 - 2, 4);

      // Sleek minimalist pearl-white hull with subtle metallic depth gradient
      const hullGrad = ctx.createLinearGradient(0, bTop, 0, bBot);
      hullGrad.addColorStop(0, '#f9fbfc');
      hullGrad.addColorStop(0.55, '#edf1f4');
      hullGrad.addColorStop(1, '#dce3e8');

      // Main rectangular hull body
      ctx.beginPath();
      ctx.moveTo(bX1, bTop);
      ctx.lineTo(bBowX, bTop);
      ctx.lineTo(bX2, bBot);
      ctx.lineTo(bX1, bBot);
      ctx.closePath();
      ctx.fillStyle = hullGrad;
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = '#1e2c3a';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Crisp vertical bow facet line separating hull body & angled prow (exact original boat geometry)
      ctx.beginPath();
      ctx.moveTo(bX2, bTop);
      ctx.lineTo(bX2, bBot);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#1e2c3a';
      ctx.stroke();
      ctx.restore();

      // ---- Force Vectors flanking the boat: F_arr (left) & F_M (right) ----
      const forcePulse = prefersReducedMotion ? 0 : Math.sin(t * 2.2) * 5.5;

      // Left arrow: F_arr (coral-red, pointing left)
      const dragX1 = bX1 - 8;
      const dragX2 = bX1 - 86 - Math.max(0, forcePulse * 0.7);
      const forceY = bTop + 17;
      drawArrow(ctx, dragX1, forceY, dragX2, forceY, 17, 8.2, 4.4, '#d94e34');
      drawVectorLabel(ctx, 'F', 'arr', (dragX1 + dragX2) / 2 - 4, forceY - 19, 21, '#d94e34');

      // Right arrow: F_M (steel-blue, pointing right)
      const propX1 = bBowX + 4;
      const propX2 = bBowX + 86 + forcePulse;
      drawArrow(ctx, propX1, forceY, propX2, forceY, 17, 8.2, 4.4, '#1d648b');
      drawVectorLabel(ctx, 'F', 'M', (propX1 + propX2) / 2 + 2, forceY - 19, 21, '#1d648b');

      // ---- Bottom Floor Label: "Fundo imóvel da bandeja: v(z = 0) = 0" ----
      ctx.save();
      ctx.fillStyle = '#36414b';
      ctx.textBaseline = 'alphabetic';
      const fY = botY + floorH + 29;
      ctx.font = '600 20px system-ui, -apple-system, "Segoe UI", sans-serif';
      const p1 = 'Fundo imóvel da bandeja: ';
      const w1 = ctx.measureText(p1).width;
      ctx.font = 'italic 600 21px "Times New Roman", Georgia, serif';
      const wv = ctx.measureText('v').width;
      ctx.font = '500 20.5px "Times New Roman", Georgia, serif';
      const wpOpen = ctx.measureText('(').width;
      ctx.font = 'italic 600 21px "Times New Roman", Georgia, serif';
      const wz = ctx.measureText('z').width;
      ctx.font = '500 20.5px "Times New Roman", Georgia, serif';
      const wpRest = ctx.measureText(' = 0) = 0').width;
      let fx = tank.x + (tank.w - (w1 + wv + wpOpen + wz + wpRest)) / 2;

      ctx.font = '600 20px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(p1, fx, fY);
      fx += w1;
      ctx.font = 'italic 600 21px "Times New Roman", Georgia, serif';
      ctx.fillText('v', fx, fY);
      fx += wv;
      ctx.font = '500 20.5px "Times New Roman", Georgia, serif';
      ctx.fillText('(', fx, fY);
      fx += wpOpen;
      ctx.font = 'italic 600 21px "Times New Roman", Georgia, serif';
      ctx.fillText('z', fx, fY);
      fx += wz;
      ctx.font = '500 20.5px "Times New Roman", Georgia, serif';
      ctx.fillText(' = 0) = 0', fx, fY);
      ctx.restore();

      // ---- Bottom Caption: "Corte lateral do escoamento transiente sob o casco." ----
      ctx.save();
      ctx.fillStyle = '#6f7c85';
      ctx.font = '400 20.5px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('Corte lateral do escoamento transiente sob o casco.', W / 2, H - 14);
      ctx.restore();
    }

    return {
      render,
      trigger(tSec) {
        cycleOriginT = tSec;
        resetTracers();
      },
    };
  }

  // ==========================================================================
  // Animation Manager (runs rAF ONLY when Slide 4 or Slide 5 is active!)
  // ==========================================================================
  const animInstances = {
    s4Left: null,
    s4Right: null,
    s5Model: null,
  };

  function initAnimations() {
    const c4L = document.getElementById('canvas-s4-surface');
    const c4R = document.getElementById('canvas-s4-boat');
    const c5M = document.getElementById('canvas-s5-model');

    if (c4L) {
      animInstances.s4Left = createSurfaceTensionAnim(c4L);
      c4L.parentElement.addEventListener('click', (e) => {
        e.stopPropagation();
        animInstances.s4Left.trigger(performance.now() / 1000);
      });
    }
    if (c4R) {
      animInstances.s4Right = createBoatTopViewAnim(c4R);
      c4R.parentElement.addEventListener('click', (e) => {
        e.stopPropagation();
        animInstances.s4Right.trigger(performance.now() / 1000);
      });
    }
    if (c5M) {
      animInstances.s5Model = createSideModelAnim(c5M);
      c5M.parentElement.addEventListener('click', (e) => {
        e.stopPropagation();
        animInstances.s5Model.trigger(performance.now() / 1000);
      });
    }

    // Draw initial frame on all 3 so thumbnails / print look crisp immediately
    const now = performance.now() / 1000;
    if (animInstances.s4Left) animInstances.s4Left.render(now);
    if (animInstances.s4Right) animInstances.s4Right.render(now);
    if (animInstances.s5Model) animInstances.s5Model.render(now);
  }

  let rafId = null;

  function animLoop(ts) {
    const tSec = ts / 1000;
    if (currentIndex === 3) {
      // Slide 4 (0-indexed: 3)
      if (animInstances.s4Left) animInstances.s4Left.render(tSec);
      if (animInstances.s4Right) animInstances.s4Right.render(tSec);
    } else if (currentIndex === 4) {
      // Slide 5 (0-indexed: 4)
      if (animInstances.s5Model) animInstances.s5Model.render(tSec);
    } else {
      rafId = null;
      return;
    }
    rafId = requestAnimationFrame(animLoop);
  }

  function ensureAnimLoop() {
    if (currentIndex === 3 || currentIndex === 4) {
      if (!rafId) {
        rafId = requestAnimationFrame(animLoop);
      }
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // ==========================================================================
  // Responsive Scaling (1440 x 810 exact aspect fit)
  // ==========================================================================
  function updateScale() {
    const scale = Math.min(window.innerWidth / SLIDE_W, window.innerHeight / SLIDE_H);
    document.documentElement.style.setProperty('--slide-scale', String(scale));
  }

  window.addEventListener('resize', updateScale);
  updateScale();

  // ==========================================================================
  // Slide Navigation, URL Hash Sync, Overview Modal & Auto-Hiding HUD
  // ==========================================================================
  const hudBar = document.getElementById('hud-bar');
  const hudCounter = document.getElementById('hud-counter');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnOverview = document.getElementById('btn-overview');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const overviewDialog = document.getElementById('overview-dialog');
  const overviewGrid = document.getElementById('overview-grid');
  const overviewClose = document.getElementById('overview-close');
  const srStatus = document.getElementById('sr-status');

  const slideTitles = [
    'Capa — Efeito Marangoni',
    'Objetivos',
    'Condições e Variáveis',
    'Introdução (Animações)',
    'Modelo Físico (Animação)',
    'Prática',
    'Interpretação Tracker (1/2)',
    'Interpretação Tracker (2/2)',
    'Resultados e Análise — Barco a (2,2g)',
    'Resultados e Análise — Barco b (5,2g)',
    'Discussão — Comparação da diluição',
    'Discussão — Conceitos',
    'Conclusão',
    'Obrigado!',
  ];

  function buildOverview() {
    if (!overviewGrid) return;
    overviewGrid.innerHTML = '';
    slideTitles.forEach((title, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'overview-item' + (idx === currentIndex ? ' is-current' : '');
      const hasAnim = idx === 3 || idx === 4;
      btn.innerHTML =
        `<span class="overview-num">Slide ${idx + 1} / ${totalSlides}</span>` +
        `<span class="overview-label">${title}</span>` +
        (hasAnim ? `<span class="overview-tag">✦ Diagrama animado</span>` : '');
      btn.addEventListener('click', () => {
        goToSlide(idx);
        closeOverview();
      });
      overviewGrid.appendChild(btn);
    });
  }

  function openOverview() {
    if (!overviewDialog) return;
    buildOverview();
    if (typeof overviewDialog.showModal === 'function') {
      if (!overviewDialog.open) overviewDialog.showModal();
    } else {
      overviewDialog.setAttribute('open', '');
    }
  }

  function closeOverview() {
    if (!overviewDialog) return;
    if (typeof overviewDialog.close === 'function' && overviewDialog.open) {
      overviewDialog.close();
    } else {
      overviewDialog.removeAttribute('open');
    }
  }

  function goToSlide(idx, updateHash = true) {
    const target = Math.max(0, Math.min(totalSlides - 1, idx));
    slides.forEach((el, i) => {
      const active = i === target;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    currentIndex = target;

    if (hudCounter) hudCounter.textContent = `${currentIndex + 1} / ${totalSlides}`;
    if (srStatus) srStatus.textContent = `Slide ${currentIndex + 1} de ${totalSlides}: ${slideTitles[currentIndex]}`;
    if (updateHash) {
      try {
        history.replaceState(null, '', `#slide-${currentIndex + 1}`);
      } catch (_) {}
    }

    ensureAnimLoop();
  }

  function nextSlide() {
    if (currentIndex < totalSlides - 1) goToSlide(currentIndex + 1);
  }

  function prevSlide() {
    if (currentIndex > 0) goToSlide(currentIndex - 1);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  // Auto-hide HUD after 2.4s of cursor inactivity
  let hudTimer = null;
  function showHudTemporarily() {
    if (!hudBar) return;
    hudBar.classList.remove('is-hidden');
    clearTimeout(hudTimer);
    hudTimer = setTimeout(() => {
      hudBar.classList.add('is-hidden');
    }, 2400);
  }

  window.addEventListener('mousemove', showHudTemporarily, { passive: true });
  window.addEventListener('touchstart', showHudTemporarily, { passive: true });

  // Button listeners
  btnPrev?.addEventListener('click', prevSlide);
  btnNext?.addEventListener('click', nextSlide);
  btnOverview?.addEventListener('click', openOverview);
  btnFullscreen?.addEventListener('click', toggleFullscreen);
  overviewClose?.addEventListener('click', closeOverview);
  overviewDialog?.addEventListener('click', (e) => {
    if (e.target === overviewDialog) closeOverview();
  });

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (overviewDialog && overviewDialog.open) {
      if (e.key === 'Escape' || e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        closeOverview();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowRight':
      case 'PageDown':
      case ' ':
      case 'Enter':
        e.preventDefault();
        nextSlide();
        break;
      case 'ArrowLeft':
      case 'PageUp':
      case 'Backspace':
        e.preventDefault();
        prevSlide();
        break;
      case 'Home':
        e.preventDefault();
        goToSlide(0);
        break;
      case 'End':
        e.preventDefault();
        goToSlide(totalSlides - 1);
        break;
      case 'f':
      case 'F':
        e.preventDefault();
        toggleFullscreen();
        break;
      case 'g':
      case 'G':
      case 'o':
      case 'O':
        e.preventDefault();
        openOverview();
        break;
      case 'r':
      case 'R':
        // Replay animation on Slides 4 or 5
        if (currentIndex === 3) {
          const now = performance.now() / 1000;
          animInstances.s4Left?.trigger(now);
          animInstances.s4Right?.trigger(now);
        } else if (currentIndex === 4) {
          animInstances.s5Model?.trigger(performance.now() / 1000);
        }
        break;
    }
  });

  // Swipe support for touchscreens / tablets
  let touchStartX = null;
  window.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) touchStartX = e.touches[0].clientX;
  }, { passive: true });
  window.addEventListener('touchend', (e) => {
    if (touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(dx) > 55) {
      if (dx < 0) nextSlide();
      else prevSlide();
    }
  }, { passive: true });

  // Hash navigation support (great for jumping directly via #slide-5)
  function syncFromHash() {
    const m = window.location.hash.match(/^#slide-(\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n >= 1 && n <= totalSlides) {
        goToSlide(n - 1, false);
        return true;
      }
    }
    return false;
  }

  window.addEventListener('hashchange', syncFromHash);

  // Initialize everything without initial crossfade flash
  const deckStage = document.getElementById('deck-stage');
  initAnimations();
  if (!syncFromHash()) {
    goToSlide(0, false);
  }
  // Start HUD cleanly hidden until mouse moves (pure Canva presentation view)
  if (hudBar) hudBar.classList.add('is-hidden');
  // Enable smooth transitions only after initial slide is painted
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      deckStage?.classList.add('is-ready');
    });
  });
})();
