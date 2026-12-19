import React from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useVideoConfig } from "remotion";
import { CTA } from "../components/Graphics";
import { SafeZoneOverlay } from "../components/SafeZoneOverlay";
import { SfxTrack } from "../components/SfxTrack";
import { SAFE } from "../safezone";
import { GameVideo } from "./GameVideo";
import { Flash, GlitchTitle, Vignette } from "./Overlays";
import type { GamingEdit } from "./types";

export type GamingProps = { edit: GamingEdit; showSafeZone: boolean };

export const Gaming: React.FC<GamingProps> = ({ edit, showSafeZone }) => {
  const { fps } = useVideoConfig();
  const F = (s: number) => Math.round(s * fps);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <GameVideo edit={edit} />
      <Vignette />
      {edit.hook ? (
        <Sequence from={F(edit.hook.start)} durationInFrames={F(edit.hook.end - edit.hook.start)}>
          <GlitchTitle text={edit.hook.text} sub={edit.hookSub} durFrames={F(edit.hook.end - edit.hook.start)} size={130} top={SAFE.top + 10} color="#FFD60A" />
        </Sequence>
      ) : null}
      {edit.texts.map((tx, i) => (
        <Sequence key={i} from={F(tx.start)} durationInFrames={F(tx.end - tx.start)}>
          <GlitchTitle text={tx.text} sub={tx.sub} color={tx.color} top={tx.top} size={tx.size} durFrames={F(tx.end - tx.start)} />
        </Sequence>
      ))}
      {edit.flashes.map((f, i) => (
        <Sequence key={i} from={F(f)} durationInFrames={6}><Flash /></Sequence>
      ))}
      {edit.cta ? (
        <Sequence from={F(edit.cta.start)} durationInFrames={F(edit.cta.end - edit.cta.start)}>
          <CTA text={edit.cta.text} sub={edit.cta.sub} durFrames={F(edit.cta.end - edit.cta.start)} />
        </Sequence>
      ) : null}
      {edit.music ? (
        <Audio src={staticFile(edit.music.src)} trimBefore={F(edit.music.start ?? 0)}
          volume={(f) => {
            const v = edit.music!.volume ?? 0.6; const fo = edit.music!.fadeOut;
            return fo ? v * interpolate(f, [F(fo), F(fo) + 20], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : v;
          }} />
      ) : null}
      <SfxTrack sfx={edit.sfx} />
      {showSafeZone ? <SafeZoneOverlay /> : null}
    </AbsoluteFill>
  );
};
