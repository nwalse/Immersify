import svgPaths from "../../imports/svg-dwc6u1ikfz";

interface ImmersifyLogoProps {
  size?: number;
  color?: string;
  style?: React.CSSProperties;
  className?: string;
}

export function ImmersifyLogo({ size = 16, color = "currentColor", style, className }: ImmersifyLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="87 100 326 280"
      fill="none"
      className={className}
      style={{ display: "inline-block", verticalAlign: "middle", ...style }}
    >
      <rect fill={color} height="39" rx="19.5" width="326" x="87" y="341" />
      <path d={svgPaths.p21916040} fill={color} />
      <path d={svgPaths.p9becaf0} fill={color} />
    </svg>
  );
}
