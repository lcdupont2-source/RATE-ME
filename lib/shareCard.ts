// GENERATEUR DE CARTE DE PARTAGE STYLE PnL SUR <canvas> (100 % client, 0 € serveur, avec QR code)
import QRCode from 'qrcode';
import { glickoToNormalizedScore, rdToPrecisionPct } from '@/lib/glicko';
import type { Locale } from '@/lib/i18n';

export type ShareCardInput = {
  photoId: string;
  photoUrl: string | null;
  pseudo: string | null;
  rating: number;
  rd: number;
  duelsCount: number;
  winsCount: number;
  percentile: number;
  includePhoto: boolean;
  includePseudo: boolean;
  verifyUrl: string;
  siteHost: string;
  locale: Locale;
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadCorsImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = url;
  });
}

export async function generateShareCardBlob(input: ShareCardInput): Promise<Blob> {
  const W = 1080;
  const H = 1350;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const isFr = input.locale === 'fr';
  const betterThanPct = Math.min(99, Math.max(0, Math.round(input.percentile)));
  const topPct = Math.max(1, 100 - betterThanPct);
  const normalizedScore = glickoToNormalizedScore(input.rating);
  const winRate =
    input.duelsCount > 0 ? Math.round((input.winsCount / input.duelsCount) * 100) : 0;
  const stabilityPct = rdToPrecisionPct(input.rd);

  // 1. Fond dégradé sombre propre à RateMe (slate-950 -> indigo profond -> émeraude subtil)
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#020617');
  bgGrad.addColorStop(0.52, '#0b1126');
  bgGrad.addColorStop(1, '#041218');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Halos lumineux ambiants (style PnL premium)
  const topGlow = ctx.createRadialGradient(220, 180, 20, 220, 180, 560);
  topGlow.addColorStop(0, 'rgba(99, 102, 241, 0.28)');
  topGlow.addColorStop(1, 'rgba(99, 102, 241, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, W, H);

  const bottomGlow = ctx.createRadialGradient(880, 1140, 20, 880, 1140, 520);
  bottomGlow.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
  bottomGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, W, H);

  // Grille technique très subtile
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
  ctx.lineWidth = 1;
  for (let gx = 48; gx < W; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 48; gy < H; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Cadre intérieur verre dépoli
  drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 42);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. En-tête : Logo RateMe + Badge Vérifié
  ctx.beginPath();
  ctx.arc(118, 126, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#6366f1';
  ctx.fill();

  ctx.font = '700 44px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('RateMe', 146, 127);

  // Pill vérifié
  const badgeText = isFr ? '✓  SCORE VÉRIFIÉ' : '✓  VERIFIED SCORE';
  ctx.font = '700 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const badgeW = ctx.measureText(badgeText).width + 52;
  const badgeX = W - 96 - badgeW;
  drawRoundedRect(ctx, badgeX, 100, badgeW, 52, 26);
  ctx.fillStyle = 'rgba(6, 78, 59, 0.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#6ee7b7';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, badgeX + badgeW / 2, 127);

  // 3. Portrait rectangle arrondi (plus grand & mis en valeur)
  let photoDrawn = false;
  if (input.includePhoto && input.photoUrl) {
    try {
      const img = await loadCorsImage(input.photoUrl);
      const photoW = 300;
      const photoH = 340;
      const photoX = (W - photoW) / 2;
      const photoY = 188;
      const radius = 34;

      // Bordure dégradée lumineuse autour du portrait
      const ringGrad = ctx.createLinearGradient(photoX, photoY, photoX + photoW, photoY + photoH);
      ringGrad.addColorStop(0, '#818cf8');
      ringGrad.addColorStop(1, '#34d399');

      ctx.save();
      ctx.shadowColor = 'rgba(99, 102, 241, 0.35)';
      ctx.shadowBlur = 32;
      drawRoundedRect(ctx, photoX - 5, photoY - 5, photoW + 10, photoH + 10, radius + 4);
      ctx.fillStyle = ringGrad;
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundedRect(ctx, photoX, photoY, photoW, photoH, radius);
      ctx.clip();

      // Recadrage portrait cover (centré à 20% du haut pour garder le visage bien cadré)
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const boxRatio = photoW / photoH;
      let drawW = photoW;
      let drawH = photoH;
      let offsetX = photoX;
      let offsetY = photoY;

      if (imgRatio > boxRatio) {
        drawW = photoH * imgRatio;
        offsetX = photoX - (drawW - photoW) / 2;
      } else {
        drawH = photoW / imgRatio;
        offsetY = photoY - (drawH - photoH) * 0.2;
      }

      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      ctx.restore();
      photoDrawn = true;
    } catch {
      photoDrawn = false;
    }
  }

  const displayName =
    input.includePseudo && input.pseudo
      ? input.pseudo
      : isFr
      ? 'Profil anonyme'
      : 'Anonymous profile';

  const heroBaseY = photoDrawn ? 634 : 420;

  if (photoDrawn) {
    ctx.font = '600 34px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.fillText(displayName, W / 2, 574);
  } else {
    ctx.font = '600 28px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const nameW = ctx.measureText(displayName).width + 64;
    drawRoundedRect(ctx, (W - nameW) / 2, 286, nameW, 58, 29);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'center';
    ctx.fillText(displayName, W / 2, 316);
  }

  // 4. Bloc Hero PnL : SCORE D'ATTRACTIVITÉ + TOP X % + Mieux que Y %
  ctx.font = '700 24px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'center';
  ctx.fillText(
    isFr ? "SCORE D'ATTRACTIVITÉ" : 'ATTRACTIVENESS SCORE',
    W / 2,
    heroBaseY
  );

  const heroFontSize = photoDrawn ? 126 : 144;
  const heroCenterY = heroBaseY + (photoDrawn ? 98 : 114);
  const heroGrad = ctx.createLinearGradient(260, heroCenterY - 60, 820, heroCenterY + 60);
  heroGrad.addColorStop(0, '#a5b4fc');
  heroGrad.addColorStop(0.5, '#ffffff');
  heroGrad.addColorStop(1, '#6ee7b7');

  ctx.font = `800 ${heroFontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillStyle = heroGrad;
  ctx.fillText(`TOP ${topPct}%`, W / 2, heroCenterY);

  const subtitleY = heroBaseY + (photoDrawn ? 182 : 210);
  ctx.font = '600 35px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = '#6ee7b7';
  ctx.fillText(
    isFr
      ? `Mieux que ${betterThanPct} % des utilisateurs`
      : `Higher than ${betterThanPct}% of users`,
    W / 2,
    subtitleY
  );

  // Barre de progression visuelle
  const barX = 136;
  const barY = subtitleY + 38;
  const barW = W - 272;
  const barH = 16;
  drawRoundedRect(ctx, barX, barY, barW, barH, 8);
  ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
  ctx.fill();

  const fillW = Math.max(barH, (barW * betterThanPct) / 100);
  const barGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
  barGrad.addColorStop(0, '#4f46e5');
  barGrad.addColorStop(1, '#34d399');
  drawRoundedRect(ctx, barX, barY, fillW, barH, 8);
  ctx.fillStyle = barGrad;
  ctx.fill();

  // 5. Grille des 3 indicateurs PnL (Duels / Score moyen / Victoires)
  const statsY = photoDrawn ? 896 : 756;
  const tileH = photoDrawn ? 136 : 152;
  const cardGap = 24;
  const totalRowW = W - 192;
  const tileW = (totalRowW - cardGap * 2) / 3;
  const startX = 96;

  const tiles = [
    {
      label: isFr ? 'DUELS REÇUS' : 'DUELS',
      value: `${input.duelsCount}`,
      accent: '#ffffff',
    },
    {
      label: isFr ? 'SCORE MOYEN' : 'AVG SCORE',
      value: `${normalizedScore.toFixed(1)}/100`,
      accent: '#a5b4fc',
    },
    {
      label: isFr ? 'VICTOIRES' : 'WIN RATE',
      value: `${winRate}%`,
      accent: '#6ee7b7',
    },
  ];

  tiles.forEach((tile, i) => {
    const tx = startX + i * (tileW + cardGap);
    drawRoundedRect(ctx, tx, statsY, tileW, tileH, 24);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '600 19px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText(tile.label, tx + tileW / 2, statsY + tileH * 0.32);

    ctx.font = '800 44px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = tile.accent;
    ctx.fillText(tile.value, tx + tileW / 2, statsY + tileH * 0.7);
  });

  // 6. Pied de carte : Lien du site + Stabilité + QR Code d'authentification
  const footerLineY = H - 278;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(96, footerLineY);
  ctx.lineTo(W - 96, footerLineY);
  ctx.stroke();

  const qrBoxSize = 178;
  const qrBoxX = W - 96 - qrBoxSize;
  const qrBoxY = footerLineY + 28;

  ctx.textAlign = 'left';
  ctx.font = '700 32px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(input.siteHost, 96, footerLineY + 66);

  ctx.font = '500 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(
    isFr
      ? 'Scannez le QR code pour authentifier ce score'
      : 'Scan QR code to authenticate this live score',
    96,
    footerLineY + 112
  );

  const dateStr = new Date().toLocaleDateString(isFr ? 'fr-FR' : 'en-US');
  const shortId = input.photoId.slice(0, 6).toUpperCase();
  ctx.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = '#64748b';
  ctx.fillText(
    `${isFr ? 'Stabilité' : 'Stability'} ${stabilityPct}%  ·  #${shortId}  ·  ${dateStr}`,
    96,
    footerLineY + 162
  );

  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, input.verifyUrl, {
    width: qrBoxSize - 20,
    margin: 1,
    color: {
      dark: '#020617',
      light: '#ffffff',
    },
  });
  ctx.drawImage(qrCanvas, qrBoxX + 10, qrBoxY + 10, qrBoxSize - 20, qrBoxSize - 20);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('PNG export failed'));
      },
      'image/png',
      1
    );
  });
}
