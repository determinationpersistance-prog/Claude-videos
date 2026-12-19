import React from "react";
import { AbsoluteFill, Easing, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Cut, Zoom } from "../types";

function zoomAt(t: number, zooms: Zoom[]) {
  for (const z of zooms) {
    if (t >= z.start - 0.2 && t <= z.end + 0.2) {
      const ramp = 0.18;
      return interpolate(t, [z.start - 0.2, z.start - 0.2 + ramp, z.end + 0.2 - ramp, z.end + 0.2], [1, z.scale, z.scale, 1], {
        extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic),
      });
    }
  }
  return 1;
}

/** Plays the kept source segments back-to-back, with punch-in zooms on the timeline. */
export const SourceVideo: React.FC<{ src: string; segments: Cut[]; zooms: Zoom[] }> = ({ src, segments, zooms }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scale = zoomAt(frame / fps, zooms);
  let cursor = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", transform: `scale(${scale})`, transformOrigin: "50% 38%" }}>
      {segments.map((s, i) => {
        const len = Math.round((s.end - s.start) * fps);
        const from = cursor;
        cursor += len;
        return (
          <Sequence key={i} from={from} durationInFrames={len} premountFor={fps}>
            <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(s.start * fps)}
              style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
