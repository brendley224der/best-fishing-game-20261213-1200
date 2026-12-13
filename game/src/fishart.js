// Drawing each species so it reads as itself: pike, koi, eel, catfish, sturgeon and friends.
// A fish is drawn facing +x, centred on (0,0), `size` pixels nose-to-tail.
export function drawFish(ctx, species, x, y, size, dir = 1, wiggle = 0, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  ctx.rotate(Math.sin(wiggle) * 0.06);
  const L = size, H = size * bodyHeight(species.shape);
  const tailSwing = Math.sin(wiggle * 2.2) * size * 0.07;

  if (species.glow) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 0.85);
    glow.addColorStop(0, 'rgba(160,255,200,0.34)');
    glow.addColorStop(1, 'rgba(160,255,200,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, size * 0.85, 0, Math.PI * 2); ctx.fill();
  }

  // Tail fin
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.34, 0);
  ctx.lineTo(-L * 0.56, -H * 0.62 + tailSwing);
  ctx.lineTo(-L * 0.48, 0);
  ctx.lineTo(-L * 0.56, H * 0.62 + tailSwing);
  ctx.closePath(); ctx.fill();

  // Dorsal fin
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -H * 0.85, L * 0.2, -H * 0.4);
  ctx.quadraticCurveTo(0, -H * 0.28, -L * 0.18, -H * 0.42);
  ctx.fill();

  // Body
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.72, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (species.shape === 'eel') {
    ctx.moveTo(-L * 0.5, tailSwing * 0.6);
    ctx.quadraticCurveTo(-L * 0.1, -H * 0.9, L * 0.34, -H * 0.32);
    ctx.quadraticCurveTo(L * 0.56, 0, L * 0.34, H * 0.32);
    ctx.quadraticCurveTo(-L * 0.1, H * 0.9, -L * 0.5, tailSwing * 0.6 + H * 0.3);
  } else if (species.shape === 'pike') {
    ctx.moveTo(-L * 0.38, 0);
    ctx.quadraticCurveTo(-L * 0.05, -H * 0.52, L * 0.3, -H * 0.3);
    ctx.lineTo(L * 0.56, -H * 0.06);          // long duckbill snout
    ctx.lineTo(L * 0.56, H * 0.1);
    ctx.quadraticCurveTo(L * 0.2, H * 0.42, -L * 0.38, 0);
  } else {
    ctx.moveTo(-L * 0.38, 0);
    ctx.quadraticCurveTo(-L * 0.08, -H * 0.58, L * 0.26, -H * 0.42);
    ctx.quadraticCurveTo(L * 0.52, -H * 0.14, L * 0.52, 0);
    ctx.quadraticCurveTo(L * 0.52, H * 0.2, L * 0.24, H * 0.44);
    ctx.quadraticCurveTo(-L * 0.1, H * 0.56, -L * 0.38, 0);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,24,36,0.35)'; ctx.lineWidth = Math.max(1, size * 0.016); ctx.stroke();

  ctx.save();
  ctx.clip();
  if (species.stripes) {
    ctx.fillStyle = 'rgba(20,40,30,0.4)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-L * 0.26 + i * L * 0.13, -H * 0.6, L * 0.055, H * 1.2);
  }
  if (species.speckles) {
    ctx.fillStyle = 'rgba(30,30,40,0.5)';
    for (let i = 0; i < 26; i++) {
      const px = -L * 0.34 + ((i * 37) % 80) / 100 * L * 0.82;
      const py = -H * 0.34 + ((i * 53) % 60) / 100 * H * 0.72;
      ctx.beginPath(); ctx.arc(px, py, Math.max(1.2, size * 0.02), 0, Math.PI * 2); ctx.fill();
    }
  }
  if (species.patches) {
    ctx.fillStyle = species.fin;
    for (const [px, py, r] of [[-0.18, -0.1, 0.16], [0.12, 0.12, 0.2], [0.34, -0.14, 0.12]]) {
      ctx.beginPath(); ctx.ellipse(px * L, py * H, r * L * 0.6, r * H * 0.8, 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (species.scutes) {
    ctx.fillStyle = 'rgba(240,240,230,0.75)';
    for (let i = 0; i < 7; i++) {
      const px = -L * 0.32 + i * L * 0.11;
      ctx.beginPath();
      ctx.moveTo(px, -H * 0.3); ctx.lineTo(px + L * 0.035, 0); ctx.lineTo(px, H * 0.3); ctx.lineTo(px - L * 0.035, 0);
      ctx.closePath(); ctx.fill();
    }
  }
  // Gill curve
  ctx.strokeStyle = 'rgba(10,24,36,0.4)'; ctx.lineWidth = Math.max(1, size * 0.02);
  ctx.beginPath(); ctx.arc(L * 0.22, 0, H * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.restore();

  // Pectoral fin
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.14, H * 0.16);
  ctx.quadraticCurveTo(-L * 0.04, H * 0.52, -L * 0.12, H * 0.3);
  ctx.quadraticCurveTo(L * 0.02, H * 0.1, L * 0.14, H * 0.16);
  ctx.fill();

  if (species.shape === 'cat') {           // whiskers
    ctx.strokeStyle = species.belly; ctx.lineWidth = Math.max(1.2, size * 0.022); ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(L * 0.46, s * H * 0.12);
      ctx.quadraticCurveTo(L * 0.66, s * H * 0.3, L * 0.78, s * H * 0.52); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(L * 0.44, s * H * 0.2);
      ctx.quadraticCurveTo(L * 0.6, s * H * 0.48, L * 0.66, s * H * 0.72); ctx.stroke();
    }
  }
  if (species.glow) {                       // lantern dots along the flank
    ctx.fillStyle = '#c8ffd9';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(-L * 0.3 + i * L * 0.12, H * 0.08, Math.max(1.6, size * 0.03), 0, Math.PI * 2); ctx.fill();
    }
  }
  // Eye and mouth
  ctx.fillStyle = '#10202e';
  ctx.beginPath(); ctx.arc(L * 0.36, -H * 0.14, Math.max(1.8, size * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(L * 0.375, -H * 0.17, Math.max(0.7, size * 0.016), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(10,24,36,0.55)'; ctx.lineWidth = Math.max(1, size * 0.018);
  ctx.beginPath(); ctx.arc(L * 0.47, H * 0.08, size * 0.05, 0.4, 2.4); ctx.stroke();
  ctx.restore();
}

function bodyHeight(shape) {
  return { slim: 0.34, deep: 0.62, trout: 0.44, pike: 0.36, cat: 0.46, koi: 0.48, eel: 0.3, sturgeon: 0.42 }[shape] || 0.44;
}
