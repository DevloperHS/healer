// HealerGlow: brightness settings for the three Glow levels. Pure data.

export type GlowLevel = "low" | "med" | "high";

export interface GlowSettings {
  sceneBrightness: number;
  haloScale: number;
  orbAlpha: number;
}

export const GLOW: Record<GlowLevel, GlowSettings> = {
  low: { sceneBrightness: 0.55, haloScale: 0.7, orbAlpha: 0.7 },
  med: { sceneBrightness: 0.85, haloScale: 1.0, orbAlpha: 0.85 },
  high: { sceneBrightness: 1.15, haloScale: 1.25, orbAlpha: 0.95 },
};

export const DEFAULT_GLOW: GlowLevel = "med";
