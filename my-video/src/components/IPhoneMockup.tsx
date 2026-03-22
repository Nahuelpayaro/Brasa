import React from "react";

interface IPhoneMockupProps {
  children: React.ReactNode;
  width?: number;
}

export const IPhoneMockup: React.FC<IPhoneMockupProps> = ({
  children,
  width = 560,
}) => {
  const height = Math.round(width * 2.165); // iPhone 14 ratio
  const radius = Math.round(width * 0.125);
  const innerRadius = radius - 6;
  const bezel = 12;

  return (
    <div
      style={{
        width,
        height,
        position: "relative",
        borderRadius: radius,
        background: "linear-gradient(145deg, #2a2a2a 0%, #1a1a1a 50%, #111 100%)",
        border: "1.5px solid rgba(255,255,255,0.12)",
        boxShadow:
          "0 0 0 1px rgba(0,0,0,0.8), 0 40px 100px rgba(0,0,0,0.9), 0 0 60px rgba(162,56,0,0.25), inset 0 1px 0 rgba(255,255,255,0.08)",
        flexShrink: 0,
      }}
    >
      {/* Side buttons */}
      <div
        style={{
          position: "absolute",
          left: -4,
          top: "18%",
          width: 3,
          height: 40,
          background: "#2a2a2a",
          borderRadius: "2px 0 0 2px",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: -4,
          top: "25%",
          width: 3,
          height: 60,
          background: "#2a2a2a",
          borderRadius: "2px 0 0 2px",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: -4,
          top: "33%",
          width: 3,
          height: 60,
          background: "#2a2a2a",
          borderRadius: "2px 0 0 2px",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: -4,
          top: "22%",
          width: 3,
          height: 90,
          background: "#2a2a2a",
          borderRadius: "0 2px 2px 0",
        }}
      />

      {/* Screen */}
      <div
        style={{
          position: "absolute",
          top: bezel,
          left: bezel,
          right: bezel,
          bottom: bezel,
          borderRadius: innerRadius,
          background: "#0e0e0e",
          overflow: "hidden",
        }}
      >
        {/* Dynamic island */}
        <div
          style={{
            position: "absolute",
            top: 14,
            left: "50%",
            transform: "translateX(-50%)",
            width: Math.round(width * 0.28),
            height: 34,
            background: "#000",
            borderRadius: 17,
            zIndex: 100,
          }}
        />

        {/* Content */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            overflowY: "hidden",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
