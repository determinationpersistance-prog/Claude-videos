export type Word = { text: string; start: number; end: number };
export type Callout = {
  text: string; emoji?: string; start: number; end: number;
  /** "top" sits just under the TikTok/IG top UI, "mid" sits above captions */
  position?: "top" | "mid"; color?: string;
};
export type Sfx = { name: "whoosh" | "pop" | "ding" | "click" | "impact" | "riser" | "glitch" | "boom" | "flash"; at: number; volume?: number };
export type Zoom = { start: number; end: number; scale: number };
export type Cut = { start: number; end: number }; // source-time ranges to KEEP

export type EditData = {
  src: string;
  fps: number;
  /** final timeline duration in seconds (after cuts) */
  duration: number;
  words: Word[];          // timeline time (after cuts)
  hook?: { text: string; sub?: string; start: number; end: number };
  callouts: Callout[];
  cta?: { text: string; sub?: string; start: number; end: number };
  sfx: Sfx[];
  zooms: Zoom[];
  segments: Cut[];        // source ranges, played back-to-back
  highlightWords?: string[]; // words drawn in accent colour
};
