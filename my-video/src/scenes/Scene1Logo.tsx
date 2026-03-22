import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, SPRING_CONFIG } from "../constants";
import { FlameIcon } from "../components/BrasaLogo";

export const Scene1Logo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const fadeIn = interpolate(frame, [0, 25], [0, 1], { extrapolateRight: "clamp" });

  const logoProgress = spring({
    frame,
    fps,
    config: SPRING_CONFIG,
    durationInFrames: 40,
  });

  const glowProgress = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { stiffness: 120, damping: 20 },
    durationInFrames: 50,
  });

  const subtitleProgress = spring({
    frame: Math.max(0, frame - 20),
    fps,
    config: SPRING_CONFIG,
    durationInFrames: 40,
  });

  const scale = interpolate(logoProgress, [0, 1], [0.7, 1]);
  const glowSize = interpolate(glowProgress, [0, 1], [0, 500]);
  const subtitleY = interpolate(subtitleProgress, [0, 1], [30, 0]);

  return (
    <AbsoluteFill
      style={{
        background: COLORS.darkSurface,
        opacity: fadeIn,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 32,
      }}
    >
      {/* Radial ember glow */}
      <div
        style={{
          position: "absolute",
          width: glowSize,
          height: glowSize,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(255,121,64,0.25) 0%, rgba(162,56,0,0.15) 40%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      {/* Logo */}
      <div
        style={{
          transform: `scale(${scale})`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 24,
        }}
      >
        <FlameIcon size={120} />
        <div
          style={{
            fontFamily: FONTS.headline,
            fontSize: 96,
            fontWeight: 900,
            letterSpacing: "-0.04em",
            lineHeight: 1,
            background: `linear-gradient(135deg, ${COLORS.emberStart} 0%, ${COLORS.emberEnd} 100%)`,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          BRASA
        </div>
      </div>

      {/* Subtitle */}
      <div
        style={{
          fontFamily: FONTS.body,
          fontSize: 28,
          fontWeight: 500,
          color: COLORS.textMuted,
          letterSpacing: "0.02em",
          transform: `translateY(${subtitleY}px)`,
          opacity: interpolate(subtitleProgress, [0, 1], [0, 1]),
        }}
      >
        El asistente perfecto para cada asado
      </div>
    </AbsoluteFill>
  );
};
