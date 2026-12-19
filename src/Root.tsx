import React from "react";
import { Composition } from "remotion";
import { Main, type MainProps } from "./Main";
import edit from "./edit.json";
import type { EditData } from "./types";

const data = edit as EditData;

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Main"
    component={Main}
    width={1080}
    height={1920}
    fps={data.fps}
    durationInFrames={Math.max(1, Math.round(data.duration * data.fps))}
    defaultProps={{ edit: data, showSafeZone: false } satisfies MainProps}
  />
);
