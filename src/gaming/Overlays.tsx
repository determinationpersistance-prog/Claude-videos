import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/google-fonts/Bungee";
import { SAFE, SAFE_BOX, SAFE_CX } from "../safezone";

const { fontFamily } = loadFont("normal", { weights: ["400"], subsets: ["latin"] });

/** "KO ×180"-style glitch title: slams in from 2.4x, RGB-split ghosts, flicker, then holds. */
export const GlitchTitle: React.FC<{ text: string; sub?: string; durFrames: number; color?: string; top?: number; size?: number }> = ({
  text, sub, durFrames, color = "#FFFFFF", top = SAFE.top + 120, size = 190,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const slam = spring({ frame, fps, config: { damping: 11, stiffness: 260, mass: 0.6 } });
  const s = interpolate(slam, [0, 1], [1.8, 1]);
  const split = interpolate(frame, [0, 10], [26, 5], { extrapolateRight: "clamp" }) + (frame % 7 === 0 ? 14 : 0);
  const flicker = frame < 10 && frame % 3 === 1 ? 0.35 : 1;
  const out = interpolate(frame, [durFrames - 6, durFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const slice = frame % 9 < 2 && frame < durFrames - 6 ? (frame % 2 ? 18 : -18) : 0;
  const base: React.CSSProperties = {
    position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
    fontFamily, fontSize: size, lineHeight: 1, letterSpacing: 4, textTransform: "uppercase", whiteSpace: "nowrap",
  };
  return (
    <AbsoluteFill style={{ opacity: out * flicker, pointerEvents: "none" }}>
      <div style={{ position: "absolute", top, left: SAFE_CX - SAFE_BOX.w / 2, width: SAFE_BOX.w, height: size * 1.2, transform: `scale(${s})` }}>
        <div style={{ ...base, color: "#ff1744", transform: `translateX(${-split}px)`, mixBlendMode: "screen", opacity: 0.9 }}>{text}</div>
        <div style={{ ...base, color: "#00e5ff", transform: `translateX(${split}px)`, mixBlendMode: "screen", opacity: 0.9 }}>{text}</div>
        <div style={{ ...base, color, transform: `translateX(${slice}px)`, textShadow: "0 0 30px rgba(255,80,200,0.85), 0 8px 0 #000", clipPath: slice ? "inset(35% 0 40% 0)" : undefined }}>{text}</div>
        {slice ? <div style={{ ...base, color, textShadow: "0 0 30px rgba(255,80,200,0.85), 0 8px 0 #000", clipPath: "polygon(0 0,100% 0,100% 35%,0 35%,0 60%,100% 60%,100% 100%,0 100%)" }}>{text}</div> : null}
      </div>
      {sub ? (
        <div style={{
          position: "absolute", top: top + size * 1.25, left: SAFE_CX - SAFE_BOX.w / 2, width: SAFE_BOX.w, textAlign: "center",
          fontFamily, fontSize: size * 0.38, color: "#FFD60A", textShadow: "0 0 18px rgba(255,140,0,0.9), 0 5px 0 #000",
          transform: `scale(${interpolate(spring({ frame: frame - 4, fps, config: { damping: 9 } }), [0, 1], [0, 1])})`,
        }}>{sub}</div>
      ) : null}
    </AbsoluteFill>
  );
};

/** White flash that decays over ~5 frames. */
export const Flash: React.FC = () => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ backgroundColor: "#fff", opacity: interpolate(frame, [0, 5], [0.95, 0], { extrapolateRight: "clamp" }), mixBlendMode: "screen" }} />;
};

/** Dark edges to focus the action (common in montage edits). */
export const Vignette: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)", pointerEvents: "none" }} />
);
