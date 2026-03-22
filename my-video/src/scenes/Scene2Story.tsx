import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
} from "remotion";
import { COLORS, FONTS, SPRING_CONFIG } from "../constants";
import { useSceneTransition } from "../hooks/useSceneTransition";

const DURATION = 210;

const lines = [
  { text: "Empezó como ayuda", delay: 0 },
  { text: "para un amigo.", delay: 18 },
  { text: "Hoy es el asistente", delay: 55 },
  { text: "perfecto para cada asado.", delay: 73 },
];

const WordLine: React.FC<{
  text: string;
  delay: number;
  frame: number;
  fps: number;
  isAccent?: boolean;
}> = ({ text, delay, frame, fps, isAccent = false }) => {
  const words = text.split(" ");

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3em", justifyContent: "center" }}>
      {words.map((word, wi) => {
        const wordDelay = delay + wi * 6;
        const progress = spring({
          frame: Math.max(0, frame - wordDelay),
          fps,
          config: SPRING_CONFIG,
          durationInFrames: 30,
        });
        const opacity = interpolate(progress, [0, 1], [0, 1]);
        const translateY = interpolate(progress, [0, 1], [40, 0]);

        return (
          <span
            key={wi}
            style={{
              display: "inline-block",
              opacity,
              transform: `translateY(${translateY}px)`,
              fontFamily: FONTS.headline,
              fontWeight: 800,
              fontSize: 72,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              color: isAccent
                ? COLORS.accent
                : COLORS.text,
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

export const Scene2Story: React.FC = () => {
  const { opacity, translateY, frame, fps } = useSceneTransition(DURATION);

  // Second block appears after a pause
  const block2Visible = frame > 50;

  return (
    <AbsoluteFill
      style={{
        background: COLORS.darkSurface,
        opacity,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "80px",
        gap: 8,
        transform: `translateY(${translateY}px)`,
      }}
    >
      {/* Ambient ember gradient at bottom */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 600,
          background:
            "linear-gradient(to top, rgba(162,56,0,0.15) 0%, transparent 100%)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* First line group */}
        <WordLine text={lines[0].text} delay={lines[0].delay} frame={frame} fps={fps} />
        <WordLine text={lines[1].text} delay={lines[1].delay} frame={frame} fps={fps} isAccent />

        {/* Spacer */}
        <div style={{ height: 48 }} />

        {/* Second line group */}
        <div style={{ opacity: block2Visible ? 1 : 0 }}>
          <WordLine text={lines[2].text} delay={lines[2].delay} frame={frame} fps={fps} />
          <WordLine text={lines[3].text} delay={lines[3].delay} frame={frame} fps={fps} isAccent />
        </div>
      </div>
    </AbsoluteFill>
  );
};
