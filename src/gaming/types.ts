import type { Sfx, Zoom } from "../types";

export type GSegment = {
  start: number; end: number;       // source seconds
  rate?: number;                    // playback speed (0.5 = slow-mo)
  layout?: "crop" | "fit";          // crop = fill 9:16 around hero; fit = whole frame over blurred bg
  focusX?: number;                  // 0..100, horizontal crop centre (default 50 = hero)
  volume?: number;                  // game-audio volume for this segment (overrides gameVolume)
};
export type GText = { text: string; sub?: string; start: number; end: number; color?: string; top?: number; size?: number };
export type GamingEdit = {
  src: string; fps: number; width?: number; height?: number;
  segments: GSegment[];
  texts: GText[];
  flashes: number[];                               // timeline seconds of white flash
  shakes: { start: number; end: number; intensity?: number }[];
  glitches: { start: number; end: number }[];      // RGB split + jitter windows
  zooms: Zoom[];
  sfx: Sfx[];
  grade?: { contrast?: number; saturate?: number; brightness?: number };
  gameVolume?: number;
  music?: { src: string; volume?: number; start?: number; fadeOut?: number };
  hookSub?: string;
  hook?: { text: string; start: number; end: number };
  cta?: { text: string; sub?: string; start: number; end: number };
};

export const segLen = (s: GSegment) => (s.end - s.start) / (s.rate ?? 1);
export const totalDuration = (e: GamingEdit) => e.segments.reduce((a, s) => a + segLen(s), 0);
