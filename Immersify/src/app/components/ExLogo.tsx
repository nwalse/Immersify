import svgPaths from "../../imports/svg-zcwq57ztwl";

interface ExLogoProps {
  width?: number;
  height?: number;
  className?: string;
  style?: React.CSSProperties;
}

const VB = "0 0 1151.78 615.082";

// All path keys from the SVG data — used for the clip shape
const allPathKeys = [
  "p85ed880",
  "p3c4a9a00",
  "p11a50400",
  "p3b2c3300",
  "p298f2580",
  "p2108db00",
  "p12304200",
] as const;

// Original fill colors per path
const pathFills: Record<string, string> = {
  p85ed880: "#150908",
  p3c4a9a00: "#37BCB2",
  p11a50400: "#FBFBFB",
  p3b2c3300: "#37BCB2",
  p298f2580: "#150908",
  p2108db00: "#FBFBFB",
  p12304200: "#150908",
};

let clipIdCounter = 0;

export function ExLogo({ width = 36, height, className, style }: ExLogoProps) {
  const aspect = 1151.78 / 615.082;
  const h = height ?? width / aspect;

  // Unique clip ID per instance to avoid collisions
  const clipId = `ex-clip-${++clipIdCounter}`;

  return (
    <span
      className={className}
      style={{
        display: "inline-flex",
        position: "relative",
        width,
        height: h,
        verticalAlign: "middle",
        filter:
          "drop-shadow(0 1px 3px rgba(0,0,0,0.45)) drop-shadow(0 0 6px rgba(55,188,178,0.3))",
        ...style,
      }}
    >
      <svg
        width={width}
        height={h}
        viewBox={VB}
        fill="none"
        style={{ display: "block" }}
      >
        <defs>
          {/* Clip path from all vector shapes */}
          <clipPath id={clipId}>
            {allPathKeys.map((key) => (
              <path key={key} d={(svgPaths as any)[key]} />
            ))}
          </clipPath>

          {/* Specular highlight gradient */}
          <linearGradient id={`${clipId}-spec`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="white" stopOpacity="0.45" />
            <stop offset="25%" stopColor="white" stopOpacity="0.12" />
            <stop offset="50%" stopColor="white" stopOpacity="0" />
            <stop offset="75%" stopColor="white" stopOpacity="0.06" />
            <stop offset="100%" stopColor="white" stopOpacity="0.22" />
          </linearGradient>

          {/* Caustic radial glow */}
          <radialGradient
            id={`${clipId}-caustic`}
            cx="0.35"
            cy="0.3"
            r="0.55"
          >
            <stop offset="0%" stopColor="#37BCB2" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#37BCB2" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Base artwork */}
        {allPathKeys.map((key) => (
          <path key={key} d={(svgPaths as any)[key]} fill={pathFills[key]} />
        ))}

        {/* Specular highlight — clipped to vectors */}
        <g clipPath={`url(#${clipId})`} style={{ mixBlendMode: "soft-light" }}>
          <rect
            x="0"
            y="0"
            width="1151.78"
            height="615.082"
            fill={`url(#${clipId}-spec)`}
          />
        </g>

        {/* Caustic accent glow — clipped to vectors */}
        <g clipPath={`url(#${clipId})`} style={{ mixBlendMode: "screen" }}>
          <rect
            x="0"
            y="0"
            width="1151.78"
            height="615.082"
            fill={`url(#${clipId}-caustic)`}
          />
        </g>
      </svg>
    </span>
  );
}
