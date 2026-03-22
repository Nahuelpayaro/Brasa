import React from "react";
import { COLORS, FONTS } from "../constants";

interface BrasaLogoProps {
  size?: number;
  color?: string;
  showFlame?: boolean;
}

export const FlameIcon: React.FC<{ size?: number }> = ({ size = 48 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <radialGradient id="flameGlow" cx="50%" cy="80%" r="60%">
        <stop offset="0%" stopColor="#ff7940" stopOpacity="0.4" />
        <stop offset="100%" stopColor="#a23800" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="flameFill" x1="24" y1="48" x2="24" y2="4" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#a23800" />
        <stop offset="50%" stopColor="#ff7940" />
        <stop offset="100%" stopColor="#ffb347" />
      </linearGradient>
      <linearGradient id="innerFlame" x1="24" y1="44" x2="24" y2="20" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ff7940" />
        <stop offset="100%" stopColor="#ffecb3" />
      </linearGradient>
    </defs>
    {/* Glow */}
    <ellipse cx="24" cy="42" rx="18" ry="6" fill="url(#flameGlow)" />
    {/* Main flame */}
    <path
      d="M24 4 C24 4 30 12 28 20 C32 16 34 10 32 4 C38 10 42 18 40 28 C39 34 35 38 32 40 C34 36 33 30 30 28 C31 34 28 40 24 44 C20 40 17 34 18 28 C15 30 14 36 16 40 C13 38 9 34 8 28 C6 18 10 10 16 4 C14 10 16 16 20 20 C18 12 24 4 24 4Z"
      fill="url(#flameFill)"
    />
    {/* Inner flame */}
    <path
      d="M24 20 C24 20 27 26 25.5 31 C27.5 29 28 25 27 21 C30 25 30 31 28 35 C26.5 37.5 24 40 24 40 C24 40 21.5 37.5 20 35 C18 31 18 25 21 21 C20 25 20.5 29 22.5 31 C21 26 24 20 24 20Z"
      fill="url(#innerFlame)"
      opacity="0.9"
    />
  </svg>
);

export const BrasaLogo: React.FC<BrasaLogoProps> = ({
  size = 48,
  color = COLORS.text,
  showFlame = true,
}) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: size * 0.3,
      fontFamily: FONTS.headline,
    }}
  >
    {showFlame && <FlameIcon size={size} />}
    <span
      style={{
        fontSize: size,
        fontWeight: 800,
        color,
        letterSpacing: "-0.03em",
        lineHeight: 1,
      }}
    >
      Brasa
    </span>
  </div>
);
