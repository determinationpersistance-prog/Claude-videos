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

const POSTER2: PosterProps = {
  name: "AKIMILAKUX", tagline: "MALAYSIA \u2022 JOHOR",
  stats: [{ label: "MATCHES", value: "4363" }, { label: "LIKES", value: "2009" }, { label: "HIGHEST", value: "\u2605 28" }],
  showSafeZone: false, heroSrc: "poster/hero2_full.png", heroHeight: 1500, heroRight: -250, heroBottom: 250, heroFade: true, cardWidth: 900, heroMaskX: 60,
  theme: { glow: "255,120,220", glow2: "170,40,255", bolt: "#b48cff", boltCore: "#f6f0ff", text: "#ffc46b", card: "90,160,255" },
  vignette: 0.9,
};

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
    <Composition id="Poster2" component={Poster} width={1080} height={1920} fps={30} durationInFrames={1}
      defaultProps={POSTER2 satisfies PosterProps} />
    <Composition id="Poster2Motion" component={Poster} width={1080} height={1920} fps={30} durationInFrames={240}
      defaultProps={POSTER2 satisfies PosterProps} />
  </>
);
