// Drawing the fish. Each species has its own silhouette — the pike is a long
// jaw with fins pushed back, the sculpin is mostly head, the catfish carries
// whiskers — so a shape under the surface tells you what you are fighting
// before the log ever names it. All vector, all from the species colours.

/**
 * Draw one fish centred at (x, y), facing `dir` (1 right, -1 left).
 * `length` is nose-to-tail pixels; `wiggle` is the tail-beat phase;
 * `struggle` 0..1 bends the body harder (hooked fish thrash).
 */
export function drawFish(ctx, sp, x, y, length, dir, wiggle, struggle = 0) {
  const c = sp.colors;
  const L = length;
  const bend = Math.sin(wiggle) * (0.06 + struggle * 0.16);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(bend * 0.35);

  if (sp.glow) {
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.85);
    halo.addColorStop(0, 'rgba(255,190,90,0.5)');
    halo.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, L * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  const plan = BODY_PLANS[sp.body] ?? BODY_PLANS.trout;
  drawTail(ctx, plan, L, c, wiggle, struggle);
  drawBody(ctx, plan, L, c);
  drawMarkings(ctx, sp, plan, L);
  drawFins(ctx, plan, L, c, wiggle);
  drawHead(ctx, sp, plan, L);
  ctx.restore();
}

// Proportions per body plan: depth (height/length), where the deepest point
// sits, tail size, fin placement, jaw length.
const BODY_PLANS = {
  slim: { depth: 0.24, deepAt: 0.42, tail: 0.2, dorsalAt: 0.45, jaw: 0.04 },
  trout: { depth: 0.3, deepAt: 0.4, tail: 0.24, dorsalAt: 0.42, jaw: 0.07 },
  perch: { depth: 0.42, deepAt: 0.38, tail: 0.22, dorsalAt: 0.36, jaw: 0.05 },
  sculpin: { depth: 0.4, deepAt: 0.3, tail: 0.18, dorsalAt: 0.34, jaw: 0.1 },
  carp: { depth: 0.44, deepAt: 0.44, tail: 0.26, dorsalAt: 0.48, jaw: 0.05 },
  pike: { depth: 0.2, deepAt: 0.55, tail: 0.2, dorsalAt: 0.78, jaw: 0.22 },
  catfish: { depth: 0.34, deepAt: 0.34, tail: 0.24, dorsalAt: 0.4, jaw: 0.12 },
  king: { depth: 0.36, deepAt: 0.4, tail: 0.3, dorsalAt: 0.44, jaw: 0.09 },
};

function bodyPath(ctx, plan, L) {
  const h = L * plan.depth;
  const nose = L * 0.5;
  const tailBase = -L * 0.38;
  const deepX = L * (0.5 - plan.deepAt);
  ctx.beginPath();
  ctx.moveTo(nose, 0);
  ctx.quadraticCurveTo(deepX, -h * 0.62, tailBase, -h * 0.16);
  ctx.lineTo(tailBase, h * 0.16);
  ctx.quadraticCurveTo(deepX, h * 0.62, nose, 0);
  ctx.closePath();
}

function drawBody(ctx, plan, L, c) {
  const h = L * plan.depth;
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, c.back);
  grad.addColorStop(0.55, c.back);
  grad.addColorStop(1, c.belly);
  bodyPath(ctx, plan, L);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,24,32,0.35)';
  ctx.lineWidth = Math.max(1, L * 0.016);
  ctx.stroke();
  // Lateral line sheen.
  ctx.beginPath();
  ctx.moveTo(L * 0.42, -h * 0.05);
  ctx.quadraticCurveTo(0, h * 0.08, -L * 0.36, 0);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = Math.max(1, L * 0.02);
  ctx.stroke();
}

function drawTail(ctx, plan, L, c, wiggle, struggle) {
  const h = L * plan.depth;
  const sway = Math.sin(wiggle) * L * (0.05 + struggle * 0.1);
  const baseX = -L * 0.36;
  const tipX = baseX - L * plan.tail;
  ctx.beginPath();
  ctx.moveTo(baseX, -h * 0.14);
  ctx.quadraticCurveTo(tipX + L * 0.04, -h * 0.62 + sway, tipX, -h * 0.58 + sway);
  ctx.quadraticCurveTo(tipX + L * 0.09, sway * 0.6, tipX, h * 0.58 + sway);
  ctx.quadraticCurveTo(tipX + L * 0.04, h * 0.62 + sway, baseX, h * 0.14);
  ctx.closePath();
  ctx.fillStyle = c.fin;
  ctx.globalAlpha = 0.92;
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawFins(ctx, plan, L, c, wiggle) {
  const h = L * plan.depth;
  ctx.fillStyle = c.fin;
  // Dorsal fin — the perch and king carry a tall sail, the pike's sits back.
  const dorsalX = L * (0.5 - plan.dorsalAt);
  const tall = plan.depth > 0.38 ? 0.34 : 0.22;
  ctx.beginPath();
  ctx.moveTo(dorsalX + L * 0.14, -h * 0.42);
  ctx.quadraticCurveTo(dorsalX, -h * (0.42 + tall), dorsalX - L * 0.16, -h * 0.36);
  ctx.closePath();
  ctx.globalAlpha = 0.9;
  ctx.fill();
  // Pectoral fin, rowing.
  const flap = Math.sin(wiggle * 1.4) * 0.35;
  ctx.save();
  ctx.translate(L * 0.24, h * 0.18);
  ctx.rotate(0.7 + flap);
  ctx.beginPath();
  ctx.ellipse(L * 0.09, 0, L * 0.11, L * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawMarkings(ctx, sp, plan, L) {
  const h = L * plan.depth;
  ctx.save();
  bodyPath(ctx, plan, L);
  ctx.clip();
  ctx.fillStyle = sp.colors.mark;
  switch (sp.id) {
    case 'emberfin': // coal spots
      ctx.globalAlpha = 0.85;
      for (let i = 0; i < 16; i++) {
        const px = L * (0.38 - (i % 6) * 0.14);
        const py = -h * 0.3 + Math.floor(i / 6) * h * 0.3 + (i % 2) * 3;
        ctx.beginPath();
        ctx.arc(px, py, L * 0.028, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'duskperch': // bold vertical bars
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < 5; i++) {
        const px = L * (0.3 - i * 0.16);
        ctx.beginPath();
        ctx.ellipse(px, 0, L * 0.045, h * 0.55, 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'pike': // pale bean spots on green
      ctx.globalAlpha = 0.8;
      for (let i = 0; i < 14; i++) {
        const px = L * (0.34 - (i % 7) * 0.12);
        const py = (i % 2 ? -1 : 1) * h * 0.18;
        ctx.beginPath();
        ctx.ellipse(px, py, L * 0.035, L * 0.02, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'lanterncarp': // scale arcs
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = sp.colors.mark;
      ctx.lineWidth = Math.max(1, L * 0.014);
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 7; col++) {
          ctx.beginPath();
          ctx.arc(L * (0.34 - col * 0.11), -h * 0.24 + row * h * 0.26, L * 0.055, 0.2, Math.PI - 0.2);
          ctx.stroke();
        }
      }
      break;
    case 'glasschar': // white pinpricks
      ctx.globalAlpha = 0.95;
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.arc(L * (0.36 - (i % 6) * 0.13), -h * 0.22 + Math.floor(i / 6) * h * 0.42, L * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'regret': // a kingfisher-bright breast band
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.ellipse(L * 0.3, h * 0.22, L * 0.16, h * 0.34, -0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffb347';
      ctx.fill();
      break;
    default:
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.28, L * 0.42, h * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawHead(ctx, sp, plan, L) {
  const h = L * plan.depth;
  // Gill curve.
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, h * 0.42, -1.1, 1.1);
  ctx.strokeStyle = 'rgba(10,24,32,0.4)';
  ctx.lineWidth = Math.max(1, L * 0.018);
  ctx.stroke();
  // Mouth — the pike's jaw runs long and toothy.
  ctx.beginPath();
  ctx.moveTo(L * 0.5, h * 0.04);
  ctx.lineTo(L * (0.5 - plan.jaw), h * 0.1);
  ctx.stroke();
  if (sp.body === 'pike') {
    ctx.fillStyle = '#f4f8e8';
    for (let i = 0; i < 5; i++) {
      const tx = L * (0.48 - i * 0.04);
      ctx.beginPath();
      ctx.moveTo(tx, h * 0.06);
      ctx.lineTo(tx - L * 0.012, h * 0.16);
      ctx.lineTo(tx - L * 0.024, h * 0.06);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (sp.body === 'catfish') {
    // Whiskers tasting the water ahead.
    ctx.strokeStyle = sp.colors.belly;
    ctx.lineWidth = Math.max(1.2, L * 0.02);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, side * h * 0.08);
      ctx.quadraticCurveTo(L * 0.68, side * h * 0.3, L * 0.8, side * h * 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(L * 0.44, side * h * 0.14);
      ctx.quadraticCurveTo(L * 0.6, side * h * 0.44, L * 0.72, side * h * 0.42);
      ctx.stroke();
    }
  }
  // Eye, with a glint.
  const eyeX = L * 0.38;
  const eyeY = -h * 0.14;
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, Math.max(2, L * 0.038), 0, Math.PI * 2);
  ctx.fillStyle = '#10181f';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(eyeX + L * 0.012, eyeY - L * 0.012, Math.max(0.8, L * 0.014), 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
}
