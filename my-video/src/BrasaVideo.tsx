import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { COLORS, FONTS, SCENES } from "./constants";
import { Scene1Logo } from "./scenes/Scene1Logo";
import { Scene2Story } from "./scenes/Scene2Story";
import { Scene3Inicio } from "./scenes/Scene3Inicio";
import { Scene4Calculator } from "./scenes/Scene4Calculator";
import { Scene5Divisora } from "./scenes/Scene5Divisora";
import { Scene6Stats } from "./scenes/Scene6Stats";
import { Scene7CTA } from "./scenes/Scene7CTA";

export const BrasaVideo: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.darkSurface,
        fontFamily: FONTS.body,
      }}
    >
      <Sequence from={SCENES.logo.from} durationInFrames={SCENES.logo.duration}>
        <Scene1Logo />
      </Sequence>

      <Sequence from={SCENES.story.from} durationInFrames={SCENES.story.duration}>
        <Scene2Story />
      </Sequence>

      <Sequence from={SCENES.inicio.from} durationInFrames={SCENES.inicio.duration}>
        <Scene3Inicio />
      </Sequence>

      <Sequence from={SCENES.calculator.from} durationInFrames={SCENES.calculator.duration}>
        <Scene4Calculator />
      </Sequence>

      <Sequence from={SCENES.divisora.from} durationInFrames={SCENES.divisora.duration}>
        <Scene5Divisora />
      </Sequence>

      <Sequence from={SCENES.stats.from} durationInFrames={SCENES.stats.duration}>
        <Scene6Stats />
      </Sequence>

      <Sequence from={SCENES.cta.from} durationInFrames={SCENES.cta.duration}>
        <Scene7CTA />
      </Sequence>
    </AbsoluteFill>
  );
};
