import React from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import { Captions } from "./components/Captions";
import { CalloutCard, CTA, Hook } from "./components/Graphics";
import { SafeZoneOverlay } from "./components/SafeZoneOverlay";
import { SfxTrack } from "./components/SfxTrack";
import { SourceVideo } from "./components/SourceVideo";
import type { EditData } from "./types";

export type MainProps = { edit: EditData; showSafeZone: boolean };

export const Main: React.FC<MainProps> = ({ edit, showSafeZone }) => {
  const { fps } = useVideoConfig();
  const F = (s: number) => Math.round(s * fps);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <SourceVideo src={edit.src} segments={edit.segments} zooms={edit.zooms} />
      {/* soft bottom gradient keeps captions legible on busy backgrounds */}
      <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0) 55%, rgba(0,0,0,0.35) 100%)" }} />
      {edit.hook ? (
        <Sequence from={F(edit.hook.start)} durationInFrames={F(edit.hook.end - edit.hook.start)}>
          <Hook text={edit.hook.text} sub={edit.hook.sub} durFrames={F(edit.hook.end - edit.hook.start)} />
        </Sequence>
      ) : null}
      {edit.callouts.map((c, i) => (
        <Sequence key={i} from={F(c.start)} durationInFrames={F(c.end - c.start)}>
          <CalloutCard c={c} durFrames={F(c.end - c.start)} />
        </Sequence>
      ))}
      {edit.cta ? (
        <Sequence from={F(edit.cta.start)} durationInFrames={F(edit.cta.end - edit.cta.start)}>
          <CTA text={edit.cta.text} sub={edit.cta.sub} durFrames={F(edit.cta.end - edit.cta.start)} />
        </Sequence>
      ) : null}
      <Captions words={edit.words} highlight={edit.highlightWords} />
      <SfxTrack sfx={edit.sfx} />
      {showSafeZone ? <SafeZoneOverlay /> : null}
    </AbsoluteFill>
  );
};
