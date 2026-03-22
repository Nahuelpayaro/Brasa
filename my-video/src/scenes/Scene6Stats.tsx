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

const meses = [
  { label: "Sep", asados: 2, monto: 72000 },
  { label: "Oct", asados: 3, monto: 118000 },
  { label: "Nov", asados: 4, monto: 165000 },
  { label: "Dic", asados: 6, monto: 252000 },
  { label: "Ene", asados: 3, monto: 128000 },
  { label: "Feb", asados: 4, monto: 172000 },
  { label: "Mar", asados: 5, monto: 210000 },
];

const MAX_MONTO = Math.max(...meses.map((m) => m.monto));
const MAX_ASADOS = Math.max(...meses.map((m) => m.asados));

const metrics = [
  { label: "Total asados", value: "42", emoji: "🔥" },
  { label: "Personas totales", value: "357", emoji: "👥" },
  { label: "Promedio por asado", value: "$43.200", emoji: "💰" },
  { label: "Récord de personas", value: "18", emoji: "🏆" },
];

const StatsScreen: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerP = spring({ frame, fps, config: SPRING_CONFIG, durationInFrames: 25 });
  const barsDelay = 20;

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
          padding: "0 20px 14px",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          opacity: interpolate(headerP, [0, 1], [0, 1]),
          transform: `translateY(${interpolate(headerP, [0, 1], [-20, 0])}px)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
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
            📊
          </div>
          <div>
            <div
              style={{
                fontFamily: FONTS.headline,
                fontWeight: 800,
                fontSize: 18,
                color: COLORS.text,
              }}
            >
              Estadísticas
            </div>
            <div style={{ fontFamily: FONTS.body, fontSize: 10, color: COLORS.textMuted }}>
              Últimos 7 meses
            </div>
          </div>
        </div>
      </div>

      {/* Metrics grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 8,
          padding: "14px 20px 10px",
        }}
      >
        {metrics.map((m, i) => {
          const mP = spring({
            frame: Math.max(0, frame - 8 - i * 10),
            fps,
            config: SPRING_CONFIG,
            durationInFrames: 25,
          });
          return (
            <div
              key={m.label}
              style={{
                opacity: interpolate(mP, [0, 1], [0, 1]),
                transform: `scale(${interpolate(mP, [0, 1], [0.8, 1])})`,
                borderRadius: 14,
                padding: "12px 14px",
                background: "rgba(162,56,0,0.1)",
                border: "1px solid rgba(162,56,0,0.2)",
              }}
            >
              <div style={{ fontSize: 20, marginBottom: 4 }}>{m.emoji}</div>
              <div
                style={{
                  fontFamily: FONTS.headline,
                  fontWeight: 800,
                  fontSize: 18,
                  color: COLORS.accent,
                  letterSpacing: "-0.02em",
                }}
              >
                {m.value}
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 9,
                  color: COLORS.textMuted,
                  marginTop: 2,
                }}
              >
                {m.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bar chart */}
      <div style={{ padding: "4px 20px 0", flex: 1 }}>
        <div
          style={{
            fontFamily: FONTS.body,
            fontSize: 10,
            color: COLORS.textMuted,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            marginBottom: 12,
          }}
        >
          Asados por mes
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 8,
            height: 130,
          }}
        >
          {meses.map((mes, i) => {
            const barP = spring({
              frame: Math.max(0, frame - barsDelay - i * 12),
              fps,
              config: { stiffness: 200, damping: 25 },
              durationInFrames: 35,
            });

            const barHeight = interpolate(
              barP,
              [0, 1],
              [0, (mes.asados / MAX_ASADOS) * 110]
            );

            const isMax = mes.asados === MAX_ASADOS;

            return (
              <div
                key={mes.label}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <div
                  style={{
                    fontFamily: FONTS.headline,
                    fontSize: 10,
                    fontWeight: 700,
                    color: isMax ? COLORS.accent : COLORS.textMuted,
                    opacity: interpolate(barP, [0, 0.5], [0, 1]),
                  }}
                >
                  {mes.asados}
                </div>
                <div
                  style={{
                    width: "100%",
                    height: barHeight,
                    borderRadius: "4px 4px 2px 2px",
                    background: isMax
                      ? `linear-gradient(to top, ${COLORS.emberStart}, ${COLORS.emberEnd})`
                      : "rgba(255,121,64,0.35)",
                    minHeight: 4,
                    boxShadow: isMax
                      ? `0 0 12px rgba(255,121,64,0.4)`
                      : "none",
                  }}
                />
                <div
                  style={{
                    fontFamily: FONTS.body,
                    fontSize: 9,
                    color: isMax ? COLORS.accent : COLORS.textMuted,
                    fontWeight: isMax ? 700 : 400,
                  }}
                >
                  {mes.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Monto chart */}
      <div style={{ padding: "10px 20px 16px" }}>
        <div
          style={{
            fontFamily: FONTS.body,
            fontSize: 10,
            color: COLORS.textMuted,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            marginBottom: 12,
          }}
        >
          Gasto mensual
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 60 }}>
          {meses.map((mes, i) => {
            const bP = spring({
              frame: Math.max(0, frame - barsDelay - 30 - i * 12),
              fps,
              config: { stiffness: 200, damping: 25 },
              durationInFrames: 35,
            });
            const bH = interpolate(bP, [0, 1], [0, (mes.monto / MAX_MONTO) * 50]);
            return (
              <div
                key={mes.label}
                style={{
                  flex: 1,
                  height: bH,
                  borderRadius: "3px 3px 1px 1px",
                  background: "rgba(96,165,250,0.4)",
                  minHeight: 2,
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const Scene6Stats: React.FC = () => {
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
          top: "20%",
          right: "10%",
          width: 400,
          height: 400,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(96,165,250,0.08) 0%, transparent 70%)",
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
        Estadísticas
      </div>

      <IPhoneMockup width={PHONE_W}>
        <StatsScreen />
      </IPhoneMockup>
    </AbsoluteFill>
  );
};
