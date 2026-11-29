// Utilitaires Glicko-2 : quota, stabilisation, normalisation et fiabilite
export const REQUIRED_DUELS_QUOTA = 15;
export const MIN_DUELS_FOR_STABILIZATION = 5;
export const DEFAULT_GLICKO_RATING = 1500;
export const DEFAULT_GLICKO_RD = 350;

/**
 * Convertit un rating Glicko-2 (centre sur 1500) sur une echelle 0-100 pour tracer la courbe de distribution.
 */
export function glickoToNormalizedScore(rating: number): number {
  const normalized = 100 / (1 + Math.exp(-(rating - DEFAULT_GLICKO_RATING) / 175));
  return Math.min(100, Math.max(0, Math.round(normalized * 10) / 10));
}

/**
 * Convertit la Rating Deviation (350 = incertain, 30 = tres stable) en indice de stabilite (0-100 %).
 */
export function rdToPrecisionPct(rd: number): number {
  const clamped = Math.min(350, Math.max(30, rd));
  return Math.round(((350 - clamped) / (350 - 30)) * 100);
}

/**
 * Convertit un score de fiabilite votant (0.2 -> 2.0) en score sur 100.
 */
export function reliabilityTo100(reliability: number): number {
  return Math.round(Math.min(100, Math.max(0, (reliability / 2) * 100)));
}
