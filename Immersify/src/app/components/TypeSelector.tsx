import { POKEMON_TYPES, TypeName } from "./type-data";
import { TypeIcon } from "./TypeIcon";

interface TypeSelectorProps {
  selected: TypeName;
  onSelect: (type: TypeName) => void;
}

export function TypeSelector({ selected, onSelect }: TypeSelectorProps) {
  return (
    <div className="grid grid-cols-6 gap-2">
      {Object.entries(POKEMON_TYPES).map(([key, type]) => {
        const isActive = selected === key;
        return (
          <button
            key={key}
            onClick={() => onSelect(key as TypeName)}
            className="flex items-center justify-center rounded-xl cursor-pointer"
            style={{
              aspectRatio: "1",
              background: isActive
                ? `linear-gradient(135deg, ${type.color}40, ${type.color}20)`
                : "rgba(255,255,255,0.04)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              border: isActive
                ? `1.5px solid ${type.color}90`
                : "1.5px solid rgba(255,255,255,0.06)",
              boxShadow: isActive
                ? `0 0 20px ${type.color}30, inset 0 1px 0 rgba(255,255,255,0.15)`
                : "inset 0 1px 0 rgba(255,255,255,0.05)",
              transform: isActive ? "scale(1.08)" : "scale(1)",
              transition: "all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)",
            }}
          >
            <TypeIcon type={key as TypeName} size={22} style={{ filter: isActive ? "drop-shadow(0 0 6px rgba(255,255,255,0.5))" : "none", transition: "filter 0.3s", display: "block" }} />
          </button>
        );
      })}
    </div>
  );
}