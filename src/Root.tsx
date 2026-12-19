import React from "react";
import { Composition } from "remotion";
import { Main, type MainProps } from "./Main";
import edit from "./edit.json";
import type { EditData } from "./types";
import { Gaming, type GamingProps } from "./gaming/Gaming";
import gaming from "./gaming/gaming.json";
import { Poster, type PosterProps } from "./poster/Poster";
import { totalDuration, type GamingEdit } from "./gaming/types";

const data = edit as EditData;
const g = gaming as GamingEdit;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Main" component={Main} width={1080} height={1920} fps={data.fps}
      durationInFrames={Math.max(1, Math.round(data.duration * data.fps))}
      defaultProps={{ edit: data, showSafeZone: false } satisfies MainProps} />
    <Composition id="Gaming" component={Gaming} width={g.width ?? 1080} height={g.height ?? 1920} fps={g.fps}
      durationInFrames={Math.max(1, Math.round(totalDuration(g) * g.fps))}
      defaultProps={{ edit: g, showSafeZone: false } satisfies GamingProps} />
    <Composition id="Poster" component={Poster} width={1080} height={1920} fps={30} durationInFrames={1}
      defaultProps={{ name: "AKIMILAKUX", tagline: "MALAYSIA • JOHOR", stats: [{ label: "MATCHES", value: "4363" }, { label: "LIKES", value: "2009" }, { label: "HIGHEST", value: "★ 28" }], showSafeZone: false } satisfies PosterProps} />
    <Composition id="PosterMotion" component={Poster} width={1080} height={1920} fps={30} durationInFrames={240}
      defaultProps={{ name: "AKIMILAKUX", tagline: "MALAYSIA • JOHOR", stats: [{ label: "MATCHES", value: "4363" }, { label: "LIKES", value: "2009" }, { label: "HIGHEST", value: "★ 28" }], showSafeZone: false } satisfies PosterProps} />
  </>
);
