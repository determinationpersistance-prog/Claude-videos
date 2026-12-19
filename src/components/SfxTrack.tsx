import React from "react";
import { Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import type { Sfx } from "../types";

export const SfxTrack: React.FC<{ sfx: Sfx[] }> = ({ sfx }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {sfx.map((s, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(s.at * fps))} durationInFrames={fps * 2} layout="none">
          <Audio src={staticFile(`sfx/${s.name}.wav`)} volume={s.volume ?? 0.5} />
        </Sequence>
      ))}
    </>
  );
};
