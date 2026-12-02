// GENERATEUR DE CARTE DE PARTAGE STYLE PnL SUR <canvas> (100 % client, 0 € serveur, avec QR code)
import QRCode from 'qrcode';
import { glickoToNormalizedScore, rdToPrecisionPct } from '@/lib/glicko';
import type { Locale } from '@/lib/i18n';
import type { ThemeMode } from '@/lib/theme';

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
  theme?: ThemeMode;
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
  const isLight = input.theme === 'light';
  const betterThanPct = Math.min(99, Math.max(0, Math.round(input.percentile)));
  const topPct = Math.max(1, 100 - betterThanPct);
  const normalizedScore = glickoToNormalizedScore(input.rating);
  const winRate =
    input.duelsCount > 0 ? Math.round((input.winsCount / input.duelsCount) * 100) : 0;
  const stabilityPct = rdToPrecisionPct(input.rd);

  // 1. Fond Nuit (#000000 + #100C88) ou Jour Apple (#FFFFFF + #000000) + Texture Aurore & Halos
  ctx.fillStyle = isLight ? '#ffffff' : '#000000';
  ctx.fillRect(0, 0, W, H);

  const topGlow = ctx.createRadialGradient(180, 220, 20, 180, 220, 620);
  topGlow.addColorStop(0, isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(71, 67, 191, 0.36)');
  topGlow.addColorStop(1, isLight ? 'rgba(0, 0, 0, 0)' : 'rgba(71, 67, 191, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, W, H);

  const bottomGlow = ctx.createRadialGradient(910, 1140, 20, 910, 1140, 620);
  bottomGlow.addColorStop(0, isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(16, 12, 136, 0.56)');
  bottomGlow.addColorStop(1, isLight ? 'rgba(0, 0, 0, 0)' : 'rgba(16, 12, 136, 0)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, W, H);

  // Cadre intérieur (surface #000000 ou #FFFFFF)
  drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 42);
  ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.88)' : 'rgba(0, 0, 0, 0.72)';
  ctx.fill();
  ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.12)' : 'rgba(131, 127, 251, 0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. En-tête : Logo RateMe + Badge Vérifié
  ctx.beginPath();
  ctx.arc(118, 126, 11, 0, Math.PI * 2);
  ctx.fillStyle = isLight ? '#000000' : '#4743bf';
  ctx.fill();

  ctx.font = '700 44px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = isLight ? '#000000' : '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('RateMe', 146, 127);

  // Pill vérifié
  const badgeText = isFr ? '✓  SCORE VÉRIFIÉ' : '✓  VERIFIED SCORE';
  ctx.font = '700 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const badgeW = ctx.measureText(badgeText).width + 52;
  const badgeX = W - 96 - badgeW;
  drawRoundedRect(ctx, badgeX, 100, badgeW, 52, 26);
  ctx.fillStyle = isLight ? '#ecfdf5' : 'rgba(6, 78, 59, 0.55)';
  ctx.fill();
  ctx.strokeStyle = isLight ? 'rgba(5, 150, 105, 0.45)' : 'rgba(52, 211, 153, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = isLight ? '#047857' : '#6ee7b7';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, badgeX + badgeW / 2, 127);

  // 3. Portrait circulaire généreux (centré sur le visage)
  let photoDrawn = false;
  if (input.includePhoto && input.photoUrl) {
    try {
      const img = await loadCorsImage(input.photoUrl);
      const cx = W / 2;
      const cy = 348;
      const r = 152;

      // Anneau dégradé autour du cercle
      const ringGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      if (isLight) {
        ringGrad.addColorStop(0, '#000000');
        ringGrad.addColorStop(0.5, '#52525b');
        ringGrad.addColorStop(1, '#000000');
      } else {
        ringGrad.addColorStop(0, '#100c88');
        ringGrad.addColorStop(0.5, '#4743bf');
        ringGrad.addColorStop(1, '#837ffb');
      }

      ctx.save();
      ctx.shadowColor = isLight ? 'rgba(0, 0, 0, 0.18)' : 'rgba(71, 67, 191, 0.55)';
      ctx.shadowBlur = isLight ? 24 : 34;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 7, 0, Math.PI * 2);
      ctx.fillStyle = ringGrad;
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      // Recadrage portrait centré sur le visage
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const targetSize = r * 2;
      let drawW = targetSize;
      let drawH = targetSize;
      let offsetX = cx - r;
      let offsetY = cy - r;

      if (imgRatio > 1) {
        drawW = targetSize * imgRatio;
        offsetX = cx - drawW / 2;
      } else {
        drawH = targetSize / imgRatio;
        offsetY = cy - r - (drawH - targetSize) * 0.2;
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

  const heroBaseY = photoDrawn ? 614 : 420;

  if (photoDrawn) {
    ctx.font = '600 34px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = isLight ? '#18181b' : '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.fillText(displayName, W / 2, 548);
  } else {
    ctx.font = '600 28px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const nameW = ctx.measureText(displayName).width + 64;
    drawRoundedRect(ctx, (W - nameW) / 2, 286, nameW, 58, 29);
    ctx.fillStyle = isLight ? '#ffffff' : 'rgba(0, 0, 0, 0.85)';
    ctx.fill();
    ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.14)' : 'rgba(131, 127, 251, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = isLight ? '#18181b' : '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.fillText(displayName, W / 2, 316);
  }

  // 4. Bloc Hero PnL : SCORE D'ATTRACTIVITÉ + TOP X % + Mieux que Y %
  ctx.font = '700 24px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = isLight ? '#6e6e73' : '#94a3b8';
  ctx.textAlign = 'center';
  ctx.fillText(
    isFr ? "SCORE D'ATTRACTIVITÉ" : 'ATTRACTIVENESS SCORE',
    W / 2,
    heroBaseY
  );

  const heroFontSize = photoDrawn ? 126 : 144;
  const heroCenterY = heroBaseY + (photoDrawn ? 98 : 114);
  const heroGrad = ctx.createLinearGradient(260, heroCenterY - 60, 820, heroCenterY + 60);
  if (isLight) {
    heroGrad.addColorStop(0, '#000000');
    heroGrad.addColorStop(0.5, '#3f3f46');
    heroGrad.addColorStop(1, '#000000');
  } else {
    heroGrad.addColorStop(0, '#837ffb');
    heroGrad.addColorStop(0.5, '#ffffff');
    heroGrad.addColorStop(1, '#4743bf');
  }

  ctx.font = `800 ${heroFontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillStyle = heroGrad;
  ctx.fillText(`TOP ${topPct}%`, W / 2, heroCenterY);

  const subtitleY = heroBaseY + (photoDrawn ? 182 : 210);
  ctx.font = '600 35px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = isLight ? '#3f3f46' : '#b6b4ff';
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
  ctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.10)' : 'rgba(255, 255, 255, 0.12)';
  ctx.fill();

  const fillW = Math.max(barH, (barW * betterThanPct) / 100);
  const barGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
  if (isLight) {
    barGrad.addColorStop(0, '#000000');
    barGrad.addColorStop(1, '#52525b');
  } else {
    barGrad.addColorStop(0, '#100c88');
    barGrad.addColorStop(0.6, '#4743bf');
    barGrad.addColorStop(1, '#837ffb');
  }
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
      accent: isLight ? '#000000' : '#ffffff',
    },
    {
      label: isFr ? 'SCORE MOYEN' : 'AVG SCORE',
      value: `${normalizedScore.toFixed(1)}/100`,
      accent: isLight ? '#000000' : '#837ffb',
    },
    {
      label: isFr ? 'VICTOIRES' : 'WIN RATE',
      value: `${winRate}%`,
      accent: isLight ? '#047857' : '#6ee7b7',
    },
  ];

  tiles.forEach((tile, i) => {
    const tx = startX + i * (tileW + cardGap);
    drawRoundedRect(ctx, tx, statsY, tileW, tileH, 24);
    ctx.fillStyle = isLight ? '#ffffff' : 'rgba(0, 0, 0, 0.85)';
    ctx.fill();
    ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.10)' : 'rgba(71, 67, 191, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '600 19px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = isLight ? '#6e6e73' : '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText(tile.label, tx + tileW / 2, statsY + tileH * 0.32);

    ctx.font = '800 44px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = tile.accent;
    ctx.fillText(tile.value, tx + tileW / 2, statsY + tileH * 0.7);
  });

  // 6. Pied de carte : Lien du site + Stabilité + QR Code d'authentification
  const footerLineY = H - 278;
  ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.10)' : 'rgba(71, 67, 191, 0.30)';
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
  ctx.fillStyle = isLight ? '#000000' : '#ffffff';
  ctx.fillText(input.siteHost, 96, footerLineY + 66);

  ctx.font = '500 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = isLight ? '#6e6e73' : '#94a3b8';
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
  ctx.fillStyle = isLight ? '#71717a' : '#64748b';
  ctx.fillText(
    `${isFr ? 'Stabilité' : 'Stability'} ${stabilityPct}%  ·  #${shortId}  ·  ${dateStr}`,
    96,
    footerLineY + 162
  );

  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  if (isLight) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, input.verifyUrl, {
    width: qrBoxSize - 20,
    margin: 1,
    color: {
      dark: '#000000',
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
