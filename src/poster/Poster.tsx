import React, { useMemo } from "react";
import { AbsoluteFill, Img, random, staticFile, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { loadFont } from "@remotion/google-fonts/Bungee";
import { fontFamily as body } from "../fonts";
import { SAFE } from "../safezone";
import { SafeZoneOverlay } from "../components/SafeZoneOverlay";

const { fontFamily: display } = loadFont("normal", { weights: ["400"], subsets: ["latin"] });

type Theme = { glow: string; glow2: string; bolt: string; boltCore: string; text: string; card: string };
const BLUE: Theme = { glow: "90,180,255", glow2: "40,90,255", bolt: "#7aa8ff", boltCore: "#eaf2ff", text: "#8fd3ff", card: "90,180,255" };

export type PosterProps = {
  name: string; tagline: string; stats: { label: string; value: string }[];
  handle?: string; showSafeZone: boolean;
  heroSrc?: string; heroHeight?: number; heroRight?: number; heroBottom?: number;
  theme?: Theme;
  vignette?: number; // 0..1 strength of the dark edges
  cardWidth?: number;
  heroMaskX?: number; // horizontal centre (%) of the hero fade
  heroFade?: boolean; // use the full art (no cut-out) and dissolve its edges into the dark
};

/** Jagged lightning bolt path from (x0,y0) to (x1,y1), seeded. */
function bolt(seed: string, x0: number, y0: number, x1: number, y1: number, segs = 14, jag = 60) {
  let d = `M ${x0} ${y0}`;
  for (let i = 1; i < segs; i++) {
    const k = i / segs;
    const x = x0 + (x1 - x0) * k + (random(`${seed}x${i}`) - 0.5) * jag * 2;
    const y = y0 + (y1 - y0) * k + (random(`${seed}y${i}`) - 0.5) * jag;
    d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d + ` L ${x1} ${y1}`;
}

export const Poster: React.FC<PosterProps> = ({ name, tagline, stats, handle, showSafeZone,
  heroSrc = "poster/hero.png", heroHeight = 1480, heroRight = -70, heroBottom = 120, theme = BLUE, vignette = 0.55, heroFade = false, cardWidth = 800, heroMaskX = 54 }) => {
  const th = theme;
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const animated = durationInFrames > 1;
  const flick = animated ? 0.7 + 0.3 * Math.abs(Math.sin(frame * 1.7) * Math.sin(frame * 0.6)) : 1;
  const drift = animated ? interpolate(frame, [0, durationInFrames], [1.0, 1.05]) : 1;

  const bolts = useMemo(() => [
    bolt("a", 1080, 1050, 780, 1420, 14, 60), bolt("b", 1080, 1250, 860, 1700, 12, 55),
    bolt("d", 0, 1560, 300, 1300, 10, 50),
    bolt("e", 860, 1420, 1080, 1800, 9, 45), bolt("f", 0, 1180, 180, 1500, 8, 40),
  ], []);
  const sparks = useMemo(() => new Array(110).fill(0).map((_, i) => ({
    x: random(`sx${i}`) * 1080, y: 900 + random(`sy${i}`) * 1020, r: 1.5 + random(`sr${i}`) * 4.5,
    o: 0.45 + random(`so${i}`) * 0.55, v: 20 + random(`sv${i}`) * 60,
  })), []);

  return (
    <AbsoluteFill style={{ backgroundColor: "#03040b", overflow: "hidden" }}>
      {/* 1. scenery: very dark */}
      <Img src={staticFile("poster/bg.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover",
        filter: "blur(9px) brightness(0.22) saturate(1.2)", transform: `scale(${1.08 * drift})` }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 55% 40% at 62% 45%, rgba(${th.glow2},0.35) 0%, rgba(0,0,0,0) 100%)` }} />

      {/* 2. profile card: glowing glass panel */}
      <div style={{ position: "absolute", left: SAFE.left - 20, top: SAFE.top + 8, width: cardWidth, perspective: 1600 }}>
        <div style={{ transform: "rotateY(10deg) rotateZ(-1.5deg)", transformOrigin: "left center", borderRadius: 26, overflow: "hidden",
          border: `3px solid rgba(${th.card},0.85)`, boxShadow: `0 0 50px rgba(${th.card},0.55), inset 0 0 40px rgba(${th.card},0.25)`,
          background: `rgba(${th.card},0.08)` }}>
          <div style={{ fontFamily: display, fontSize: 54, color: "#e6f0ff", padding: "18px 28px 6px", letterSpacing: 6,
            textShadow: `0 0 18px rgba(${th.card},0.95)` }}>PROFILE</div>
          <Img src={staticFile("poster/panel.png")} style={{ width: "100%", display: "block", filter: "saturate(1.2) contrast(1.1) brightness(1.05)", opacity: 0.92 }} />
        </div>
      </div>

      {/* 3. dark edges (everything behind the hero gets darker toward the frame edge) */}
      <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse 70% 55% at 55% 45%, rgba(0,0,0,0) 35%, rgba(0,0,0,${vignette * 0.7}) 70%, rgba(0,0,0,${vignette}) 100%)` }} />

      {/* 4. hero: brightest element, rim glow, fades out at the bottom */}
      <Img src={staticFile(heroSrc)} style={{ position: "absolute", right: heroRight, bottom: heroBottom, height: heroHeight,
        filter: heroFade
          ? "contrast(1.15) saturate(1.2) brightness(1.06)"
          : `drop-shadow(0 0 10px rgba(${th.glow},0.9)) drop-shadow(0 0 45px rgba(${th.glow2},0.6)) contrast(1.12) saturate(1.2) brightness(1.08)`,
        WebkitMaskImage: heroFade
          ? `radial-gradient(ellipse 50% 50% at ${heroMaskX}% 40%, #000 42%, rgba(0,0,0,0.55) 68%, transparent 100%)`
          : "linear-gradient(to top, transparent 0%, #000 25%)",
        transform: `scale(${drift})`, transformOrigin: "bottom center" }} />

      {/* 5. lightning + sparks on top */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: flick, mixBlendMode: "screen" }}>
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="10" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        {bolts.map((d, i) => (
          <g key={i} filter="url(#glow)">
            <path d={d} stroke={th.bolt} strokeWidth={10} fill="none" opacity={0.6} strokeLinejoin="round" />
            <path d={d} stroke={th.boltCore} strokeWidth={3} fill="none" strokeLinejoin="round" />
          </g>
        ))}
      </svg>
      {sparks.map((s, i) => (
        <div key={i} style={{ position: "absolute", left: s.x, top: s.y - (animated ? (frame / fps) * s.v : 0), width: s.r, height: s.r,
          borderRadius: "50%", background: "#ffb347", boxShadow: `0 0 ${s.r * 3}px #ff8a00`, opacity: s.o }} />
      ))}
      {/* outer frame darkness on top of everything except text */}
      <AbsoluteFill style={{ pointerEvents: "none", boxShadow: `inset 0 0 200px 70px rgba(0,0,0,${vignette})` }} />

      {/* 6. name + stats inside the safe zone */}
      <div style={{ position: "absolute", left: SAFE.left + 10, bottom: SAFE.bottom + 6, width: 760 }}>
        <div style={{ fontFamily: body, fontWeight: 800, fontSize: 34, color: th.text, letterSpacing: 8, textShadow: "0 2px 0 #000" }}>{tagline}</div>
        <div style={{ fontFamily: display, fontSize: 96, lineHeight: 1, color: "#fff", marginTop: 6,
          textShadow: `0 0 24px rgba(${th.glow},0.95), 0 0 60px rgba(${th.glow2},0.7), 0 6px 0 #000` }}>{name}</div>
        <div style={{ display: "flex", gap: 14, marginTop: 22, flexWrap: "wrap" }}>
          {stats.map((s) => (
            <div key={s.label} style={{ background: "rgba(8,6,20,0.8)", border: `2px solid rgba(${th.glow},0.75)`, borderRadius: 14,
              padding: "8px 16px", fontFamily: body, color: "#fff", boxShadow: `0 0 18px rgba(${th.glow2},0.45)` }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: th.text, letterSpacing: 2 }}>{s.label}</div>
              <div style={{ fontSize: 38, fontWeight: 900 }}>{s.value}</div>
            </div>
          ))}
        </div>
        {handle ? <div style={{ fontFamily: body, fontWeight: 800, fontSize: 34, color: "#fff", marginTop: 18 }}>♪ {handle}</div> : null}
      </div>
      {showSafeZone ? <SafeZoneOverlay /> : null}
    </AbsoluteFill>
  );
};
