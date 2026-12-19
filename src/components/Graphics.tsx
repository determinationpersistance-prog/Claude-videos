import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { fontFamily } from "../fonts";
import { ACCENT, ACCENT2, SAFE, SAFE_BOX, SAFE_CX } from "../safezone";
import type { Callout } from "../types";

/** in/out animation helper in local frames */
function useInOut(durFrames: number) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inn = spring({ frame, fps, config: { damping: 13, stiffness: 180 } });
  const out = interpolate(frame, [durFrames - 8, durFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  return { frame, fps, inn, out };
}

/** Hook title: sits at top of safe zone (y >= 220). */
export const Hook: React.FC<{ text: string; sub?: string; durFrames: number }> = ({ text, sub, durFrames }) => {
  const { frame, inn, out } = useInOut(durFrames);
  const wipe = interpolate(frame, [4, 16], [0, 100], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill>
      <div style={{
        position: "absolute", top: SAFE.top + 40, left: SAFE_CX - SAFE_BOX.w / 2 + 20, width: SAFE_BOX.w - 40,
        display: "flex", flexDirection: "column", alignItems: "center", opacity: out,
        transform: `scale(${interpolate(inn, [0, 1], [0.6, 1])}) rotate(${interpolate(inn, [0, 1], [-6, -2])}deg)`,
      }}>
        <div style={{
          fontFamily, fontWeight: 900, fontSize: 84, lineHeight: 1.05, textAlign: "center", textTransform: "uppercase",
          color: "#000", background: ACCENT, padding: "18px 30px", borderRadius: 18,
          clipPath: `inset(0 ${100 - wipe}% 0 0 round 18px)`, boxShadow: "0 18px 40px rgba(0,0,0,0.45)",
        }}>{text}</div>
        {sub ? (
          <div style={{
            marginTop: 18, fontFamily, fontWeight: 800, fontSize: 46, color: "#fff", textAlign: "center",
            background: "rgba(0,0,0,0.7)", padding: "10px 22px", borderRadius: 12,
            opacity: interpolate(frame, [12, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          }}>{sub}</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/** Keyword callout card with emoji, slides in from the left inside the safe zone. */
export const CalloutCard: React.FC<{ c: Callout; durFrames: number }> = ({ c, durFrames }) => {
  const { frame, inn, out } = useInOut(durFrames);
  const top = c.position === "mid" ? SAFE.top + 520 : SAFE.top + 60;
  const bob = Math.sin(frame / 6) * 6;
  return (
    <AbsoluteFill>
      <div style={{
        position: "absolute", top, left: SAFE.left + 20, maxWidth: SAFE_BOX.w - 40,
        display: "flex", alignItems: "center", gap: 18, opacity: out,
        transform: `translateX(${interpolate(inn, [0, 1], [-700, 0])}px)`,
      }}>
        {c.emoji ? (
          <div style={{ fontSize: 110, transform: `translateY(${bob}px) rotate(${interpolate(inn, [0, 1], [-40, 0])}deg)` }}>{c.emoji}</div>
        ) : null}
        <div style={{
          fontFamily, fontWeight: 900, fontSize: 60, lineHeight: 1.1, textTransform: "uppercase",
          color: "#fff", background: c.color ?? ACCENT2, padding: "14px 26px", borderRadius: 16,
          WebkitTextStroke: "8px #000", paintOrder: "stroke fill", boxShadow: "0 14px 32px rgba(0,0,0,0.4)",
          border: "5px solid #000",
        }}>{c.text}</div>
      </div>
    </AbsoluteFill>
  );
};

/** End CTA, centred in the safe zone above captions. */
export const CTA: React.FC<{ text: string; sub?: string; durFrames: number }> = ({ text, sub, durFrames }) => {
  const { frame, inn, out } = useInOut(durFrames);
  const pulse = 1 + Math.sin(frame / 4) * 0.03;
  return (
    <AbsoluteFill>
      <div style={{
        position: "absolute", top: SAFE.top + 380, left: SAFE_CX - SAFE_BOX.w / 2 + 30, width: SAFE_BOX.w - 60,
        display: "flex", flexDirection: "column", alignItems: "center", gap: 20, opacity: out,
        transform: `translateY(${interpolate(inn, [0, 1], [300, 0])}px) scale(${pulse})`,
      }}>
        <div style={{
          fontFamily, fontWeight: 900, fontSize: 78, textAlign: "center", textTransform: "uppercase", color: "#000",
          background: ACCENT, padding: "22px 34px", borderRadius: 999, border: "6px solid #000",
          boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
        }}>{text}</div>
        {sub ? <div style={{ fontFamily, fontWeight: 800, fontSize: 44, color: "#fff", WebkitTextStroke: "8px #000", paintOrder: "stroke fill" }}>{sub}</div> : null}
      </div>
    </AbsoluteFill>
  );
};
