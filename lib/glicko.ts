// Utilitaires Glicko-2 : conversion en note normalisee (0-100), precision et quota
export const REQUIRED_DUELS_QUOTA = 15;
export const DEFAULT_GLICKO_RATING = 1500;
export const DEFAULT_GLICKO_RD = 350;

/**
 * Convertit un rating Glicko-2 (centre sur 1500) en note normalisee sur 100.
 * 1500 -> 50, 1675 -> 73, 1850 -> 88, 1325 -> 27, 1150 -> 12
 */
export function glickoToNormalizedScore(rating: number): number {
  const normalized = 100 / (1 + Math.exp(-(rating - DEFAULT_GLICKO_RATING) / 175));
  return Math.min(100, Math.max(0, Math.round(normalized * 10) / 10));
}

/**
 * Convertit la Rating Deviation (350 = incertain, 30 = tres fiable) en indice de precision (0-100 %).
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
