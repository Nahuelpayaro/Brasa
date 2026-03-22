import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONTS, SPRING_CONFIG } from "../constants";
import { IPhoneMockup } from "../components/IPhoneMockup";
import { useSceneTransition } from "../hooks/useSceneTransition";

const DURATION = 300;
const PHONE_W = 540;

const items = [
  { nombre: "Carne y achuras", monto: "$18.000", emoji: "🥩" },
  { nombre: "Carbón y leña", monto: "$3.500", emoji: "🪵" },
  { nombre: "Bebidas", monto: "$8.000", emoji: "🍺" },
  { nombre: "Pan y guarniciones", monto: "$4.000", emoji: "🥖" },
  { nombre: "Extras varios", monto: "$2.500", emoji: "🧂" },
];

const TOTAL = 36000;
const PERSONAS = 8;
const POR_PERSONA = Math.round(TOTAL / PERSONAS);

const CalcItem: React.FC<{
  item: (typeof items)[0];
  progress: number;
}> = ({ item, progress }) => {
  const opacity = interpolate(progress, [0, 1], [0, 1]);
  const translateX = interpolate(progress, [0, 1], [-30, 0]);

  return (
    <div
      style={{
        opacity,
        transform: `translateX(${translateX}px)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "11px 0",
        borderBottom: "1px solid rgba(255,255,255,0.05)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 18 }}>{item.emoji}</span>
        <span
          style={{
            fontFamily: FONTS.body,
            fontSize: 13,
            fontWeight: 500,
            color: COLORS.text,
          }}
        >
          {item.nombre}
        </span>
      </div>
      <span
        style={{
          fontFamily: FONTS.headline,
          fontSize: 13,
          fontWeight: 700,
          color: COLORS.text,
        }}
      >
        {item.monto}
      </span>
    </div>
  );
};

const CalculatorScreen: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerP = spring({ frame, fps, config: SPRING_CONFIG, durationInFrames: 25 });
  const totalP = spring({ frame: Math.max(0, frame - 90), fps, config: SPRING_CONFIG, durationInFrames: 30 });
  const personaP = spring({ frame: Math.max(0, frame - 110), fps, config: SPRING_CONFIG, durationInFrames: 30 });

  const personasProgress = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: SPRING_CONFIG,
    durationInFrames: 25,
  });

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: COLORS.darkSurface,
        paddingTop: 64,
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "0 20px 16px",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          opacity: interpolate(headerP, [0, 1], [0, 1]),
          transform: `translateY(${interpolate(headerP, [0, 1], [-20, 0])}px)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: `linear-gradient(135deg, ${COLORS.emberStart}, ${COLORS.emberEnd})`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
            }}
          >
            🧮
          </div>
          <div>
            <div
              style={{
                fontFamily: FONTS.headline,
                fontWeight: 800,
                fontSize: 18,
                color: COLORS.text,
                letterSpacing: "-0.02em",
              }}
            >
              Calculadora
            </div>
            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 10,
                color: COLORS.textMuted,
              }}
            >
              Asado #42 · Casa de Nico
            </div>
          </div>
        </div>
      </div>

      {/* Personas selector */}
      <div
        style={{
          padding: "14px 20px",
          opacity: interpolate(personasProgress, [0, 1], [0, 1]),
          transform: `translateY(${interpolate(personasProgress, [0, 1], [10, 0])}px)`,
        }}
      >
        <div
          style={{
            borderRadius: 14,
            padding: "12px 16px",
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.07)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 10,
                color: COLORS.textMuted,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                marginBottom: 2,
              }}
            >
              Personas
            </div>
            <div
              style={{
                fontFamily: FONTS.headline,
                fontWeight: 800,
                fontSize: 28,
                color: COLORS.accent,
              }}
            >
              {PERSONAS}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              gap: 8,
            }}
          >
            {["−", "+"].map((btn) => (
              <div
                key={btn}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: "rgba(255,121,64,0.15)",
                  border: "1px solid rgba(255,121,64,0.25)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 20,
                  color: COLORS.accent,
                  fontWeight: 700,
                  fontFamily: FONTS.headline,
                }}
              >
                {btn}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Items */}
      <div style={{ padding: "0 20px", flex: 1 }}>
        <div
          style={{
            fontFamily: FONTS.body,
            fontSize: 10,
            color: COLORS.textMuted,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            marginBottom: 4,
          }}
        >
          Gastos del asado
        </div>
        {items.map((item, i) => {
          const p = spring({
            frame: Math.max(0, frame - 15 - i * 14),
            fps,
            config: SPRING_CONFIG,
            durationInFrames: 25,
          });
          return <CalcItem key={item.nombre} item={item} progress={p} />;
        })}
      </div>

      {/* Total */}
      <div
        style={{
          margin: "0 20px 14px",
          borderRadius: 16,
          padding: "14px 18px",
          background: `linear-gradient(135deg, ${COLORS.emberStart}22, ${COLORS.emberEnd}22)`,
          border: `1px solid ${COLORS.primary}44`,
          opacity: interpolate(totalP, [0, 1], [0, 1]),
          transform: `translateY(${interpolate(totalP, [0, 1], [20, 0])}px)`,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 8,
          }}
        >
          <span style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted }}>
            Total del asado
          </span>
          <span
            style={{
              fontFamily: FONTS.headline,
              fontWeight: 800,
              fontSize: 20,
              color: COLORS.text,
            }}
          >
            ${TOTAL.toLocaleString("es-AR")}
          </span>
        </div>

        <div
          style={{
            opacity: interpolate(personaP, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(personaP, [0, 1], [10, 0])}px)`,
            borderTop: "1px solid rgba(255,255,255,0.08)",
            paddingTop: 8,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted }}>
            Por persona
          </span>
          <span
            style={{
              fontFamily: FONTS.headline,
              fontWeight: 800,
              fontSize: 24,
              background: `linear-gradient(135deg, ${COLORS.emberStart}, ${COLORS.emberEnd})`,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            ${POR_PERSONA.toLocaleString("es-AR")}
          </span>
        </div>
      </div>
    </div>
  );
};

export const Scene4Calculator: React.FC = () => {
  const { opacity, translateY } = useSceneTransition(DURATION);

  return (
    <AbsoluteFill
      style={{
        background: "#080808",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        opacity,
        transform: `translateY(${translateY}px)`,
        gap: 40,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: "30%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 600,
          height: 600,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(255,121,64,0.12) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          fontFamily: FONTS.headline,
          fontSize: 24,
          fontWeight: 700,
          color: COLORS.accent,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
        }}
      >
        Calculadora
      </div>

      <IPhoneMockup width={PHONE_W}>
        <CalculatorScreen />
      </IPhoneMockup>
    </AbsoluteFill>
  );
};
