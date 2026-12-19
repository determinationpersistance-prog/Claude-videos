import React from "react";
import { AbsoluteFill } from "remotion";
import { H, SAFE, SAFE_BOX, W } from "../safezone";

/** Preview-only guide: red = covered by app UI, green outline = safe area. */
export const SafeZoneOverlay: React.FC = () => {
  const red = "rgba(255,0,60,0.28)";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: SAFE.top, background: red }} />
      <div style={{ position: "absolute", left: 0, bottom: 0, width: W, height: SAFE.bottom, background: red }} />
      <div style={{ position: "absolute", right: 0, top: SAFE.top, width: SAFE.right, height: H - SAFE.top - SAFE.bottom, background: red }} />
      <div style={{ position: "absolute", left: 0, top: SAFE.top, width: SAFE.left, height: H - SAFE.top - SAFE.bottom, background: red }} />
      <div style={{ position: "absolute", left: SAFE_BOX.x, top: SAFE_BOX.y, width: SAFE_BOX.w, height: SAFE_BOX.h, border: "4px dashed #00ff88", boxSizing: "border-box" }} />
    </AbsoluteFill>
  );
};
