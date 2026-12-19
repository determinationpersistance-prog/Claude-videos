import React from "react";
import { AbsoluteFill, Easing, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Zoom } from "../types";
import { segLen, type GamingEdit } from "./types";

const inWin = (t: number, w: { start: number; end: number }) => t >= w.start && t < w.end;

function zoomAt(t: number, zooms: Zoom[]) {
  for (const z of zooms) {
    if (t >= z.start && t <= z.end) {
      const r = Math.min(0.12, (z.end - z.start) / 3);
      return interpolate(t, [z.start, z.start + r, z.end - r, z.end], [1, z.scale, z.scale, 1], {
        easing: Easing.out(Easing.cubic), extrapolateLeft: "clamp", extrapolateRight: "clamp",
      });
    }
  }
  return 1;
}

/** Deterministic pseudo-random shake. */
const jitter = (f: number, seed: number) =>
  Math.sin(f * 12.9898 + seed * 78.233) * 0.6 + Math.sin(f * 4.1 + seed) * 0.4;

export const RgbSplitDefs: React.FC<{ amount: number }> = ({ amount }) => (
  <svg width="0" height="0" style={{ position: "absolute" }}>
    <filter id="rgbsplit" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
      <feOffset in="r" dx={amount} dy={0} result="r2" />
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
      <feOffset in="gb" dx={-amount} dy={0} result="gb2" />
      <feBlend in="r2" in2="gb2" mode="screen" />
    </filter>
  </svg>
);

export const GameVideo: React.FC<{ edit: GamingEdit }> = ({ edit }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const shake = edit.shakes.find((s) => inWin(t, s));
  const amp = shake ? (shake.intensity ?? 18) * interpolate(t, [shake.start, shake.end], [1, 0.2]) : 0;
  const glitch = edit.glitches.find((g) => inWin(t, g));
  const rgb = glitch ? 10 + Math.abs(jitter(frame, 3)) * 18 : 0;
  const gx = glitch ? jitter(frame, 9) * 24 : 0;
  const scale = zoomAt(t, edit.zooms);
  const g = edit.grade ?? {};
  const blurOnZoom = scale > 1.02 && scale < 1.1 ? 2 : 0; // fake zoom-blur while punching in

  let cum = 0; // seconds; frame boundaries from cumulative time so cuts never drift off the beat
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <RgbSplitDefs amount={rgb} />
      <AbsoluteFill
        style={{
          transform: `translate(${jitter(frame, 1) * amp + gx}px, ${jitter(frame, 2) * amp}px) scale(${scale})`,
          filter: [
            `contrast(${g.contrast ?? 1.15}) saturate(${g.saturate ?? 1.3}) brightness(${g.brightness ?? 1.02})`,
            blurOnZoom ? `blur(${blurOnZoom}px)` : "",
            rgb ? "url(#rgbsplit)" : "",
          ].join(" "),
        }}
      >
        {edit.segments.map((s, i) => {
          const from = Math.round(cum * fps);
          cum += segLen(s);
          const len = Math.round(cum * fps) - from;
          const rate = s.rate ?? 1;
          const common = { src: staticFile(edit.src), trimBefore: Math.round(s.start * fps), playbackRate: rate };
          return (
            <Sequence key={i} from={from} durationInFrames={len} premountFor={fps}>
              {s.layout === "fit" ? (
                <AbsoluteFill>
                  <OffthreadVideo {...common} muted style={{ width: "100%", height: "100%", objectFit: "cover", filter: "blur(28px) brightness(0.55)", transform: "scale(1.15)" }} />
                  <AbsoluteFill style={{ justifyContent: "center" }}>
                    <OffthreadVideo {...common} volume={s.volume ?? edit.gameVolume ?? 1} style={{ width: "100%", objectFit: "contain" }} />
                  </AbsoluteFill>
                </AbsoluteFill>
              ) : (
                <OffthreadVideo {...common} volume={s.volume ?? edit.gameVolume ?? 1}
                  style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${s.focusX ?? 50}% 50%` }} />
              )}
            </Sequence>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
