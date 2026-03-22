import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
} from "remotion";
import { COLORS, FONTS, SPRING_CONFIG } from "../constants";
import { FlameIcon } from "../components/BrasaLogo";
import { useSceneTransition } from "../hooks/useSceneTransition";

const DURATION = 300;

export const Scene7CTA: React.FC = () => {
  const { opacity, frame, fps } = useSceneTransition(DURATION);

  const bgProgress = spring({
    frame,
    fps,
    config: { stiffness: 80, damping: 20 },
    durationInFrames: 60,
  });

  const flameProgress = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: SPRING_CONFIG,
    durationInFrames: 40,
  });

  const logoProgress = spring({
    frame: Math.max(0, frame - 20),
    fps,
    config: SPRING_CONFIG,
    durationInFrames: 40,
  });

  const ctaProgress = spring({
    frame: Math.max(0, frame - 45),
    fps,
    config: SPRING_CONFIG,
    durationInFrames: 40,
  });

  const tagProgress = spring({
    frame: Math.max(0, frame - 70),
    fps,
    config: SPRING_CONFIG,
    durationInFrames: 35,
  });

  const chipProgress = spring({
    frame: Math.max(0, frame - 95),
    fps,
    config: SPRING_CONFIG,
    durationInFrames: 35,
  });

  const bgOpacity = interpolate(bgProgress, [0, 1], [0, 1]);
  const flameScale = interpolate(flameProgress, [0, 1], [0.3, 1]);
  const logoY = interpolate(logoProgress, [0, 1], [50, 0]);
  const ctaY = interpolate(ctaProgress, [0, 1], [40, 0]);
  const tagY = interpolate(tagProgress, [0, 1], [30, 0]);
  const chipScale = interpolate(chipProgress, [0, 1], [0.8, 1]);

  // Pulse effect for the glow
  const pulse = Math.sin(frame * 0.08) * 0.15 + 0.85;

  return (
    <AbsoluteFill
      style={{
        opacity,
        background: COLORS.darkSurface,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 0,
      }}
    >
      {/* Background ember gradient */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: bgOpacity,
          background: `radial-gradient(ellipse 80% 60% at 50% 60%, rgba(162,56,0,0.35) 0%, rgba(255,121,64,0.1) 40%, transparent 70%)`,
        }}
      />

      {/* Top subtle line */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 2,
          background: `linear-gradient(90deg, transparent, ${COLORS.emberEnd}, transparent)`,
          opacity: bgOpacity * 0.6,
        }}
      />

      {/* Animated glow orb */}
      <div
        style={{
          position: "absolute",
          width: 600,
          height: 600,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(255,121,64,${0.18 * pulse}) 0%, transparent 65%)`,
          opacity: bgOpacity,
          pointerEvents: "none",
        }}
      />

      {/* Flame */}
      <div
        style={{
          transform: `scale(${flameScale})`,
          opacity: interpolate(flameProgress, [0, 1], [0, 1]),
          marginBottom: 24,
        }}
      >
        <FlameIcon size={140} />
      </div>

      {/* BRASA wordmark */}
      <div
        style={{
          transform: `translateY(${logoY}px)`,
          opacity: interpolate(logoProgress, [0, 1], [0, 1]),
          fontFamily: FONTS.headline,
          fontSize: 110,
          fontWeight: 900,
          letterSpacing: "-0.05em",
          lineHeight: 1,
          background: `linear-gradient(135deg, ${COLORS.emberStart} 0%, ${COLORS.emberEnd} 60%, #ffb347 100%)`,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
          marginBottom: 20,
        }}
      >
        BRASA
      </div>

      {/* CTA text */}
      <div
        style={{
          transform: `translateY(${ctaY}px)`,
          opacity: interpolate(ctaProgress, [0, 1], [0, 1]),
          fontFamily: FONTS.body,
          fontSize: 36,
          fontWeight: 600,
          color: COLORS.text,
          letterSpacing: "-0.01em",
          marginBottom: 48,
          textAlign: "center",
        }}
      >
        Disponible ahora
      </div>

      {/* Tagline */}
      <div
        style={{
          transform: `translateY(${tagY}px)`,
          opacity: interpolate(tagProgress, [0, 1], [0, 1]),
          fontFamily: FONTS.body,
          fontSize: 22,
          fontWeight: 400,
          color: COLORS.textMuted,
          letterSpacing: "0.01em",
          textAlign: "center",
          maxWidth: 700,
          lineHeight: 1.5,
          marginBottom: 60,
          padding: "0 60px",
        }}
      >
        Para los amantes del asado que quieren disfrutar sin pelear por quién debe qué
      </div>

      {/* Feature chips */}
      <div
        style={{
          transform: `scale(${chipScale})`,
          opacity: interpolate(chipProgress, [0, 1], [0, 1]),
          display: "flex",
          gap: 16,
          flexWrap: "wrap",
          justifyContent: "center",
          maxWidth: 800,
          padding: "0 40px",
        }}
      >
        {[
          { emoji: "🥩", label: "Calculadora" },
          { emoji: "÷", label: "Divisora" },
          { emoji: "📊", label: "Estadísticas" },
          { emoji: "📸", label: "Fotos" },
        ].map((chip) => (
          <div
            key={chip.label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "12px 22px",
              borderRadius: 40,
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              fontFamily: FONTS.body,
              fontSize: 18,
              fontWeight: 600,
              color: COLORS.text,
            }}
          >
            <span>{chip.emoji}</span>
            <span>{chip.label}</span>
          </div>
        ))}
      </div>

      {/* Bottom url */}
      <div
        style={{
          position: "absolute",
          bottom: 60,
          fontFamily: FONTS.body,
          fontSize: 16,
          fontWeight: 500,
          color: COLORS.textMuted,
          letterSpacing: "0.06em",
          opacity: interpolate(chipProgress, [0, 1], [0, 0.6]),
        }}
      >
        brasa.app
      </div>
    </AbsoluteFill>
  );
};
