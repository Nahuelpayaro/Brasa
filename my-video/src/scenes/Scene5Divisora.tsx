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

const pagos = [
  { nombre: "Nico", monto: 20000, color: "#a23800" },
  { nombre: "Caro", monto: 8000, color: "#7c3aed" },
  { nombre: "Fede", monto: 5000, color: "#0891b2" },
  { nombre: "Lu", monto: 0, color: "#16a34a" },
  { nombre: "Sofi", monto: 3000, color: "#d97706" },
];

const TOTAL = pagos.reduce((s, p) => s + p.monto, 0);
const SHARE = Math.round(TOTAL / pagos.length);

const deudas = [
  { de: "Lu", para: "Nico", monto: "$7.200" },
  { de: "Fede", para: "Nico", monto: "$2.200" },
  { de: "Caro", para: "Nico", monto: "$3.400" },
];

const DivisoraScreen: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerP = spring({ frame, fps, config: SPRING_CONFIG, durationInFrames: 25 });
  const summaryP = spring({ frame: Math.max(0, frame - 80), fps, config: SPRING_CONFIG, durationInFrames: 30 });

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
            ÷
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
              Divisora
            </div>
            <div style={{ fontFamily: FONTS.body, fontSize: 10, color: COLORS.textMuted }}>
              Asado #42 · {pagos.length} personas
            </div>
          </div>
        </div>
      </div>

      {/* Pagos list */}
      <div style={{ padding: "14px 20px 10px" }}>
        <div
          style={{
            fontFamily: FONTS.body,
            fontSize: 10,
            color: COLORS.textMuted,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            marginBottom: 8,
          }}
        >
          ¿Quién puso cuánto?
        </div>
        {pagos.map((p, i) => {
          const pProgress = spring({
            frame: Math.max(0, frame - 10 - i * 14),
            fps,
            config: SPRING_CONFIG,
            durationInFrames: 25,
          });
          const opacity = interpolate(pProgress, [0, 1], [0, 1]);
          const tx = interpolate(pProgress, [0, 1], [-25, 0]);
          const barW = TOTAL > 0 ? (p.monto / TOTAL) * 100 : 0;
          const barProgress = interpolate(pProgress, [0, 1], [0, barW]);

          return (
            <div
              key={p.nombre}
              style={{
                opacity,
                transform: `translateX(${tx}px)`,
                marginBottom: 8,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 4,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      background: p.color,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 9,
                      fontWeight: 700,
                      color: "#fff",
                      fontFamily: FONTS.body,
                    }}
                  >
                    {p.nombre.slice(0, 2).toUpperCase()}
                  </div>
                  <span
                    style={{
                      fontFamily: FONTS.body,
                      fontSize: 12,
                      fontWeight: 600,
                      color: COLORS.text,
                    }}
                  >
                    {p.nombre}
                  </span>
                </div>
                <span
                  style={{
                    fontFamily: FONTS.headline,
                    fontSize: 13,
                    fontWeight: 700,
                    color: p.monto > 0 ? COLORS.text : COLORS.textMuted,
                  }}
                >
                  {p.monto > 0 ? `$${p.monto.toLocaleString("es-AR")}` : "—"}
                </span>
              </div>
              <div
                style={{
                  height: 4,
                  borderRadius: 2,
                  background: "rgba(255,255,255,0.06)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${barProgress}%`,
                    background: p.color,
                    borderRadius: 2,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary */}
      <div
        style={{
          margin: "0 20px 12px",
          borderRadius: 14,
          padding: "10px 14px",
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(255,255,255,0.07)",
          opacity: interpolate(summaryP, [0, 1], [0, 1]),
          transform: `translateY(${interpolate(summaryP, [0, 1], [15, 0])}px)`,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted }}>
            Total gastado
          </span>
          <span style={{ fontFamily: FONTS.headline, fontSize: 14, fontWeight: 700, color: COLORS.text }}>
            ${TOTAL.toLocaleString("es-AR")}
          </span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
          <span style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted }}>
            Cada uno debería haber puesto
          </span>
          <span
            style={{
              fontFamily: FONTS.headline,
              fontSize: 14,
              fontWeight: 700,
              color: COLORS.accent,
            }}
          >
            ${SHARE.toLocaleString("es-AR")}
          </span>
        </div>
      </div>

      {/* Deudas */}
      <div style={{ padding: "0 20px" }}>
        <div
          style={{
            fontFamily: FONTS.body,
            fontSize: 10,
            color: COLORS.textMuted,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            marginBottom: 8,
          }}
        >
          Resultado
        </div>
        {deudas.map((d, i) => {
          const dP = spring({
            frame: Math.max(0, frame - 90 - i * 16),
            fps,
            config: SPRING_CONFIG,
            durationInFrames: 25,
          });
          return (
            <div
              key={i}
              style={{
                opacity: interpolate(dP, [0, 1], [0, 1]),
                transform: `translateX(${interpolate(dP, [0, 1], [30, 0])}px)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                borderRadius: 12,
                background: "rgba(34,197,94,0.08)",
                border: "1px solid rgba(34,197,94,0.15)",
                marginBottom: 8,
              }}
            >
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 12,
                  color: COLORS.text,
                  fontWeight: 500,
                }}
              >
                <span style={{ fontWeight: 700 }}>{d.de}</span>
                <span style={{ color: COLORS.textMuted }}> le paga a </span>
                <span style={{ fontWeight: 700 }}>{d.para}</span>
              </div>
              <span
                style={{
                  fontFamily: FONTS.headline,
                  fontSize: 14,
                  fontWeight: 800,
                  color: COLORS.green,
                }}
              >
                {d.monto}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const Scene5Divisora: React.FC = () => {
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
          bottom: "20%",
          left: "50%",
          transform: "translateX(-50%)",
          width: 500,
          height: 500,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(34,197,94,0.1) 0%, transparent 70%)",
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
        Divisora
      </div>

      <IPhoneMockup width={PHONE_W}>
        <DivisoraScreen />
      </IPhoneMockup>
    </AbsoluteFill>
  );
};
