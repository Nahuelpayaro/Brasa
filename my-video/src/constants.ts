export const COLORS = {
  primary: "#a23800",
  emberStart: "#a23800",
  emberEnd: "#ff7940",
  surface: "#faf5f2",
  darkSurface: "#0e0e0e",
  card: "#1c1c1c",
  cardBorder: "rgba(255,255,255,0.07)",
  text: "#faf5f2",
  textMuted: "#8a8a8a",
  accent: "#ff7940",
  green: "#22c55e",
  blue: "#60a5fa",
};

export const FONTS = {
  headline: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
  body: "'Manrope', -apple-system, BlinkMacSystemFont, sans-serif",
};

export const SPRING_CONFIG = { stiffness: 300, damping: 30 };

// Scene frame ranges (absolute)
export const SCENES = {
  logo:       { from: 0,    duration: 90 },   // 0–3s
  story:      { from: 90,   duration: 210 },  // 3–10s
  inicio:     { from: 300,  duration: 300 },  // 10–20s
  calculator: { from: 600,  duration: 300 },  // 20–30s
  divisora:   { from: 900,  duration: 300 },  // 30–40s
  stats:      { from: 1200, duration: 300 },  // 40–50s
  cta:        { from: 1500, duration: 300 },  // 50–60s
};
