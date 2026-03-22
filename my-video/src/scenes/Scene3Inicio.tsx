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

const asados = [
  {
    numero: 42,
    lugar: "Casa de Nico",
    fecha: "15 mar 2025",
    monto: "$45.000",
    personas: 8,
    initials: [
      { i: "NC", c: "#a23800" },
      { i: "CA", c: "#7c3aed" },
      { i: "FE", c: "#0891b2" },
      { i: "LU", c: "#16a34a" },
    ],
    emphasis: true,
  },
  {
    numero: 41,
    lugar: "Jardín de Mati",
    fecha: "2 mar 2025",
    monto: "$38.000",
    personas: 6,
    initials: [
      { i: "MA", c: "#dc2626" },
      { i: "SO", c: "#d97706" },
      { i: "GU", c: "#7c3aed" },
    ],
    emphasis: false,
  },
  {
    numero: 40,
    lugar: "Lo de los primos",
    fecha: "15 feb 2025",
    monto: "$52.000",
    personas: 11,
    initials: [
      { i: "GO", c: "#0891b2" },
      { i: "VA", c: "#16a34a" },
      { i: "EM", c: "#a23800" },
    ],
    emphasis: false,
  },
];

const Avatar: React.FC<{ i: string; c: string }> = ({ i, c }) => (
  <div
    style={{
      width: 28,
      height: 28,
      borderRadius: "50%",
      background: c,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: 9,
      fontWeight: 700,
      color: "#fff",
      border: "1.5px solid rgba(255,255,255,0.15)",
      flexShrink: 0,
      fontFamily: FONTS.body,
    }}
  >
    {i}
  </div>
);

const AsadoCard: React.FC<{
  asado: (typeof asados)[0];
  progress: number;
}> = ({ asado, progress }) => {
  const opacity = interpolate(progress, [0, 1], [0, 1]);
  const translateY = interpolate(progress, [0, 1], [30, 0]);

  return (
    <div
      style={{
        opacity,
        transform: `translateY(${translateY}px)`,
        borderRadius: 20,
        padding: "14px 16px",
        background: asado.emphasis
          ? "rgba(162,56,0,0.12)"
          : "rgba(255,255,255,0.04)",
        border: asado.emphasis
          ? "1px solid rgba(162,56,0,0.35)"
          : "1px solid rgba(255,255,255,0.06)",
        marginBottom: 10,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: asado.emphasis
                ? "rgba(255,121,64,0.2)"
                : "rgba(255,255,255,0.06)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
            }}
          >
            {asado.emphasis ? "🥩" : "🔥"}
          </div>
          <div>
            <div
              style={{
                fontFamily: FONTS.headline,
                fontWeight: 700,
                fontSize: 13,
                color: COLORS.text,
                letterSpacing: "-0.01em",
              }}
            >
              #{asado.numero} · {asado.lugar}
            </div>
            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 11,
                color: COLORS.textMuted,
                marginTop: 1,
              }}
            >
              {asado.fecha}
            </div>
          </div>
        </div>
        <div
          style={{
            fontSize: 9,
            fontWeight: 700,
            fontFamily: FONTS.body,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            padding: "4px 8px",
            borderRadius: 6,
            background: asado.emphasis
              ? "rgba(255,121,64,0.2)"
              : "rgba(255,255,255,0.06)",
            color: asado.emphasis ? COLORS.accent : COLORS.textMuted,
          }}
        >
          {asado.emphasis ? "Reciente" : "Finalizado"}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 8,
          borderTop: "1px solid rgba(255,255,255,0.06)",
          paddingTop: 10,
        }}
      >
        {[
          { label: "Monto", value: asado.monto },
          { label: "Personas", value: `${asado.personas}` },
          { label: "Lugar", value: asado.lugar.split(" ")[0] },
        ].map((item) => (
          <div key={item.label}>
            <div
              style={{
                fontSize: 8,
                fontWeight: 700,
                fontFamily: FONTS.body,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: COLORS.textMuted,
                marginBottom: 2,
              }}
            >
              {item.label}
            </div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                fontFamily: FONTS.headline,
                color: COLORS.text,
              }}
            >
              {item.value}
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: "flex",
          gap: 5,
          marginTop: 10,
          borderTop: "1px solid rgba(255,255,255,0.06)",
          paddingTop: 10,
        }}
      >
        {asado.initials.map((av, i) => (
          <Avatar key={i} i={av.i} c={av.c} />
        ))}
        {asado.personas > asado.initials.length && (
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              background: "rgba(255,255,255,0.08)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 9,
              fontWeight: 700,
              color: COLORS.textMuted,
              fontFamily: FONTS.body,
            }}
          >
            +{asado.personas - asado.initials.length}
          </div>
        )}
      </div>
    </div>
  );
};

const HomeScreen: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerProgress = spring({ frame, fps, config: SPRING_CONFIG, durationInFrames: 30 });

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
          opacity: interpolate(headerProgress, [0, 1], [0, 1]),
          transform: `translateY(${interpolate(headerProgress, [0, 1], [-20, 0])}px)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <span style={{ fontSize: 20 }}>🔥</span>
          <span
            style={{
              fontFamily: FONTS.headline,
              fontWeight: 800,
              fontSize: 22,
              color: COLORS.text,
              letterSpacing: "-0.03em",
            }}
          >
            Brasa
          </span>
        </div>
        <div style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted }}>
          42 asados · 357 personas · $1.8M en carnes
        </div>
      </div>

      {/* Stats strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 8,
          padding: "14px 20px",
          opacity: interpolate(headerProgress, [0, 1], [0, 1]),
        }}
      >
        {[
          { label: "Asados", value: "42" },
          { label: "Personas", value: "357" },
          { label: "Promedio", value: "$43k" },
        ].map((s) => (
          <div
            key={s.label}
            style={{
              borderRadius: 12,
              padding: "10px 12px",
              background: "rgba(162,56,0,0.1)",
              border: "1px solid rgba(162,56,0,0.2)",
            }}
          >
            <div
              style={{
                fontFamily: FONTS.headline,
                fontWeight: 800,
                fontSize: 16,
                color: COLORS.accent,
              }}
            >
              {s.value}
            </div>
            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 9,
                color: COLORS.textMuted,
                marginTop: 1,
              }}
            >
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* Cards list */}
      <div style={{ padding: "0 20px", flex: 1, overflowY: "hidden" }}>
        {asados.map((asado, i) => {
          const cardProgress = spring({
            frame: Math.max(0, frame - 20 - i * 18),
            fps,
            config: SPRING_CONFIG,
            durationInFrames: 30,
          });
          return <AsadoCard key={asado.numero} asado={asado} progress={cardProgress} />;
        })}
      </div>
    </div>
  );
};

export const Scene3Inicio: React.FC = () => {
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
      {/* Ambient glow */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: "50%",
          transform: "translateX(-50%)",
          width: 700,
          height: 700,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(162,56,0,0.18) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      {/* Scene label */}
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
        Inicio
      </div>

      <IPhoneMockup width={PHONE_W}>
        <HomeScreen />
      </IPhoneMockup>
    </AbsoluteFill>
  );
};
