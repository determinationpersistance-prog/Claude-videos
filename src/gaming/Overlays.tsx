import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/google-fonts/Bungee";
import { SAFE, SAFE_BOX, SAFE_CX } from "../safezone";

const { fontFamily } = loadFont("normal", { weights: ["400"], subsets: ["latin"] });

/** "KO ×180"-style glitch title: slams in, RGB-split ghosts, flicker, slices. Long text wraps to 2 lines. */
export const GlitchTitle: React.FC<{ text: string; sub?: string; durFrames: number; color?: string; top?: number; size?: number }> = ({
  text, sub, durFrames, color = "#FFFFFF", top = SAFE.top + 120, size: sizeIn = 190,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = text.length > 9 && text.includes(" ") ? splitTwo(text) : [text];
  const longest = Math.max(...lines.map((l) => l.length));
  // Bungee is ~0.74em per glyph; fit the longest line inside the 880px safe width
  const size = Math.min(sizeIn, Math.floor((SAFE_BOX.w - 30) / (longest * 0.74)));
  const lineH = size * 1.02;
  const slam = spring({ frame, fps, config: { damping: 11, stiffness: 260, mass: 0.6 } });
  const s = interpolate(slam, [0, 1], [1.8, 1]);
  const split = interpolate(frame, [0, 10], [26, 5], { extrapolateRight: "clamp" }) + (frame % 7 === 0 ? 14 : 0);
  const flicker = frame < 10 && frame % 3 === 1 ? 0.35 : 1;
  const out = interpolate(frame, [durFrames - 6, durFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const slice = frame % 9 < 2 && frame < durFrames - 6 ? (frame % 2 ? 18 : -18) : 0;
  const glow = "0 0 30px rgba(255,80,200,0.85), 0 8px 0 #000";
  const block = (extra: React.CSSProperties, key: string) => (
    <div key={key} style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      fontFamily, fontSize: size, lineHeight: `${lineH}px`, letterSpacing: 4, textTransform: "uppercase", whiteSpace: "nowrap", ...extra }}>
      {lines.map((l, i) => <div key={i}>{l}</div>)}
    </div>
  );
  const subSize = Math.max(64, Math.min(size * 0.42, Math.floor((SAFE_BOX.w - 30) / ((sub?.length ?? 1) * 0.74))));
  return (
    <AbsoluteFill style={{ opacity: out * flicker, pointerEvents: "none" }}>
      <div style={{ position: "absolute", top, left: SAFE_CX - SAFE_BOX.w / 2, width: SAFE_BOX.w, height: lineH * lines.length + 10, transform: `scale(${s})` }}>
        {block({ color: "#ff1744", transform: `translateX(${-split}px)`, mixBlendMode: "screen", opacity: 0.9 }, "r")}
        {block({ color: "#00e5ff", transform: `translateX(${split}px)`, mixBlendMode: "screen", opacity: 0.9 }, "c")}
        {block({ color, transform: `translateX(${slice}px)`, textShadow: glow, clipPath: slice ? "inset(35% 0 40% 0)" : undefined }, "m")}
        {slice ? block({ color, textShadow: glow, clipPath: "polygon(0 0,100% 0,100% 35%,0 35%,0 60%,100% 60%,100% 100%,0 100%)" }, "m2") : null}
      </div>
      {sub ? (
        <div style={{
          position: "absolute", top: top + lineH * lines.length + 18, left: SAFE_CX - SAFE_BOX.w / 2, width: SAFE_BOX.w, textAlign: "center",
          fontFamily, fontSize: subSize, color: "#FFD60A", whiteSpace: "nowrap", textShadow: "0 0 18px rgba(255,140,0,0.9), 0 6px 0 #000",
          transform: `scale(${interpolate(spring({ frame: frame - 4, fps, config: { damping: 9 } }), [0, 1], [0, 1])})`,
        }}>{sub}</div>
      ) : null}
    </AbsoluteFill>
  );
};

function splitTwo(t: string): string[] {
  const w = t.split(" ");
  let best = [t], score = Infinity;
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(" "), b = w.slice(i).join(" ");
    const sc = Math.max(a.length, b.length);
    if (sc < score) { score = sc; best = [a, b]; }
  }
  return best;
}

/** White flash that decays over ~5 frames. */
export const Flash: React.FC = () => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ backgroundColor: "#fff", opacity: interpolate(frame, [0, 5], [0.95, 0], { extrapolateRight: "clamp" }), mixBlendMode: "screen" }} />;
};

/** Dark edges to focus the action (common in montage edits). */
export const Vignette: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)", pointerEvents: "none" }} />
);
