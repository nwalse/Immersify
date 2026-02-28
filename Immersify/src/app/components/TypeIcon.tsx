import svgPaths from "../../imports/svg-6xgq5xop7u";
import { TypeName } from "./type-data";

interface TypeIconProps {
  type: TypeName;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
  /** Disable the liquid glass wrapper (just raw SVG) */
  plain?: boolean;
}

// Each type's SVG content mapped by type name
// viewBox is ~188x188 for all, circle bg + black symbol paths
const TYPE_SVG_DATA: Record<string, { bg: string; bgColor: string; paths: { d: string; fill: string }[] }> = {
  Grass: {
    bg: svgPaths.pbe86bf0,
    bgColor: "#2DC653",
    paths: [
      { d: svgPaths.p3c76ac00, fill: "#0B0909" },
      { d: svgPaths.p1b1ddc00, fill: "#2DC653" },
    ],
  },
  Fire: {
    bg: svgPaths.p17e46a00,
    bgColor: "#FF5733",
    paths: [
      { d: svgPaths.p3c253700, fill: "#0B0909" },
      { d: svgPaths.pfb022c0, fill: "#FF5733" },
    ],
  },
  Water: {
    bg: svgPaths.pe9dbd00,
    bgColor: "#2EA1F0",
    paths: [
      { d: svgPaths.pced3e70, fill: "#0B0909" },
      { d: svgPaths.p22dd5c00, fill: "#2EA1F0" },
    ],
  },
  Lightning: {
    bg: svgPaths.p10b1d470,
    bgColor: "#FFE614",
    paths: [
      { d: svgPaths.p280a7e00, fill: "#0B0909" },
    ],
  },
  Psychic: {
    bg: svgPaths.p464dd00,
    bgColor: "#B05CC8",
    paths: [
      { d: svgPaths.pf331200, fill: "#0B0909" },
      { d: svgPaths.p2e91ff10, fill: "#B05CC8" },
      { d: svgPaths.p3fd56400, fill: "#B05CC8" },
    ],
  },
  Fighting: {
    bg: svgPaths.p37ed200,
    bgColor: "#FF6242",
    paths: [
      { d: svgPaths.p37040500, fill: "#0B0909" },
      { d: svgPaths.p3515a200, fill: "#0B0909" },
      { d: svgPaths.p21439b00, fill: "#0B0909" },
      { d: svgPaths.pae7ae00, fill: "#0B0909" },
      { d: svgPaths.p19d0f570, fill: "#0B0909" },
      { d: svgPaths.p3fe3c700, fill: "#0B0909" },
    ],
  },
  Darkness: {
    bg: svgPaths.p1bca3980,
    bgColor: "#4A6375",
    paths: [
      { d: svgPaths.p25a0fb80, fill: "#0B0909" },
    ],
  },
  Metal: {
    bg: svgPaths.p3cb87700,
    bgColor: "#B0B8BF",
    paths: [
      { d: svgPaths.p1c8b8880, fill: "#0B0909" },
      { d: svgPaths.p18e04c80, fill: "#0B0909" },
      { d: svgPaths.p19d96500, fill: "#0B0909" },
      { d: svgPaths.p3d3f1300, fill: "#0B0909" },
    ],
  },
  Dragon: {
    bg: svgPaths.p5423b00,
    bgColor: "#D4AD3A",
    paths: [
      { d: svgPaths.p94c3080, fill: "#0B0909" },
      { d: svgPaths.p32f6dc00, fill: "#D4AD3A" },
    ],
  },
  Fairy: {
    bg: svgPaths.p3c635850,
    bgColor: "#EE62B0",
    paths: [
      { d: svgPaths.p3d27fe80, fill: "#0B0909" },
      { d: svgPaths.p3a996e00, fill: "#0B0909" },
    ],
  },
  Normal: {
    bg: svgPaths.p2c73e480,
    bgColor: "#F2F1E8",
    paths: [
      { d: svgPaths.p25a8bf00, fill: "#0B0909" },
    ],
  },
};

export function TypeIcon({ type, size = 24, className, style, plain }: TypeIconProps) {
  const data = TYPE_SVG_DATA[type];
  if (!data) return null;

  const svgEl = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 189 189"
      fill="none"
      style={plain ? style : { display: "block" }}
    >
      <defs>
        {/* Top-left specular highlight */}
        <radialGradient id={`glass-${type}-${size}`} cx="30%" cy="25%" r="55%">
          <stop offset="0%" stopColor="white" stopOpacity="0.6" />
          <stop offset="40%" stopColor="white" stopOpacity="0.18" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        {/* Bottom caustic / refraction glow */}
        <radialGradient id={`caustic-${type}-${size}`} cx="65%" cy="75%" r="50%">
          <stop offset="0%" stopColor={data.bgColor} stopOpacity="0.35" />
          <stop offset="100%" stopColor={data.bgColor} stopOpacity="0" />
        </radialGradient>
        {/* Frosted glass sweep */}
        <linearGradient id={`frost-${type}-${size}`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity="0.22" />
          <stop offset="45%" stopColor="white" stopOpacity="0.03" />
          <stop offset="100%" stopColor="white" stopOpacity="0.1" />
        </linearGradient>
        {/* Rim light */}
        <linearGradient id={`rim-${type}-${size}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity="0.4" />
          <stop offset="50%" stopColor="white" stopOpacity="0.06" />
          <stop offset="100%" stopColor="white" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      {/* Background circle */}
      <path d={data.bg} fill={data.bgColor} />
      {/* Caustic refraction glow */}
      <path d={data.bg} fill={`url(#caustic-${type}-${size})`} />
      {/* Symbol paths */}
      {data.paths.map((p, i) => (
        <path key={i} d={p.d} fill={p.fill} />
      ))}
      {/* Frosted glass sweep overlay */}
      <path d={data.bg} fill={`url(#frost-${type}-${size})`} />
      {/* Top specular highlight */}
      <path d={data.bg} fill={`url(#glass-${type}-${size})`} />
      {/* Rim light stroke */}
      <path d={data.bg} fill="none" stroke={`url(#rim-${type}-${size})`} strokeWidth="3.5" />
    </svg>
  );

  if (plain) return svgEl;

  return (
    <span
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: "50%",
        background: `radial-gradient(circle at 35% 30%, ${data.bgColor}50 0%, ${data.bgColor}20 55%, transparent 100%)`,
        boxShadow: `0 0 6px ${data.bgColor}45, 0 0 14px ${data.bgColor}25, inset 0 1px 0 rgba(255,255,255,0.25)`,
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        overflow: "hidden",
        ...style,
      }}
    >
      {svgEl}
    </span>
  );
}