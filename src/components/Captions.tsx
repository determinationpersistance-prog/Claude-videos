import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { fontFamily } from "../fonts";
import { ACCENT, CAPTION_BOTTOM, SAFE_BOX, SAFE_CX } from "../safezone";
import type { Word } from "../types";

type Page = { words: Word[]; start: number; end: number };

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export function paginate(words: Word[], maxWords = 3, maxChars = 18): Page[] {
  const pages: Page[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) pages.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
    cur = [];
  };
  words.forEach((w, i) => {
    const prev = words[i - 1];
    const chars = cur.map((c) => c.text).join(" ").length + w.text.length;
    if (cur.length && (cur.length >= maxWords || chars > maxChars || (prev && w.start - prev.end > 0.45))) flush();
    cur.push(w);
    if (/[.!?,]$/.test(w.text)) flush();
  });
  flush();
  // hold each page until the next one starts (max +0.5s) so captions don't flicker
  pages.forEach((p, i) => {
    const next = pages[i + 1];
    p.end = Math.min(next ? next.start : p.end + 0.5, p.end + 0.5);
  });
  return pages;
}

export const Captions: React.FC<{ words: Word[]; highlight?: string[] }> = ({ words, highlight = [] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const pages = useMemo(() => paginate(words), [words]);
  const hl = useMemo(() => new Set(highlight.map(norm)), [highlight]);
  const page = pages.find((p) => t >= p.start && t < p.end);
  if (!page) return null;

  const pageFrame = frame - Math.round(page.start * fps);
  // shrink font so the longest single word always fits inside the safe box
  const longest = Math.max(...page.words.map((w) => w.text.length));
  const fontSize = Math.min(92, Math.floor((SAFE_BOX.w - 60) / (longest * 0.84)));
  const enter = spring({ frame: pageFrame, fps, config: { damping: 14, stiffness: 220 } });

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: SAFE_CX - (SAFE_BOX.w - 40) / 2,
          width: SAFE_BOX.w - 40,
          bottom: 1920 - CAPTION_BOTTOM,
          display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "flex-end",
          gap: "0 44px",
          transform: `translateY(${interpolate(enter, [0, 1], [40, 0])}px)`,
          opacity: enter,
        }}
      >
        {page.words.map((w, i) => {
          const active = t >= w.start && t < (page.words[i + 1]?.start ?? page.end);
          const spoken = t >= w.start;
          const isKey = hl.has(norm(w.text));
          const wf = frame - Math.round(w.start * fps);
          const pop = spring({ frame: wf, fps, config: { damping: 10, stiffness: 300 } });
          const scale = active ? interpolate(pop, [0, 1], [0.85, 1.06]) : 1;
          const color = isKey ? ACCENT : active ? "#FFFFFF" : spoken ? "#FFFFFF" : "rgba(255,255,255,0.55)";
          return (
            <span
              key={i}
              style={{
                fontFamily, fontWeight: 900, fontSize, lineHeight: 1.08,
                textTransform: "uppercase", color,
                WebkitTextStroke: "14px #000", paintOrder: "stroke fill",
                textShadow: "0 8px 24px rgba(0,0,0,0.55)",
                transform: `scale(${scale})`, display: "inline-block", whiteSpace: "nowrap",
                background: active && !isKey ? "rgba(255,214,10,0.0)" : undefined,
              }}
            >
              {w.text.replace(/[,.]$/, "")}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
