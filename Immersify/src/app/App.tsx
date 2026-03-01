import { useState, useCallback, useRef, useEffect } from "react";
import { CardData, DEFAULT_CARD, POKEMON_TYPES } from "./components/type-data";
import { CardBuilder } from "./components/CardBuilder";
import { PokemonCard } from "./components/PokemonCard";
import { Pencil } from "lucide-react";
import { RotateCw } from "lucide-react";
import { ImmersifyLogo } from "./components/ImmersifyLogo";

export default function App() {
  const [card, setCard] = useState<CardData>(() => {
    const savedLoggedIn = (() => {
      try { return localStorage.getItem("spotify_logged_in"); } catch { return null; }
    })();
    const isLoggedIn = savedLoggedIn === "true";
    return {
      ...DEFAULT_CARD,
      spotifyLoggedIn: isLoggedIn,
      immersiveDuration: isLoggedIn ? 60 : 30,
    };
  });
  const [isComplete, setIsComplete] = useState(true);
  const [showTooltip, setShowTooltip] = useState(false);
  const tooltipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [cardMode, setCardMode] = useState<"rotate" | "immersify">("rotate");

  // Track viewport width
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const handleImageDrag = useCallback(
    (pos: { x: number; y: number }) => {
      setCard((prev) => ({ ...prev, imagePosition: pos }));
    },
    []
  );

  // Show the immersive tooltip after completing, with a delay
  useEffect(() => {
    if (isComplete) {
      tooltipTimerRef.current = setTimeout(() => setShowTooltip(true), 600);
    } else {
      setShowTooltip(false);
      if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
    }
    return () => { if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current); };
  }, [isComplete]);

  // Lock body scroll when mobile builder is open
  useEffect(() => {
    if (isMobile && !isComplete) {
      const scrollY = window.scrollY;
      document.documentElement.style.overflow = "hidden";
      document.documentElement.style.height = "100%";
      document.body.style.overflow = "hidden";
      document.body.style.position = "fixed";
      document.body.style.top = `-${scrollY}px`;
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.width = "100%";
    } else {
      const scrollY = document.body.style.top;
      document.documentElement.style.overflow = "";
      document.documentElement.style.height = "";
      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      if (scrollY) window.scrollTo(0, parseInt(scrollY || "0") * -1);
    }
    return () => {
      document.documentElement.style.overflow = "";
      document.documentElement.style.height = "";
      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
    };
  }, [isMobile, isComplete]);

  const typeColor = POKEMON_TYPES[card.type]?.color || "#888";

  // Click on the main preview area auto-saves and closes builder
  const handlePreviewAreaClick = () => {
    if (!isComplete) {
      setIsComplete(true);
    }
  };

  return (
    <div
      className="size-full flex"
      style={{
        background: "linear-gradient(145deg, #06060f 0%, #0d0d1f 40%, #080818 100%)",
        minHeight: "100vh",
        overflow: "hidden",
        flexDirection: isMobile ? "column" : "row",
      }}
    >
      {/* Ambient glow orbs */}
      <div className="fixed inset-0 pointer-events-none" style={{ zIndex: 0 }}>
        <div style={{
          position: "absolute", width: "600px", height: "600px", borderRadius: "50%",
          background: `radial-gradient(circle, ${typeColor}06 0%, transparent 70%)`,
          top: "30%", left: "55%", transform: "translate(-50%, -50%)",
          transition: "background 1s ease",
          animation: "ambientFloat 8s ease-in-out infinite",
        }} />
        <div style={{
          position: "absolute", width: "400px", height: "400px", borderRadius: "50%",
          background: `radial-gradient(circle, ${typeColor}04 0%, transparent 70%)`,
          top: "70%", right: "10%",
          animation: "ambientFloat 10s ease-in-out infinite reverse",
        }} />
        {/* Subtle noise texture */}
        <div className="absolute inset-0" style={{
          opacity: 0.015,
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: "128px 128px",
        }} />
      </div>

      {/* Desktop: Left Panel - Builder */}
      {!isMobile && (
        <div style={{
          width: isComplete ? "0px" : "420px",
          height: "100vh",
          overflow: "hidden",
          transition: "width 0.6s cubic-bezier(0.4, 0, 0.2, 1)",
          borderRight: isComplete ? "none" : "1px solid rgba(255,255,255,0.04)",
          position: "relative",
          zIndex: 10,
        }}>
          <div style={{ width: "420px", height: "100%", overflowY: "auto" }}>
            <CardBuilder card={card} onChange={setCard} onComplete={() => setIsComplete(true)} />
          </div>
        </div>
      )}

      {/* Mobile: Overlay Builder */}
      {isMobile && (
        <>
          {/* Backdrop */}
          <div
            onClick={handlePreviewAreaClick}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.5)",
              zIndex: isComplete ? -1 : 20,
              opacity: isComplete ? 0 : 1,
              transition: "opacity 0.4s ease",
              pointerEvents: isComplete ? "none" : "auto",
            }}
          />
          {/* Slide-up panel */}
          <div
            style={{
              position: "fixed",
              bottom: 0,
              left: 0,
              right: 0,
              maxHeight: "85vh",
              zIndex: 25,
              display: "flex",
              flexDirection: "column",
              transform: isComplete ? "translateY(100%)" : "translateY(0)",
              transition: "transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)",
              borderTopLeftRadius: "20px",
              borderTopRightRadius: "20px",
              boxShadow: "0 -4px 40px rgba(0,0,0,0.5)",
              overscrollBehavior: "contain",
            }}
          >
            {/* Drag handle */}
            <div
              onClick={() => setIsComplete(true)}
              className="flex items-center justify-center py-2.5 cursor-pointer"
              style={{
                background: "rgba(10,10,25,0.97)",
                borderBottom: "1px solid rgba(255,255,255,0.06)",
                borderTopLeftRadius: "20px",
                borderTopRightRadius: "20px",
                flexShrink: 0,
              }}
            >
              <div style={{
                width: "36px",
                height: "4px",
                borderRadius: "2px",
                background: "rgba(255,255,255,0.2)",
              }} />
            </div>
            <div style={{ flex: 1, minHeight: 0, overflowY: "auto", WebkitOverflowScrolling: "touch", overscrollBehavior: "contain" }}>
              <CardBuilder card={card} onChange={setCard} onComplete={() => setIsComplete(true)} />
            </div>
          </div>
        </>
      )}

      {/* Right Panel - Card Preview (click to close builder) */}
      <div
        className="flex-1 flex flex-col items-center justify-center relative gap-6"
        style={{ zIndex: 5, minHeight: isMobile ? "100vh" : undefined }}
        onClick={handlePreviewAreaClick}
      >
        {/* Title */}
        <div className="text-center"
          style={{
            opacity: isComplete ? 0 : 1,
            transform: isComplete ? "translateY(-10px)" : "translateY(0)",
            transition: "all 0.4s ease",
          }}>
          <h1 style={{
            fontSize: "12px",
            color: "rgba(255,255,255,0.2)",
            letterSpacing: "4px",
            textTransform: "uppercase",
          }}>
            Card Preview
          </h1>
        </div>

        {/* Card — clicks bubble up to close builder when editing */}
        <div>
          <PokemonCard card={card} isComplete={isComplete} onImageDrag={handleImageDrag} onChange={setCard} cardMode={cardMode} />
        </div>

        {/* Edit Button + Mode Toggle */}
        {isComplete && (
          <div className="flex items-center gap-4" style={{ animation: "fadeSlideUp 0.5s ease both", justifyContent: "center" }}>
            <button
              onClick={(e) => { e.stopPropagation(); setIsComplete(false); }}
              className="flex items-center gap-2 px-6 rounded-full cursor-pointer"
              style={{
                height: "38px",
                background: "rgba(255,255,255,0.05)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                color: "rgba(255,255,255,0.7)",
                border: "1px solid rgba(255,255,255,0.08)",
                fontSize: "13px",
                boxShadow: "0 4px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.08)",
                transition: "all 0.35s ease",
                letterSpacing: "0.3px",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = "rgba(255,255,255,0.1)";
                e.currentTarget.style.borderColor = "rgba(255,255,255,0.15)";
                e.currentTarget.style.transform = "translateY(-1px)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = "rgba(255,255,255,0.05)";
                e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              <Pencil size={13} />
              Edit Card
            </button>

            {/* Mode toggle: Rotate ↔ Immersify */}
            {showTooltip && card.image && (
              <div
                className="flex items-center gap-3 cursor-pointer select-none"
                onClick={(e) => {
                  e.stopPropagation();
                  setCardMode(prev => prev === "rotate" ? "immersify" : "rotate");
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-1px)"; }}
                onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; }}
                style={{
                  animation: "tooltipFadeIn 0.6s ease both",
                  transition: "transform 0.35s ease",
                }}
              >
                {/* Toggle track */}
                <div
                  className="relative"
                  style={{
                    width: "72px",
                    height: "38px",
                    borderRadius: "9999px",
                    background: "rgba(255,255,255,0.05)",
                    backdropFilter: "blur(20px)",
                    WebkitBackdropFilter: "blur(20px)",
                    border: cardMode === "immersify"
                      ? "1px solid rgba(29,185,84,0.2)"
                      : "1px solid rgba(255,255,255,0.08)",
                    boxShadow: cardMode === "immersify"
                      ? "0 4px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.08), 0 0 20px rgba(29,185,84,0.08)"
                      : "0 4px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.08)",
                    transition: "border-color 0.5s ease, box-shadow 0.5s ease",
                    overflow: "hidden",
                    flexShrink: 0,
                  }}
                >
                  {/* Sliding thumb with active icon */}
                  <div
                    style={{
                      position: "absolute",
                      top: "3px",
                      left: cardMode === "immersify" ? "calc(100% - 33px)" : "3px",
                      width: "30px",
                      height: "30px",
                      borderRadius: "9999px",
                      background: cardMode === "immersify"
                        ? "linear-gradient(135deg, rgba(29,185,84,0.3), rgba(29,185,84,0.1))"
                        : "linear-gradient(135deg, rgba(255,255,255,0.15), rgba(255,255,255,0.06))",
                      border: cardMode === "immersify"
                        ? "1px solid rgba(29,185,84,0.3)"
                        : "1px solid rgba(255,255,255,0.12)",
                      boxShadow: cardMode === "immersify"
                        ? "0 2px 10px rgba(29,185,84,0.25), inset 0 1px 0 rgba(255,255,255,0.1)"
                        : "0 2px 10px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.1)",
                      transition: "left 0.45s cubic-bezier(0.4, 0, 0.2, 1), background 0.5s ease, border-color 0.5s ease, box-shadow 0.5s ease",
                      zIndex: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {/* Rotate icon — fades out when immersify */}
                    <RotateCw size={13} style={{
                      position: "absolute",
                      color: "rgba(255,255,255,0.7)",
                      opacity: cardMode === "rotate" ? 1 : 0,
                      transition: "opacity 0.4s ease",
                    }} />
                    {/* Sparkles icon — fades in when immersify */}
                    <ImmersifyLogo size={14} color="#1DB954" style={{
                      position: "absolute",
                      filter: "drop-shadow(0 0 4px rgba(29,185,84,0.4))",
                      opacity: cardMode === "immersify" ? 1 : 0,
                      transition: "opacity 0.4s ease",
                    }} />
                  </div>
                </div>
                {/* External label */}
                <span style={{
                  fontSize: "13px",
                  letterSpacing: "0.3px",
                  color: cardMode === "immersify" ? "rgba(29,185,84,0.85)" : "rgba(255,255,255,0.6)",
                  textShadow: cardMode === "immersify" ? "0 0 8px rgba(29,185,84,0.3)" : "none",
                  transition: "color 0.35s ease, text-shadow 0.35s ease",
                  whiteSpace: "nowrap",
                  minWidth: "102px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}>
                  {cardMode === "immersify" ? (
                    <>
                      Immersify Mode
                    </>
                  ) : "Rotate Mode"}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes ambientFloat {
          0%, 100% { transform: translate(-50%, -50%) scale(1); }
          50% { transform: translate(-50%, -50%) scale(1.15); }
        }
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes tooltipPulse {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.02); }
        }
        @keyframes tooltipFadeIn {
          from { opacity: 0; transform: translateX(-8px) scale(0.95); }
          to { opacity: 1; transform: translateX(0) scale(1); }
        }
      `}</style>
    </div>
  );
}