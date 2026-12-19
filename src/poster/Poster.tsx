import React, { useMemo } from "react";
import { AbsoluteFill, Img, random, staticFile, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { loadFont } from "@remotion/google-fonts/Bungee";
import { fontFamily as body } from "../fonts";
import { SAFE } from "../safezone";
import { SafeZoneOverlay } from "../components/SafeZoneOverlay";

const { fontFamily: display } = loadFont("normal", { weights: ["400"], subsets: ["latin"] });

export type PosterProps = {
  name: string; tagline: string; stats: { label: string; value: string }[];
  handle?: string; showSafeZone: boolean;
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

export const Poster: React.FC<PosterProps> = ({ name, tagline, stats, handle, showSafeZone }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const animated = durationInFrames > 1;
  const flick = animated ? 0.75 + 0.25 * Math.abs(Math.sin(frame * 1.7) * Math.sin(frame * 0.6)) : 1;
  const drift = animated ? interpolate(frame, [0, durationInFrames], [1.0, 1.06]) : 1;

  const bolts = useMemo(() => [
    bolt("a", 1080, 700, 640, 1180, 16, 70), bolt("b", 1080, 900, 760, 1500, 12, 60),
    bolt("c", 1000, 420, 1080, 980, 10, 50), bolt("d", 0, 1500, 320, 1250, 10, 50),
    bolt("e", 900, 1300, 1080, 1750, 9, 45),
  ], []);
  const sparks = useMemo(() => new Array(90).fill(0).map((_, i) => ({
    x: random(`sx${i}`) * 1080, y: 700 + random(`sy${i}`) * 1220, r: 1.5 + random(`sr${i}`) * 4,
    o: 0.4 + random(`so${i}`) * 0.6, v: 20 + random(`sv${i}`) * 60,
  })), []);

  return (
    <AbsoluteFill style={{ backgroundColor: "#050816", overflow: "hidden" }}>
      {/* scenery from the user's own screenshot, darkened + tinted */}
      <Img src={staticFile("poster/bg.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover",
        filter: "blur(7px) brightness(0.38) saturate(1.3) hue-rotate(-8deg)", transform: `scale(${1.08 * drift})` }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 70% 55%, rgba(40,90,255,0.35) 0%, rgba(5,8,22,0) 55%), linear-gradient(180deg, rgba(5,8,22,0.55) 0%, rgba(5,8,22,0) 30%, rgba(5,8,22,0.2) 70%, rgba(5,8,22,0.95) 100%)" }} />

      {/* lightning */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: flick, mixBlendMode: "screen" }}>
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="10" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        {bolts.map((d, i) => (
          <g key={i} filter="url(#glow)">
            <path d={d} stroke="#7aa8ff" strokeWidth={9} fill="none" opacity={0.55} strokeLinejoin="round" />
            <path d={d} stroke="#eaf2ff" strokeWidth={3} fill="none" strokeLinejoin="round" />
          </g>
        ))}
      </svg>

      {/* profile card (user's real profile panel) in a tilted glass frame */}
      <div style={{ position: "absolute", left: SAFE.left + 6, top: SAFE.top + 40, width: 760, perspective: 1400 }}>
        <div style={{ transform: "rotateY(14deg) rotateZ(-2deg)", transformOrigin: "left center", borderRadius: 26, overflow: "hidden",
          border: "3px solid rgba(120,200,255,0.75)", boxShadow: "0 0 40px rgba(60,140,255,0.55), 0 30px 60px rgba(0,0,0,0.6)",
          background: "rgba(10,20,60,0.35)" }}>
          <div style={{ fontFamily: display, fontSize: 54, color: "#cfe3ff", padding: "18px 28px 6px", letterSpacing: 6,
            textShadow: "0 0 18px rgba(90,160,255,0.9)" }}>PROFILE</div>
          <Img src={staticFile("poster/panel.png")} style={{ width: "100%", display: "block", filter: "saturate(1.15) contrast(1.05)" }} />
        </div>
      </div>

      {/* hero cut-out with rim glow */}
      <Img src={staticFile("poster/hero.png")} style={{ position: "absolute", right: -70, bottom: 120, height: 1480,
        filter: "drop-shadow(0 0 18px rgba(90,180,255,0.9)) drop-shadow(0 0 60px rgba(40,90,255,0.6)) contrast(1.08) saturate(1.15)",
        transform: `scale(${drift})`, transformOrigin: "bottom center" }} />

      {/* sparks */}
      {sparks.map((s, i) => (
        <div key={i} style={{ position: "absolute", left: s.x, top: s.y - (animated ? (frame / fps) * s.v : 0), width: s.r, height: s.r,
          borderRadius: "50%", background: "#ffb347", boxShadow: `0 0 ${s.r * 3}px #ff8a00`, opacity: s.o }} />
      ))}

      {/* name + stats, kept inside the safe zone (above bottom 420px, left of right rail) */}
      <div style={{ position: "absolute", left: SAFE.left + 10, bottom: SAFE.bottom + 20, width: 700 }}>
        <div style={{ fontFamily: body, fontWeight: 800, fontSize: 34, color: "#8fd3ff", letterSpacing: 8, textShadow: "0 2px 0 #000" }}>{tagline}</div>
        <div style={{ fontFamily: display, fontSize: 104, lineHeight: 1, color: "#fff", marginTop: 6,
          textShadow: "0 0 24px rgba(80,160,255,0.95), 0 0 60px rgba(40,90,255,0.7), 0 6px 0 #0a1440" }}>{name}</div>
        <div style={{ display: "flex", gap: 14, marginTop: 22, flexWrap: "wrap" }}>
          {stats.map((s) => (
            <div key={s.label} style={{ background: "rgba(10,25,70,0.75)", border: "2px solid rgba(120,200,255,0.7)", borderRadius: 14,
              padding: "8px 16px", fontFamily: body, color: "#fff", boxShadow: "0 0 18px rgba(60,140,255,0.4)" }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#8fd3ff", letterSpacing: 2 }}>{s.label}</div>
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
