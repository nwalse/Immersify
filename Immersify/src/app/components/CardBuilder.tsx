import { CardData, TypeName, POKEMON_TYPES } from "./type-data";
import { TypeSelector } from "./TypeSelector";
import { TypeIcon } from "./TypeIcon";
import { ImmersifyLogo } from "./ImmersifyLogo";
import { Upload, ZoomIn, ZoomOut, Move, Music, Clock, Camera, RectangleHorizontal, RectangleVertical } from "lucide-react";
import { useRef, useMemo, useState, useCallback } from "react";

interface CardBuilderProps {
  card: CardData;
  onChange: (card: CardData) => void;
  onComplete: () => void;
}

// Glass input style helper
const glassInput: React.CSSProperties = {
  background: "rgba(255,255,255,0.06)",
  backdropFilter: "blur(8px)",
  WebkitBackdropFilter: "blur(8px)",
  color: "#fff",
  border: "1px solid rgba(255,255,255,0.1)",
  transition: "all 0.3s ease",
};

const glassSectionStyle: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  backdropFilter: "blur(16px)",
  WebkitBackdropFilter: "blur(16px)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: "14px",
  padding: "14px",
};

export function CardBuilder({ card, onChange, onComplete }: CardBuilderProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const typeData = POKEMON_TYPES[card.type];
  const [isDragOver, setIsDragOver] = useState(false);

  const handleFileSelected = useCallback((file: File) => {
    if (file && file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      onChange({ ...card, image: url, imagePosition: { x: -19, y: -125 }, imageScale: 3 });
    }
  }, [card, onChange]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelected(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelected(file);
  }, [handleFileSelected]);

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) { handleFileSelected(file); break; }
      }
    }
  }, [handleFileSelected]);

  const handleCameraUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      onChange({ ...card, image: url, imagePosition: { x: -19, y: -125 }, imageScale: 3 });
    }
  };

  const spotifyTrackId = useMemo(() => {
    if (!card.spotifyUrl) return null;
    const match = card.spotifyUrl.match(/track\/([a-zA-Z0-9]+)/);
    return match ? match[1] : null;
  }, [card.spotifyUrl]);

  const update = (partial: Partial<CardData>) => onChange({ ...card, ...partial });

  const updateMove = (index: number, field: string, value: string | number) => {
    const moves = [...card.moves];
    moves[index] = { ...moves[index], [field]: value };
    update({ moves });
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div
      className="flex flex-col gap-5 p-5"
      style={{
        background: "rgba(10,10,25,0.97)",
        color: "#e0e0e0",
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <h2 style={{ fontSize: "17px", color: "#fff", letterSpacing: "0.5px", display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <ImmersifyLogo size={20} color="#fff" />
          Immersify
        </h2>
      </div>

      {/* Type Selection */}
      <div style={glassSectionStyle}>
        <label style={{ fontSize: "11px", color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: "1.5px" }}>
          Pokémon Type
        </label>
        <div className="mt-3">
          <TypeSelector selected={card.type} onSelect={(type: TypeName) => update({ type })} />
        </div>
      </div>

      {/* Name & HP */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label style={{ fontSize: "11px", color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: "1px" }}>Name</label>
          <input
            value={card.name}
            onChange={e => { if (e.target.value.length <= 14) update({ name: e.target.value }); }}
            maxLength={14}
            className="rounded-xl px-3 py-2.5 outline-none"
            style={glassInput}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label style={{ fontSize: "11px", color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: "1px" }}>HP</label>
          <input
            value={card.hp}
            onChange={e => {
              const val = e.target.value;
              if (/^\d{0,3}$/.test(val)) update({ hp: val });
            }}
            maxLength={3}
            placeholder="0"
            className="rounded-xl px-3 py-2.5 outline-none"
            style={glassInput}
          />
        </div>
      </div>

      {/* Image Upload */}
      <div className="flex flex-col gap-2">
        <label style={{ fontSize: "11px", color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: "1px" }}>
          Pokémon Image
        </label>
        <input ref={fileRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" onChange={handleCameraUpload} className="hidden" />
        {/* Unified drop/paste/upload zone */}
        <div
          tabIndex={0}
          onClick={() => fileRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onPaste={handlePaste}
          className="relative flex flex-col items-center justify-center gap-2 rounded-xl cursor-pointer outline-none"
          style={{
            aspectRatio: "1",
            background: isDragOver ? `rgba(255,255,255,0.1)` : card.image ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.04)",
            backdropFilter: "blur(10px)",
            border: isDragOver
              ? `2px dashed ${typeData.color}80`
              : "1px dashed rgba(255,255,255,0.15)",
            transition: "all 0.35s ease",
            overflow: "hidden",
          }}
        >
          {card.image ? (
            <>
              <img src={card.image} alt="Preview" className="absolute inset-0 w-full h-full object-cover" style={{ opacity: 0.6 }} />
              <div className="relative z-10 flex flex-col items-center gap-2">
                <Upload size={20} style={{ color: "rgba(255,255,255,0.7)" }} />
                <span style={{ fontSize: "12px", color: "rgba(255,255,255,0.8)" }}>Replace Image</span>
                <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.4)" }}>Click, drop, or paste</span>
              </div>
            </>
          ) : (
            <>
              <Upload size={24} style={{ color: "rgba(255,255,255,0.35)" }} />
              <span style={{ fontSize: "13px", color: "rgba(255,255,255,0.5)" }}>Paste photo here</span>
              <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.3)" }}>or click / drop to upload</span>
            </>
          )}
        </div>
        {/* Take Photo button */}
        <button
          onClick={() => cameraRef.current?.click()}
          className="flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 cursor-pointer"
          style={{
            background: "rgba(255,255,255,0.04)",
            backdropFilter: "blur(10px)",
            border: "1px solid rgba(255,255,255,0.1)",
            transition: "all 0.35s ease",
          }}
          onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.08)"; e.currentTarget.style.borderColor = `${typeData.color}50`; }}
          onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.04)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"; }}
        >
          <Camera size={14} style={{ opacity: 0.6 }} />
          <span style={{ fontSize: "11px", opacity: 0.7 }}>Take Photo</span>
        </button>
        {/* Photo Orientation */}
        <div className="flex items-center gap-2 mt-1">
          <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.35)" }}>Orientation:</span>
          <div className="flex gap-1.5">
            {(["horizontal", "vertical"] as const).map(orient => {
              const isActive = card.imageOrientation === orient;
              return (
                <button
                  key={orient}
                  onClick={() => update({ imageOrientation: orient })}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer"
                  style={{
                    background: isActive
                      ? `linear-gradient(135deg, ${typeData.color}50, ${typeData.color}25)`
                      : "rgba(255,255,255,0.05)",
                    border: isActive ? `1px solid ${typeData.color}60` : "1px solid rgba(255,255,255,0.08)",
                    boxShadow: isActive ? `0 0 10px ${typeData.color}20` : "none",
                    transition: "all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
                    transform: isActive ? "scale(1.03)" : "scale(1)",
                  }}
                >
                  {orient === "horizontal" ? (
                    <RectangleHorizontal size={14} style={{ color: isActive ? "#fff" : "rgba(255,255,255,0.4)" }} />
                  ) : (
                    <RectangleVertical size={14} style={{ color: isActive ? "#fff" : "rgba(255,255,255,0.4)" }} />
                  )}
                  <span style={{ fontSize: "10px", color: isActive ? "#fff" : "rgba(255,255,255,0.4)", textTransform: "capitalize" }}>
                    {orient}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        {card.image && (
          <div className="flex flex-col gap-2 mt-1">
            <div className="flex items-center gap-2">
              <Move size={13} style={{ color: "rgba(255,255,255,0.3)" }} />
              <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.35)" }}>Drag the image on the card to reposition</span>
            </div>
            <div className="flex items-center gap-3">
              <ZoomOut size={13} style={{ color: "rgba(255,255,255,0.3)" }} />
              <input
                type="range" min="1" max="6" step="0.05"
                value={card.imageScale}
                onChange={e => {
                  const newScale = parseFloat(e.target.value);
                  console.log(`[Image Zoom] scale: ${newScale} (${Math.round(newScale * 100)}%)`);
                  update({ imageScale: newScale });
                }}
                className="flex-1"
                style={{ accentColor: typeData.color }}
              />
              <ZoomIn size={13} style={{ color: "rgba(255,255,255,0.3)" }} />
            </div>
          </div>
        )}
      </div>

      {/* Moves */}
      <div className="flex flex-col gap-3">
        <label style={{ fontSize: "11px", color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: "1px" }}>
          Move
        </label>
        {card.moves.slice(0, 1).map((move, i) => (
          <div key={i} style={glassSectionStyle}>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <input
                placeholder="Move Name"
                value={move.name}
                onChange={e => { if (e.target.value.length <= 24) updateMove(i, "name", e.target.value); }}
                maxLength={24}
                className="rounded-lg px-3 py-2 outline-none"
                style={{ ...glassInput, fontSize: "12px" }}
              />
              <input
                placeholder="Dmg (e.g. 30+)"
                value={move.damage}
                onChange={e => {
                  const val = e.target.value;
                  // Allow up to 3 digits, optionally followed by ×, +, or -
                  if (/^\d{0,3}[×x+\-]?$/.test(val) || val === "") updateMove(i, "damage", val);
                }}
                maxLength={4}
                className="rounded-lg px-3 py-2 outline-none"
                style={{ ...glassInput, fontSize: "12px" }}
              />
            </div>
            <div className="flex items-center gap-2 mb-2">
              <label style={{ fontSize: "10px", color: "rgba(255,255,255,0.35)" }}>Energy:</label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map(n => (
                  <button
                    key={n}
                    onClick={() => updateMove(i, "energyCost", move.energyCost === n ? n - 1 : n)}
                    className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                    style={{
                      background: move.energyCost >= n
                        ? `linear-gradient(135deg, ${typeData.color}30, ${typeData.color}10)`
                        : "rgba(255,255,255,0.03)",
                      border: move.energyCost >= n ? `1px solid ${typeData.color}40` : "1px solid rgba(255,255,255,0.06)",
                      boxShadow: move.energyCost >= n ? `0 0 8px ${typeData.color}20` : "none",
                      transition: "all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
                      transform: move.energyCost >= n ? "scale(1.05)" : "scale(1)",
                    }}
                  >
                    <TypeIcon type={card.type} size={20} style={{
                      opacity: move.energyCost >= n ? 1 : 0.2,
                      filter: move.energyCost >= n ? `drop-shadow(0 0 4px ${typeData.color}50)` : "none",
                      transition: "opacity 0.3s ease, filter 0.3s ease",
                    }} />
                  </button>
                ))}
              </div>
            </div>
            <textarea
              placeholder="Move description / effects"
              value={move.description}
              onChange={e => { if (e.target.value.length <= 193) updateMove(i, "description", e.target.value); }}
              maxLength={193}
              className="rounded-lg px-3 py-2 outline-none resize-none w-full"
              rows={2}
              style={{ ...glassInput, fontSize: "12px" }}
            />
          </div>
        ))}
      </div>

      {/* Retreat Cost */}
      <div className="flex flex-col gap-2">
        <label style={{ fontSize: "11px", color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: "1px" }}>Retreat Cost</label>
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            {[1, 2, 3, 4].map(n => (
              <button
                key={n}
                onClick={() => update({ retreatCost: card.retreatCost === n ? n - 1 : n })}
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                style={{
                  background: card.retreatCost >= n
                    ? "rgba(255,255,255,0.08)"
                    : "rgba(255,255,255,0.03)",
                  border: card.retreatCost >= n ? "1px solid rgba(255,255,255,0.2)" : "1px solid rgba(255,255,255,0.06)",
                  boxShadow: card.retreatCost >= n ? "0 0 6px rgba(255,255,255,0.08)" : "none",
                  transition: "all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
                  transform: card.retreatCost >= n ? "scale(1.05)" : "scale(1)",
                }}
              >
                <TypeIcon type="Normal" size={20} style={{
                  opacity: card.retreatCost >= n ? 0.8 : 0.15,
                  transition: "opacity 0.3s ease",
                }} />
              </button>
            ))}
          </div>
          <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.3)", marginLeft: "4px" }}>{card.retreatCost}</span>
        </div>
      </div>

      {/* Immersive Section */}
      <div>
        <label style={{ fontSize: "11px", color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: "10px", display: "block" }}>
          Immersive
        </label>

        {/* Spotify URL */}
        <input
          placeholder="Spotify track URL..."
          value={card.spotifyUrl || ""}
          onChange={e => update({ spotifyUrl: e.target.value })}
          className="rounded-xl px-3 py-2.5 outline-none w-full"
          style={{ ...glassInput, fontSize: "12px" }}
        />
        <div className="flex items-start gap-1.5 mt-2 px-1">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: "1px", flexShrink: 0 }}>
            <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.3)", lineHeight: "1.4" }}>
            Works best when you're already logged into Spotify in your browser
          </span>
        </div>
        {spotifyTrackId && (
          <>
            {/* Spotify login toggle */}
            <div
              className="flex items-center justify-between mt-3 px-3 py-2.5 rounded-xl"
              style={{
                background: card.spotifyLoggedIn ? "rgba(29,185,84,0.08)" : "rgba(255,255,255,0.03)",
                border: card.spotifyLoggedIn ? "1px solid rgba(29,185,84,0.25)" : "1px solid rgba(255,255,255,0.08)",
                transition: "all 0.3s ease",
              }}
            >
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <span style={{ fontSize: "11px", color: card.spotifyLoggedIn ? "#1DB954" : "rgba(255,255,255,0.5)" }}>
                    Logged into Spotify
                  </span>
                </div>
                <span style={{ fontSize: "9px", color: "rgba(255,255,255,0.3)", lineHeight: "1.3" }}>
                  {card.spotifyLoggedIn
                    ? "Full track playback — up to 1 min"
                    : "Preview mode — capped at 30s"}
                </span>
              </div>
              <button
                onClick={() => {
                  const newLoggedIn = !card.spotifyLoggedIn;
                  const maxDuration = newLoggedIn ? 60 : 30;
                  try { localStorage.setItem("spotify_logged_in", newLoggedIn ? "true" : "false"); } catch {}
                  update({
                    spotifyLoggedIn: newLoggedIn,
                    immersiveDuration: newLoggedIn ? 60 : Math.min(card.immersiveDuration, maxDuration),
                  });
                }}
                className="relative rounded-full cursor-pointer"
                style={{
                  width: "40px",
                  height: "22px",
                  background: card.spotifyLoggedIn ? "rgba(29,185,84,0.5)" : "rgba(255,255,255,0.12)",
                  border: "none",
                  transition: "background 0.3s ease",
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: "2px",
                    left: card.spotifyLoggedIn ? "20px" : "2px",
                    width: "18px",
                    height: "18px",
                    borderRadius: "50%",
                    background: card.spotifyLoggedIn ? "#1DB954" : "rgba(255,255,255,0.4)",
                    transition: "all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
                    boxShadow: card.spotifyLoggedIn ? "0 0 8px rgba(29,185,84,0.4)" : "none",
                  }}
                />
              </button>
            </div>

            <div className="mt-3 rounded-xl overflow-hidden" style={{ isolation: "isolate", position: "relative", zIndex: 1 }}>
              <iframe
                src={`https://open.spotify.com/embed/track/${spotifyTrackId}?utm_source=generator&theme=0`}
                width="100%"
                height="152"
                frameBorder="0"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                style={{ borderRadius: "12px", display: "block", filter: "none", WebkitFilter: "none" }}
              />
            </div>

            {/* Immersive Duration */}
            <div className="mt-3 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Clock size={13} style={{ color: "rgba(255,255,255,0.4)" }} />
                <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.45)" }}>Immersive duration</span>
                <span style={{ fontSize: "11px", color: typeData.color, minWidth: "28px" }}>{card.immersiveDuration}s</span>
              </div>
              <input
                type="range"
                min="20"
                max={card.spotifyLoggedIn ? "60" : "30"}
                step="1"
                value={card.immersiveDuration}
                onChange={e => update({ immersiveDuration: parseInt(e.target.value) })}
                className="w-full"
                style={{ accentColor: typeData.color }}
              />
              <div className="flex justify-between" style={{ fontSize: "9px", color: "rgba(255,255,255,0.25)" }}>
                <span>20s</span>
                {card.spotifyLoggedIn && <span>40s</span>}
                <span>{card.spotifyLoggedIn ? "60s" : "30s"}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-2 px-1">
              <Music size={13} style={{ color: "#1DB954" }} />
              <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.4)" }}>Auto-plays during immersive view</span>
            </div>
          </>
        )}
      </div>

      {/* Complete Button */}
      <button
        onClick={onComplete}
        className="mt-2 py-3.5 rounded-2xl cursor-pointer"
        style={{
          background: `linear-gradient(135deg, ${typeData.color}cc, ${typeData.color}80)`,
          backdropFilter: "blur(12px)",
          color: "#fff",
          fontSize: "15px",
          border: `1px solid ${typeData.color}50`,
          boxShadow: `0 4px 30px ${typeData.color}30, inset 0 1px 0 rgba(255,255,255,0.2)`,
          letterSpacing: "0.5px",
          transition: "all 0.4s ease",
        }}
        onMouseEnter={e => {
          e.currentTarget.style.boxShadow = `0 6px 40px ${typeData.color}50, inset 0 1px 0 rgba(255,255,255,0.3)`;
          e.currentTarget.style.transform = "translateY(-1px)";
        }}
        onMouseLeave={e => {
          e.currentTarget.style.boxShadow = `0 4px 30px ${typeData.color}30, inset 0 1px 0 rgba(255,255,255,0.2)`;
          e.currentTarget.style.transform = "translateY(0)";
        }}
      >
        Complete Card
      </button>
    </div>
  );
}