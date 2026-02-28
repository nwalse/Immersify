import { useRef, useState, useCallback, useEffect, useMemo } from "react";
import { CardData, POKEMON_TYPES } from "./type-data";
import { TypeIcon } from "./TypeIcon";
import { ExLogo } from "./ExLogo";

interface PokemonCardProps {
  card: CardData;
  isComplete: boolean;
  onImageDrag: (pos: { x: number; y: number }) => void;
  onChange?: (card: CardData) => void;
  cardMode?: "rotate" | "immersify";
}

type ImmersivePhase =
  | "idle"
  | "entering"
  | "expanding"
  | "zoomingOut"
  | "holding"
  | "closing"
  | "exiting";

const PHASE_ENTERING = 30;
const PHASE_EXPANDING = 900;
const PHASE_CLOSING = 1500;
const FIXED_PHASES_MS = PHASE_ENTERING + PHASE_EXPANDING + PHASE_CLOSING;
const FADE_IN_DURATION = 1500; // ms for music fade-in

let spotifyApiPromise: Promise<any> | null = null;
function loadSpotifyApi(): Promise<any> {
  if (spotifyApiPromise) return spotifyApiPromise;
  spotifyApiPromise = new Promise((resolve) => {
    if ((window as any).SpotifyIframeApi) { resolve((window as any).SpotifyIframeApi); return; }
    (window as any).onSpotifyIframeApiReady = (IFrameAPI: any) => {
      (window as any).SpotifyIframeApi = IFrameAPI; resolve(IFrameAPI);
    };
    const script = document.createElement("script");
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;
    document.head.appendChild(script);
  });
  return spotifyApiPromise;
}

function generatePanKeyframes(startX: number, startY: number, startScale: number): string {
  const m1 = startScale * 0.82, m2 = startScale * 0.6, m3 = startScale * 0.35, m4 = 1.15;
  const d1x = -startX * 0.3 + 40, d1y = -startY * 0.4 - 30;
  const d2x = startX * 0.15 - 50, d2y = startY * 0.2 + 40;
  const d3x = -startX * 0.1 + 25, d3y = -startY * 0.1 - 15;
  return `
    @keyframes immersivePan {
      0% { transform: translate(${startX}px, ${startY}px) scale(${startScale}); }
      15% { transform: translate(${d1x}px, ${d1y}px) scale(${m1}); }
      35% { transform: translate(${d2x}px, ${d2y}px) scale(${m2}); }
      60% { transform: translate(${d3x}px, ${d3y}px) scale(${m3}); }
      85% { transform: translate(8px, 5px) scale(${m4}); }
      100% { transform: translate(0px, 0px) scale(1); }
    }`;
}

export function PokemonCard({ card, isComplete, onImageDrag, onChange, cardMode = "rotate" }: PokemonCardProps) {
  const typeData = POKEMON_TYPES[card.type];
  const weakness = typeData.weakness[0] || null;
  const resistance = typeData.resistance[0] || null;
  const weaknessType = weakness ? POKEMON_TYPES[weakness] : null;
  const resistanceType = resistance ? POKEMON_TYPES[resistance] : null;

  // Compute dynamic phase durations from user-controlled immersiveDuration
  const totalMs = (card.immersiveDuration || 20) * 1000;
  const remainingMs = Math.max(2000, totalMs - FIXED_PHASES_MS);
  const phaseZoomingOut = Math.round(remainingMs * 0.82);
  const phaseHold = Math.round(remainingMs * 0.18);

  const imgContainerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, imgX: 0, imgY: 0 });

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const fadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fadeInIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const musicDurationRef = useRef<number>(0);
  const spotifyControllerRef = useRef<any>(null);
  const spotifyReadyRef = useRef(false);
  const spotifyStoppingRef = useRef(false);
  const spotifyContainerRef = useRef<HTMLDivElement>(null);

  const spotifyTrackId = useMemo(() => {
    if (!card.spotifyUrl) return null;
    const match = card.spotifyUrl.match(/track\/([a-zA-Z0-9]+)/);
    return match ? match[1] : null;
  }, [card.spotifyUrl]);

  const hasMusic = !!(card.audioFile || spotifyTrackId);

  // Fetch Spotify track metadata via oEmbed (use noembed.com proxy for CORS reliability)
  const [spotifyMeta, setSpotifyMeta] = useState<{ title: string; artist: string } | null>(null);
  useEffect(() => {
    if (!spotifyTrackId) { setSpotifyMeta(null); return; }
    let cancelled = false;
    const spotifyUrl = `https://open.spotify.com/track/${spotifyTrackId}`;
    const fallback = { title: "Spotify Track", artist: "" };

    const tryNoembed = () =>
      fetch(`https://noembed.com/embed?url=${encodeURIComponent(spotifyUrl)}`)
        .then(r => r.json())
        .then(data => {
          if (data?.title) return { title: data.title, artist: data.author_name || "" };
          return null;
        })
        .catch(() => null);

    const trySpotifyOembed = () =>
      fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`)
        .then(r => r.json())
        .then(data => {
          if (data?.title) return { title: data.title, artist: data.author_name || "" };
          return null;
        })
        .catch(() => null);

    (async () => {
      const result = (await tryNoembed()) || (await trySpotifyOembed()) || fallback;
      if (!cancelled) setSpotifyMeta(result);
    })();

    return () => { cancelled = true; };
  }, [spotifyTrackId]);

  useEffect(() => {
    if (!card.audioFile) {
      if (audioElRef.current) { audioElRef.current.pause(); audioElRef.current = null; }
      musicDurationRef.current = 0;
      return;
    }
    const audio = new Audio(card.audioFile);
    audioElRef.current = audio;
    audio.preload = "metadata";
    audio.addEventListener("loadedmetadata", () => { musicDurationRef.current = audio.duration * 1000; });
    return () => { audio.pause(); };
  }, [card.audioFile]);

  useEffect(() => {
    if (!spotifyTrackId || card.audioFile) {
      spotifyControllerRef.current = null; spotifyReadyRef.current = false;
      if (!card.audioFile) musicDurationRef.current = 0;
      return;
    }
    const hostEl = spotifyContainerRef.current;
    if (!hostEl) return;
    let destroyed = false;
    const container = document.createElement("div");
    container.style.cssText = "width:300px;height:80px;";
    hostEl.appendChild(container);
    const setup = async () => {
      try {
        const API = await loadSpotifyApi();
        if (destroyed) return;
        API.createController(container, { uri: `spotify:track:${spotifyTrackId}`, width: "100%", height: 80 }, (ctrl: any) => {
          if (destroyed) return;
          spotifyControllerRef.current = ctrl;
          ctrl.addListener("ready", () => { spotifyReadyRef.current = true; });
          ctrl.addListener("playback_update", (e: any) => {
            if (e?.data?.duration > 0) {
              musicDurationRef.current = e.data.duration;
            }
          });
        });
      } catch {}
    };
    const t = setTimeout(setup, 200);
    return () => {
      destroyed = true; clearTimeout(t);
      try { spotifyControllerRef.current?.destroy?.(); } catch {}
      spotifyControllerRef.current = null; spotifyReadyRef.current = false;
      try { hostEl.removeChild(container); } catch {}
    };
  }, [spotifyTrackId, card.audioFile]);

  const stopSpotify = useCallback(() => {
    if (!spotifyControllerRef.current || spotifyStoppingRef.current) return;
    spotifyStoppingRef.current = true;
    try { spotifyControllerRef.current.togglePlay(); } catch {}
  }, []);

  // ---- Immersive ----
  const [isImmersive, setIsImmersive] = useState(false);
  const [immersivePhase, setImmersivePhase] = useState<ImmersivePhase>("idle");
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const phaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const masterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [panKeyframesCSS, setPanKeyframesCSS] = useState("");

  // ---- Ability hold-to-activate ----
  const [abilityCharging, setAbilityCharging] = useState(false);
  const [abilityChargePct, setAbilityChargePct] = useState(0);
  const [abilitySparkling, setAbilitySparkling] = useState(false);
  const abilityHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abilityChargeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const abilityRef = useRef<HTMLDivElement>(null);
  const ABILITY_HOLD_DURATION = 1200; // ms to hold before glow burst
  const SHRINK_HOLD_MS = 700; // shrink (300ms) + hold (400ms) before grow starts
  const GLOW_ANIM_DURATION = 1200; // total shrinkhold→grow animation length

  // ---- 3D Tilt ----
  const [tiltX, setTiltX] = useState(0); // rotateX (vertical tilt, -30 to 30)
  const [tiltY, setTiltY] = useState(0); // rotateY (horizontal tilt, -30 to 30)
  const [isTilting, setIsTilting] = useState(false);
  const [tiltActive, setTiltActive] = useState(false); // true while mouse/touch is held down on card
  const MAX_TILT = 30;

  // Tilt should only be active in complete mode and not during immersive/sparkling
  const tiltEnabled = isComplete && !isImmersive && !abilitySparkling && !abilityCharging && cardMode === "rotate";

  const handleTiltMove = useCallback((clientX: number, clientY: number) => {
    if (!tiltEnabled || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    // Normalized -1 to 1 from card center
    const nx = ((clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((clientY - rect.top) / rect.height - 0.5) * 2;
    // Clamp
    const cx = Math.max(-1, Math.min(1, nx));
    const cy = Math.max(-1, Math.min(1, ny));
    // rotateY follows horizontal mouse (tilt right when mouse right)
    // rotateX is inverted (tilt up when mouse goes up / top of card)
    setTiltY(cx * MAX_TILT);
    setTiltX(-cy * MAX_TILT);
    setIsTilting(true);
  }, [tiltEnabled]);

  const handleTiltEnd = useCallback(() => {
    setTiltActive(false);
    setIsTilting(false);
    setTiltX(0);
    setTiltY(0);
  }, []);

  // Compute shine overlay position from tilt values
  // Light source is "above and behind the viewer" — shine position is opposite to tilt direction
  const shineX = 50 + (tiltY / MAX_TILT) * 40;
  const shineY = 50 + (tiltX / MAX_TILT) * 40;
  const shineIntensity = Math.sqrt(tiltX * tiltX + tiltY * tiltY) / MAX_TILT;
  const shineAngle = Math.atan2(-tiltX, tiltY) * (180 / Math.PI);

  // Compute vibration offset during immersify charging — ramps with abilityChargePct
  const now = Date.now();
  const shakeIntensity = abilityCharging ? abilityChargePct : 0;
  const shakeMaxPx = 2; // max pixel offset at full charge
  const shakeMaxRot = 0.8; // max rotation degrees at full charge
  const vibrateX = shakeIntensity * shakeMaxPx * (
    Math.sin(now * 0.035) * 0.5 + Math.sin(now * 0.067) * 0.3 + Math.sin(now * 0.1) * 0.2
  );
  const vibrateY = shakeIntensity * shakeMaxPx * (
    Math.sin(now * 0.043) * 0.5 + Math.cos(now * 0.079) * 0.3 + Math.sin(now * 0.091) * 0.2
  );
  const vibrateRot = shakeIntensity * shakeMaxRot * (
    Math.sin(now * 0.053) * 0.6 + Math.cos(now * 0.083) * 0.4
  );

  const snapshotRef = useRef({ scale: 1, x: 0, y: 0, cardRect: { top: 0, left: 0, width: 338, height: 195 } });
  const clearPhaseTimer = () => { if (phaseTimerRef.current) { clearTimeout(phaseTimerRef.current); phaseTimerRef.current = null; } };
  const clearMasterTimer = () => { if (masterTimerRef.current) { clearTimeout(masterTimerRef.current); masterTimerRef.current = null; } };

  const forceClose = useCallback(() => {
    clearPhaseTimer(); clearMasterTimer();
    if (fadeInIntervalRef.current) { clearInterval(fadeInIntervalRef.current); fadeInIntervalRef.current = null; }
    if (fadeIntervalRef.current) { clearInterval(fadeIntervalRef.current); fadeIntervalRef.current = null; }
    if (audioElRef.current && !audioElRef.current.paused) {
      const el = audioElRef.current;
      const fade = setInterval(() => {
        if (el.volume > 0.05) { el.volume = Math.max(0, el.volume - 0.12); }
        else { el.pause(); el.volume = 0.8; clearInterval(fade); }
      }, 25);
    }
    stopSpotify();
    setImmersivePhase("closing");
  }, [stopSpotify]);

  const triggerImmersive = useCallback(() => {
    if (!card.image) return;
    const rect = imgContainerRef.current?.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const cr = rect ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height } : { top: 0, left: 0, width: 338, height: 195 };
    snapshotRef.current = { scale: card.imageScale, x: card.imagePosition.x, y: card.imagePosition.y, cardRect: cr };
    const sx = vw / cr.width, sy = vh / cr.height;
    setPanKeyframesCSS(generatePanKeyframes(card.imagePosition.x * sx, card.imagePosition.y * sy, card.imageScale));
    setIsImmersive(true); setImmersivePhase("entering");
    clearMasterTimer();
    masterTimerRef.current = setTimeout(() => forceClose(), totalMs);
  }, [card.image, card.imageScale, card.imagePosition, forceClose, totalMs]);

  const clearAbilityCharge = useCallback(() => {
    if (abilityHoldTimerRef.current) { clearTimeout(abilityHoldTimerRef.current); abilityHoldTimerRef.current = null; }
    if (abilityChargeIntervalRef.current) { clearInterval(abilityChargeIntervalRef.current); abilityChargeIntervalRef.current = null; }
    setAbilityCharging(false);
    setAbilityChargePct(0);
  }, []);

  // ---- Card interaction handlers (mode-aware) ----

  const handleCardMouseDown = useCallback((e: React.MouseEvent) => {
    if (!isComplete || !card.image || isImmersive || abilitySparkling) return;

    if (cardMode === "rotate") {
      // Tilt mode
      if (!tiltEnabled) return;
      if (abilityRef.current && abilityRef.current.contains(e.target as Node)) return;
      e.preventDefault();
      setTiltActive(true);
      handleTiltMove(e.clientX, e.clientY);
    } else {
      // Immersify mode — start charge sequence
      e.preventDefault();
      setAbilityCharging(true);
      setAbilityChargePct(0);
      const startTime = Date.now();
      abilityChargeIntervalRef.current = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const pct = Math.min(1, elapsed / ABILITY_HOLD_DURATION);
        setAbilityChargePct(pct);
      }, 16);
      abilityHoldTimerRef.current = setTimeout(() => {
        if (abilityChargeIntervalRef.current) { clearInterval(abilityChargeIntervalRef.current); abilityChargeIntervalRef.current = null; }
        setAbilityCharging(false);
        setAbilityChargePct(0);
        setAbilitySparkling(true);
        setTimeout(() => { triggerImmersive(); }, SHRINK_HOLD_MS);
        setTimeout(() => { setAbilitySparkling(false); }, GLOW_ANIM_DURATION);
      }, ABILITY_HOLD_DURATION);
    }
  }, [isComplete, card.image, isImmersive, abilitySparkling, cardMode, tiltEnabled, handleTiltMove, triggerImmersive]);

  const handleCardMouseMove = useCallback((e: React.MouseEvent) => {
    if (cardMode === "rotate" && tiltActive) {
      handleTiltMove(e.clientX, e.clientY);
    }
  }, [cardMode, tiltActive, handleTiltMove]);

  const handleCardMouseUp = useCallback(() => {
    if (cardMode === "rotate") {
      handleTiltEnd();
    } else {
      clearAbilityCharge();
    }
  }, [cardMode, handleTiltEnd, clearAbilityCharge]);

  const handleCardMouseLeave = useCallback(() => {
    if (cardMode === "rotate") {
      if (tiltActive) handleTiltEnd();
    } else {
      clearAbilityCharge();
    }
  }, [cardMode, tiltActive, handleTiltEnd, clearAbilityCharge]);

  const handleCardTouchStart = useCallback((e: React.TouchEvent) => {
    if (!isComplete || !card.image || isImmersive || abilitySparkling) return;

    if (cardMode === "rotate") {
      if (!tiltEnabled) return;
      if (abilityRef.current && abilityRef.current.contains(e.target as Node)) return;
      setTiltActive(true);
      if (e.touches.length > 0) {
        handleTiltMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    } else {
      e.preventDefault();
      setAbilityCharging(true);
      setAbilityChargePct(0);
      const startTime = Date.now();
      abilityChargeIntervalRef.current = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const pct = Math.min(1, elapsed / ABILITY_HOLD_DURATION);
        setAbilityChargePct(pct);
      }, 16);
      abilityHoldTimerRef.current = setTimeout(() => {
        if (abilityChargeIntervalRef.current) { clearInterval(abilityChargeIntervalRef.current); abilityChargeIntervalRef.current = null; }
        setAbilityCharging(false);
        setAbilityChargePct(0);
        setAbilitySparkling(true);
        setTimeout(() => { triggerImmersive(); }, SHRINK_HOLD_MS);
        setTimeout(() => { setAbilitySparkling(false); }, GLOW_ANIM_DURATION);
      }, ABILITY_HOLD_DURATION);
    }
  }, [isComplete, card.image, isImmersive, abilitySparkling, cardMode, tiltEnabled, handleTiltMove, triggerImmersive]);

  const handleCardTouchMove = useCallback((e: React.TouchEvent) => {
    if (cardMode === "rotate" && tiltActive && e.touches.length > 0) {
      handleTiltMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, [cardMode, tiltActive, handleTiltMove]);

  const handleCardTouchEnd = useCallback(() => {
    if (cardMode === "rotate") {
      handleTiltEnd();
    } else {
      clearAbilityCharge();
    }
  }, [cardMode, handleTiltEnd, clearAbilityCharge]);

  const startMusic = useCallback(() => {
    // Clear any existing fade-in
    if (fadeInIntervalRef.current) { clearInterval(fadeInIntervalRef.current); fadeInIntervalRef.current = null; }
    spotifyStoppingRef.current = false;
    if (card.audioFile && audioElRef.current) {
      const el = audioElRef.current;
      el.currentTime = 0;
      el.volume = 0;
      el.play().catch(() => {});
      // Fade in from 0 to 0.8 over FADE_IN_DURATION
      const targetVol = 0.8;
      const steps = Math.floor(FADE_IN_DURATION / 50);
      const inc = targetVol / Math.max(1, steps);
      let step = 0;
      fadeInIntervalRef.current = setInterval(() => {
        step++;
        if (step >= steps || el.volume >= targetVol - 0.01) {
          el.volume = targetVol;
          if (fadeInIntervalRef.current) { clearInterval(fadeInIntervalRef.current); fadeInIntervalRef.current = null; }
        } else {
          el.volume = Math.min(targetVol, el.volume + inc);
        }
      }, 50);
      return;
    }
    if (spotifyControllerRef.current) {
      try { spotifyControllerRef.current.play(); } catch {}
      if (musicDurationRef.current <= 0) musicDurationRef.current = 30000;
    }
  }, [card.audioFile]);

  const fadeOutMusic = useCallback((durationMs: number) => {
    if (fadeIntervalRef.current) { clearInterval(fadeIntervalRef.current); fadeIntervalRef.current = null; }
    if (audioElRef.current && !audioElRef.current.paused) {
      const el = audioElRef.current, sv = el.volume, steps = Math.floor(durationMs / 50), dec = sv / Math.max(1, steps);
      let step = 0;
      fadeIntervalRef.current = setInterval(() => {
        step++;
        if (step >= steps || el.volume <= 0.01) { el.pause(); el.volume = 0.8; if (fadeIntervalRef.current) { clearInterval(fadeIntervalRef.current); fadeIntervalRef.current = null; } }
        else el.volume = Math.max(0, el.volume - dec);
      }, 50);
    }
    // Use the guard so we don't double-toggle Spotify (forceClose may have already stopped it)
    if (spotifyControllerRef.current && !spotifyStoppingRef.current) {
      spotifyStoppingRef.current = true;
      setTimeout(() => { try { spotifyControllerRef.current?.togglePlay(); } catch {} }, Math.min(600, durationMs * 0.4));
    }
  }, []);

  useEffect(() => {
    clearPhaseTimer();
    switch (immersivePhase) {
      case "entering": phaseTimerRef.current = setTimeout(() => setImmersivePhase("expanding"), PHASE_ENTERING); break;
      case "expanding": startMusic(); phaseTimerRef.current = setTimeout(() => setImmersivePhase("zoomingOut"), PHASE_EXPANDING); break;
      case "zoomingOut": phaseTimerRef.current = setTimeout(() => setImmersivePhase("holding"), phaseZoomingOut); break;
      case "holding": phaseTimerRef.current = setTimeout(() => setImmersivePhase("closing"), phaseHold); break;
      case "closing": fadeOutMusic(PHASE_CLOSING); clearMasterTimer(); phaseTimerRef.current = setTimeout(() => setImmersivePhase("exiting"), PHASE_CLOSING); break;
      case "exiting": setImmersivePhase("idle"); setIsImmersive(false); break;
    }
    return clearPhaseTimer;
  }, [immersivePhase, startMusic, fadeOutMusic, phaseZoomingOut, phaseHold]);

  const getContainerStyle = (): React.CSSProperties => {
    const { cardRect } = snapshotRef.current;
    const vw = window.innerWidth, vh = window.innerHeight;
    switch (immersivePhase) {
      case "entering": return { position: "fixed", top: cardRect.top, left: cardRect.left, width: cardRect.width, height: cardRect.height, borderRadius: "8px", transition: "none", zIndex: 60, overflow: "hidden" };
      case "expanding": return { position: "fixed", top: 0, left: 0, width: vw, height: vh, borderRadius: "0px", transition: "all 0.8s cubic-bezier(0.25, 0.1, 0.25, 1)", zIndex: 60, overflow: "hidden" };
      case "zoomingOut": case "holding": return { position: "fixed", top: 0, left: 0, width: vw, height: vh, borderRadius: "0px", transition: "none", zIndex: 60, overflow: "hidden" };
      case "closing": return { position: "fixed", top: cardRect.top, left: cardRect.left, width: cardRect.width, height: cardRect.height, borderRadius: "8px", transition: `all ${PHASE_CLOSING}ms cubic-bezier(0.36, 0, 0.66, 1)`, zIndex: 60, overflow: "hidden" };
      default: return {};
    }
  };

  const getImmersiveImageStyle = (): React.CSSProperties => {
    const { scale: us, x: ux, y: uy, cardRect } = snapshotRef.current;
    const vw = window.innerWidth, vh = window.innerHeight;
    const fx = ux * (vw / cardRect.width), fy = uy * (vh / cardRect.height);
    switch (immersivePhase) {
      case "entering": return { transform: `translate(${ux}px, ${uy}px) scale(${us})`, transition: "none" };
      case "expanding": return { transform: `translate(${fx}px, ${fy}px) scale(${us})`, transition: "transform 0.8s cubic-bezier(0.25, 0.1, 0.25, 1)" };
      case "zoomingOut": return { animation: `immersivePan ${phaseZoomingOut}ms cubic-bezier(0.25, 0.1, 0.25, 1) forwards`, transition: "none" };
      case "holding": return { transform: "translate(0px, 0px) scale(1)", transition: "none" };
      case "closing": return { transform: `translate(${ux}px, ${uy}px) scale(${us})`, transition: `transform ${PHASE_CLOSING}ms cubic-bezier(0.36, 0, 0.66, 1)` };
      default: return {};
    }
  };

  const getBackdropOpacity = () => {
    if (immersivePhase === "expanding" || immersivePhase === "zoomingOut" || immersivePhase === "holding") return 1;
    return 0;
  };

  const handleImmersiveClick = () => {
    if (immersivePhase !== "closing" && immersivePhase !== "exiting" && immersivePhase !== "idle") forceClose();
  };

  // Image drag
  const handleImgMouseDown = (e: React.MouseEvent) => {
    if (isComplete) return;
    e.preventDefault(); e.stopPropagation();
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, imgX: card.imagePosition.x, imgY: card.imagePosition.y };
  };

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: MouseEvent) => { onImageDrag({ x: dragStartRef.current.imgX + (e.clientX - dragStartRef.current.x), y: dragStartRef.current.imgY + (e.clientY - dragStartRef.current.y) }); };
    const handleUp = () => setIsDragging(false);
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => { window.removeEventListener("mousemove", handleMove); window.removeEventListener("mouseup", handleUp); };
  }, [isDragging, onImageDrag]);

  // Helpers
  const energyDots = (count: number) => (
    <div className="flex gap-0.5">
      {Array.from({ length: count }).map((_, i) => (
        <TypeIcon key={i} type={card.type} size={20} style={{ filter: `drop-shadow(0 0 4px ${typeData.color}40)` }} />
      ))}
    </div>
  );

  const retreatDots = () => (
    <div className="flex gap-0.5">
      {Array.from({ length: 4 }).map((_, i) => (
        <TypeIcon key={i} type="Normal" size={16} style={{ opacity: i < card.retreatCost ? 0.7 : 0 }} />
      ))}
    </div>
  );

  return (
    <>
      {/* Immersive backdrop */}
      {isImmersive && (
        <div className="fixed inset-0 z-50"
          style={{ background: "rgba(0,0,0,0.97)", opacity: getBackdropOpacity(), transition: "opacity 0.6s ease", pointerEvents: "none" }}
        />
      )}

      {/* Immersive container */}
      {isImmersive && card.image && (
        <div style={getContainerStyle()} onClick={handleImmersiveClick} className="cursor-pointer">
          <img src={card.image} alt={card.name} draggable={false}
            style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover", transformOrigin: "center center", ...getImmersiveImageStyle() }}
          />
          {/* Vignette only */}
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: "radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.4) 100%)", opacity: immersivePhase === "zoomingOut" || immersivePhase === "holding" ? 1 : 0, transition: "opacity 0.8s ease" }}
          />
        </div>
      )}

      {/* ===== THE CARD ===== */}
      {/* Perspective container for 3D tilt */}
      <div style={{ perspective: "800px", perspectiveOrigin: "center center" }}>
        {/* Tilt wrapper — separate from card's glow burst animation */}
        <div
          onMouseDown={handleCardMouseDown}
          onMouseMove={handleCardMouseMove}
          onMouseUp={handleCardMouseUp}
          onMouseLeave={handleCardMouseLeave}
          onTouchStart={handleCardTouchStart}
          onTouchMove={handleCardTouchMove}
          onTouchEnd={handleCardTouchEnd}
          style={{
            transform: abilityCharging
              ? `translate(${vibrateX}px, ${vibrateY}px) rotate(${vibrateRot}deg)`
              : `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
            transition: abilityCharging
              ? "none"
              : isTilting ? "transform 0.1s ease-out" : "transform 0.6s cubic-bezier(0.23, 1, 0.32, 1)",
            transformStyle: "preserve-3d",
            willChange: "transform",
          }}
        >
      <div
        ref={cardRef}
        className="relative select-none"
        style={{
          width: "350px", height: "490px", borderRadius: "20px", overflow: "hidden",
          cursor: isComplete && card.image ? "default" : "default",
          userSelect: "none",
          animation: abilitySparkling ? "cardGlowBurst 1.2s ease-out forwards" : "none",
          boxShadow: abilitySparkling ? `0 0 40px ${typeData.color}80, 0 0 80px ${typeData.color}40, 0 0 120px ${typeData.color}20` : "none",
          transition: abilitySparkling ? "box-shadow 0.3s ease-out" : "box-shadow 0.6s ease",
        }}
      >
        {/* Animated gradient border */}
        <div className="absolute inset-0 rounded-[20px]"
          style={{
            background: `conic-gradient(from var(--card-border-angle, 0deg), ${typeData.color}60, rgba(255,255,255,0.15), ${typeData.color}90, rgba(255,255,255,0.2), ${typeData.color}60)`,
            animation: "cardBorderSpin 4s linear infinite",
          }}
        />

        {/* Main glass card body */}
        <div className="absolute flex flex-col" style={{
          top: "2px", left: "2px", right: "2px", bottom: "2px",
          borderRadius: "18px",
          background: `linear-gradient(170deg, ${typeData.color}18 0%, rgba(20,20,35,0.92) 35%, rgba(15,15,28,0.96) 100%)`,
          backdropFilter: "blur(40px) saturate(1.4)",
          WebkitBackdropFilter: "blur(40px) saturate(1.4)",
          overflow: "hidden",
          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(0,0,0,0.3), 0 20px 60px rgba(0,0,0,0.5), 0 0 40px ${typeData.color}15`,
        }}>
          {/* Glass refraction overlay */}
          <div className="absolute inset-0 pointer-events-none rounded-[18px]"
            style={{
              background: `linear-gradient(135deg, rgba(255,255,255,0.08) 0%, transparent 40%, rgba(255,255,255,0.03) 60%, transparent 100%)`,
              zIndex: 10,
            }}
          />

          {/* Header glass panel */}
          <div className="flex items-center justify-between px-4 pt-3 pb-2 relative" style={{ zIndex: 5 }}>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-lg"
                style={{
                  background: "rgba(255,255,255,0.08)",
                  backdropFilter: "blur(8px)",
                  color: "rgba(255,255,255,0.7)",
                  fontSize: "9px", letterSpacing: "1px",
                  border: "1px solid rgba(255,255,255,0.08)",
                  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.1)",
                }}>
                BASIC
              </span>
              <span style={{ fontSize: "18px", color: "#fff", textShadow: "0 1px 3px rgba(0,0,0,0.5)", display: "inline-flex", alignItems: "center", gap: "2px" }}>
                {card.name}
                <ExLogo width={32} />
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.4)" }}>HP</span>
              <span style={{ fontSize: "20px", color: "#fff", textShadow: `0 0 10px ${typeData.color}40` }}>{card.hp || "0"}</span>
              <TypeIcon type={card.type} size={24} style={{ filter: `drop-shadow(0 0 6px ${typeData.color}40)` }} />
            </div>
          </div>

          {/* Image Area — glass bordered */}
          <div ref={imgContainerRef} className="relative mx-3 overflow-hidden"
            style={{
              height: "195px", borderRadius: "12px",
              border: `1.5px solid rgba(255,255,255,0.1)`,
              background: `linear-gradient(135deg, ${typeData.color}10, rgba(255,255,255,0.02))`,
              boxShadow: `inset 0 1px 0 rgba(255,255,255,0.08), 0 4px 20px rgba(0,0,0,0.3)`,
              cursor: !isComplete && card.image ? "move" : "inherit",
              transition: "height 0.3s ease",
            }}>
            {card.image ? (
              <img src={card.image} alt={card.name}
                className="absolute w-full h-full object-cover"
                style={{
                  transform: `translate(${card.imagePosition.x}px, ${card.imagePosition.y}px) scale(${card.imageScale})`,
                  pointerEvents: isComplete ? "none" : "auto",
                }}
                onMouseDown={handleImgMouseDown} draggable={false}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center"
                style={{ color: "rgba(255,255,255,0.2)", fontSize: "13px" }}>
                Paste photo here
              </div>
            )}
            {/* Image glass overlay edge */}
            <div className="absolute inset-0 pointer-events-none rounded-[11px]"
              style={{ boxShadow: "inset 0 0 30px rgba(0,0,0,0.2)" }}
            />
          </div>

          {/* Moves area — glass panels */}
          <div className="flex-1 flex flex-col justify-between px-3 pt-2 pb-1.5" style={{ minHeight: 0, zIndex: 2 }}>
            <div className="flex flex-col gap-1.5">
              {/* Ability: Immersify */}
              {hasMusic && spotifyMeta && (
                <div ref={abilityRef} className="rounded-lg px-3 py-2 relative overflow-hidden"
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    backdropFilter: "blur(8px)",
                    border: abilityCharging
                      ? `1px solid rgba(29,185,84,${0.15 + abilityChargePct * 0.5})`
                      : abilitySparkling
                        ? "1px solid rgba(29,185,84,0.8)"
                        : cardMode === "immersify"
                          ? "1px solid rgba(29,185,84,0.12)"
                          : "1px solid rgba(255,255,255,0.06)",
                    boxShadow: abilityCharging
                      ? `inset 0 1px 0 rgba(255,255,255,0.05), 0 0 ${12 + abilityChargePct * 20}px rgba(29,185,84,${0.1 + abilityChargePct * 0.35})`
                      : abilitySparkling
                        ? "0 0 30px rgba(29,185,84,0.5), 0 0 60px rgba(29,185,84,0.25)"
                        : cardMode === "immersify"
                          ? "inset 0 1px 0 rgba(255,255,255,0.05), 0 0 8px rgba(29,185,84,0.06)"
                          : "inset 0 1px 0 rgba(255,255,255,0.05)",
                    animation: !abilityCharging && !abilitySparkling ? "fadeSlideIn 0.4s ease both" : "none",
                    cursor: isComplete && card.image ? "pointer" : "default",
                    transition: "border 0.6s ease, box-shadow 0.6s ease",
                  }}
                >
                  {/* Narrow light-beam sweep — idle state only, only in immersify mode */}
                  {isComplete && card.image && !abilityCharging && !abilitySparkling && (
                    <div className="absolute inset-0 rounded-lg pointer-events-none"
                      style={{
                        background: "linear-gradient(100deg, transparent 0%, transparent 35%, rgba(29,185,84,0.04) 42%, rgba(29,185,84,0.10) 46%, rgba(29,185,84,0.16) 50%, rgba(29,185,84,0.10) 54%, rgba(29,185,84,0.04) 58%, transparent 65%, transparent 100%)",
                        backgroundSize: "300% 100%",
                        animation: "abilitySweepGlow 5s cubic-bezier(0.4, 0, 0.2, 1) infinite",
                        opacity: cardMode === "immersify" ? 1 : 0,
                        transition: "opacity 0.6s ease",
                      }}
                    />
                  )}
                  {/* Ability badge + name row */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 px-2 py-0.5 rounded"
                        style={{
                          background: `rgba(29,185,84,${0.15 + (abilityCharging ? abilityChargePct * 0.3 : 0)})`,
                          backdropFilter: "blur(8px)",
                          color: `rgba(29,185,84,${0.9 + (abilityCharging ? abilityChargePct * 0.1 : 0)})`,
                          fontSize: "9px",
                          letterSpacing: "0.5px",
                          border: `1px solid rgba(29,185,84,${0.2 + (abilityCharging ? abilityChargePct * 0.4 : 0)})`,
                          boxShadow: abilityCharging
                            ? `0 0 ${8 + abilityChargePct * 12}px rgba(29,185,84,${0.2 + abilityChargePct * 0.4}), inset 0 1px 0 rgba(255,255,255,0.1)`
                            : "0 0 8px rgba(29,185,84,0.1), inset 0 1px 0 rgba(255,255,255,0.1)",
                          transition: "all 0.1s ease",
                        }}>
                        Ability
                      </span>
                      <span style={{
                        fontSize: "14px",
                        color: abilityCharging ? `rgba(29,185,84,${0.9 + abilityChargePct * 0.1})` : "#1DB954",
                        textShadow: abilityCharging
                          ? `0 0 ${6 + abilityChargePct * 10}px rgba(29,185,84,${abilityChargePct * 0.6}), 0 1px 3px rgba(0,0,0,0.5)`
                          : "0 0 6px rgba(29,185,84,0.3), 0 1px 3px rgba(0,0,0,0.5)",
                        transition: "text-shadow 0.1s ease",
                      }}>
                        Immersify
                      </span>
                    </div>
                    {/* Hold-to-activate hint / Charging progress — same-width container */}
                    <div className="relative flex items-center" style={{ minWidth: 0 }}>
                      {/* Invisible sizing text — always rendered to reserve width */}
                      <span style={{
                        fontSize: "7.5px",
                        letterSpacing: "1.2px",
                        textTransform: "uppercase" as const,
                        visibility: "hidden",
                        whiteSpace: "nowrap",
                      }}>
                        Active
                      </span>
                      {/* Visible hint text — idle state */}
                      {isComplete && card.image && !abilityCharging && !abilitySparkling && (
                        <span className="absolute inset-0 flex items-center justify-end" style={{
                          fontSize: "7.5px",
                          letterSpacing: "1.2px",
                          textTransform: "uppercase" as const,
                          whiteSpace: "nowrap",
                          transition: "color 0.6s ease, text-shadow 0.6s ease",
                          color: cardMode === "immersify" ? "rgba(29,185,84,0.8)" : "rgba(29,185,84,0.55)",
                          animation: cardMode === "immersify" ? "none" : "holdHintPulse 4s ease-in-out infinite",
                          textShadow: cardMode === "immersify" ? "0 0 10px rgba(29,185,84,0.4)" : "0 0 8px rgba(29,185,84,0.25)",
                        }}>
                          {/* Both texts always present, crossfade with opacity */}
                          <span style={{
                            position: "absolute",
                            right: 0,
                            opacity: cardMode === "immersify" ? 1 : 0,
                            transition: "opacity 0.35s ease, transform 0.35s cubic-bezier(0.4, 0, 0.2, 1)",
                          }}>Active</span>
                          <span style={{
                            position: "absolute",
                            right: 0,
                            opacity: cardMode === "immersify" ? 0 : 1,
                            transition: "opacity 0.35s ease, transform 0.35s cubic-bezier(0.4, 0, 0.2, 1)",
                          }}>Idle</span>
                        </span>
                      )}
                      {/* Charging progress bar — fills the same width */}
                      {abilityCharging && (
                        <div className="absolute inset-0 flex items-center">
                          <div style={{ width: "100%", height: "3px", borderRadius: "2px", background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                            <div style={{
                              width: `${abilityChargePct * 100}%`,
                              height: "100%",
                              borderRadius: "2px",
                              background: `linear-gradient(90deg, rgba(29,185,84,0.6), rgba(29,185,84,${0.8 + abilityChargePct * 0.2}))`,
                              boxShadow: `0 0 ${4 + abilityChargePct * 6}px rgba(29,185,84,${0.3 + abilityChargePct * 0.4})`,
                              transition: "width 0.05s linear",
                            }} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  {/* Description */}
                  <p style={{ fontSize: "9px", color: "rgba(255,255,255,0.4)", lineHeight: "1.5", marginTop: "4px" }}>
                    {cardMode === "immersify"
                      ? <>Press and Hold to immerse into <span style={{ color: "rgba(255,255,255,0.75)" }}>{spotifyMeta.title}</span>
                        {spotifyMeta.artist && (<> by <span style={{ color: "rgba(255,255,255,0.6)" }}>{spotifyMeta.artist}</span></>)}.</>
                      : <>Press and Hold to immerse into <span style={{ color: "rgba(255,255,255,0.75)" }}>{spotifyMeta.title}</span>
                        {spotifyMeta.artist && (<> by <span style={{ color: "rgba(255,255,255,0.6)" }}>{spotifyMeta.artist}</span></>)}.</>
                    }
                  </p>
                </div>
              )}

              {card.moves.map((move, i) => (
                <div key={i} className="rounded-lg px-3 py-2"
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    backdropFilter: "blur(8px)",
                    border: "1px solid rgba(255,255,255,0.06)",
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.05)",
                    animation: `fadeSlideIn 0.4s ${i * 0.1}s ease both`,
                  }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {energyDots(move.energyCost)}
                      <span style={{ fontSize: "14px", color: "rgba(255,255,255,0.9)" }}>{move.name || "—"}</span>
                    </div>
                    <span style={{
                      fontSize: "16px", color: "#fff",
                      textShadow: `0 0 8px ${typeData.color}50`,
                    }}>{move.damage}</span>
                  </div>
                  {move.description && (
                    <p style={{ fontSize: "9px", color: "rgba(255,255,255,0.35)", lineHeight: "1.4", marginTop: "3px" }}>
                      {move.description}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Bottom info bar — frosted glass, single row */}
            <div className="flex items-center py-1.5 px-2 mt-auto rounded-lg"
              style={{
                background: "rgba(255,255,255,0.03)",
                backdropFilter: "blur(8px)",
                border: "1px solid rgba(255,255,255,0.05)",
              }}>
              {/* Weakness — fixed 30% */}
              <div className="flex items-center gap-1" style={{ width: "30%", flexShrink: 0, flexGrow: 0 }}>
                <span style={{ fontSize: "8px", color: "rgba(255,255,255,0.3)", whiteSpace: "nowrap" }}>weakness</span>
                {weakness ? (
                  <>
                    <TypeIcon type={weakness} size={16} style={{ filter: `drop-shadow(0 0 3px ${weaknessType!.color}30)` }} />
                    <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.6)" }}>+20</span>
                  </>
                ) : (
                  <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.2)" }}></span>
                )}
              </div>
              {/* Resistance — fixed 30% */}
              <div className="flex items-center justify-center gap-1" style={{ width: "30%", flexShrink: 0, flexGrow: 0 }}>
                <span style={{ fontSize: "8px", color: "rgba(255,255,255,0.3)", whiteSpace: "nowrap" }}>resistance</span>
                {resistance && resistanceType ? (
                  <>
                    <TypeIcon type={resistance} size={16} style={{ filter: `drop-shadow(0 0 3px ${resistanceType.color}30)` }} />
                    <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.6)" }}>-20</span>
                  </>
                ) : (
                  <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.2)" }}></span>
                )}
              </div>
              {/* Retreat — fixed 40% (accommodates 4 energy icons) */}
              <div className="flex items-center justify-end gap-1" style={{ width: "40%", flexShrink: 0, flexGrow: 0 }}>
                <span style={{ fontSize: "8px", color: "rgba(255,255,255,0.3)", whiteSpace: "nowrap" }}>retreat</span>
                {retreatDots()}
              </div>
            </div>

            {/* EX Rule — glass accent */}
            <div className="rounded-lg px-3 py-1.5 mb-1 mt-1 flex items-center gap-1 flex-wrap"
              style={{
                background: `linear-gradient(90deg, ${typeData.color}15, transparent)`,
                backdropFilter: "blur(6px)",
                borderLeft: `2px solid ${typeData.color}60`,
                border: `1px solid ${typeData.color}15`,
                boxShadow: `inset 0 1px 0 rgba(255,255,255,0.04), 0 0 15px ${typeData.color}08`,
              }}>
              <ExLogo width={20} />
              <span style={{ fontSize: "8px", color: typeData.color, filter: `drop-shadow(0 0 3px ${typeData.color}40)` }}>rule  </span>
              <span style={{ fontSize: "8px", color: "rgba(255,255,255,0.4)" }}>
                When your Pokémon <ExLogo width={14} style={{ verticalAlign: "middle", margin: "0 1px" }} /> is{" "}
                <strong style={{ color: "rgba(255,255,255,0.6)" }}>Knocked Out</strong>, your opponent gets 2 points.
              </span>
            </div>
          </div>
        </div>

        {/* Hold hint - removed, moved to App.tsx as tooltip next to Edit */}

        {/* 3D Tilt — Light reflection overlay */}
        {shineIntensity > 0.01 && (
          <div className="absolute inset-0 pointer-events-none rounded-[20px]"
            style={{
              zIndex: 20,
              background: `
                radial-gradient(
                  ellipse at ${shineX}% ${shineY}%,
                  rgba(255,255,255,${0.18 * shineIntensity}) 0%,
                  rgba(255,255,255,${0.08 * shineIntensity}) 30%,
                  transparent 70%
                )
              `,
              transition: isTilting ? "background 0.1s ease-out" : "background 0.6s ease",
            }}
          />
        )}
        {/* 3D Tilt — Edge light (specular highlight along the tilted edge) */}
        {shineIntensity > 0.05 && (
          <div className="absolute inset-0 pointer-events-none rounded-[20px]"
            style={{
              zIndex: 21,
              background: `linear-gradient(${shineAngle + 180}deg, rgba(255,255,255,${0.12 * shineIntensity}) 0%, transparent 40%)`,
              transition: isTilting ? "background 0.1s ease-out" : "background 0.6s ease",
            }}
          />
        )}
        {/* 3D Tilt — Rainbow/holographic iridescence band */}
        {shineIntensity > 0.1 && (
          <div className="absolute inset-0 pointer-events-none rounded-[20px]"
            style={{
              zIndex: 22,
              background: `linear-gradient(${shineAngle + 90}deg, 
                transparent 20%, 
                rgba(255,100,100,${0.04 * shineIntensity}) 30%, 
                rgba(100,255,100,${0.05 * shineIntensity}) 40%, 
                rgba(100,150,255,${0.06 * shineIntensity}) 50%, 
                rgba(255,100,255,${0.04 * shineIntensity}) 60%, 
                transparent 70%
              )`,
              mixBlendMode: "screen",
              transition: isTilting ? "background 0.1s ease-out" : "background 0.6s ease",
            }}
          />
        )}
      </div>
        </div>
      </div>

      <style>{`
        ${panKeyframesCSS}

        @property --card-border-angle {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }

        @keyframes cardBorderSpin {
          to { --card-border-angle: 360deg; }
        }

        @keyframes shimmerSweep {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }

        @keyframes pulse {
          0%, 100% { opacity: 0.5; transform: translateX(-50%) scale(1); }
          50% { opacity: 0.9; transform: translateX(-50%) scale(1.02); }
        }

        @keyframes eqBar {
          0% { height: 4px; }
          100% { height: 14px; }
        }

        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes cardShake {
          0% { transform: translate(0, 0) rotate(0deg); }
          25% { transform: translate(-1.5px, 0.5px) rotate(-0.3deg); }
          50% { transform: translate(1px, -0.5px) rotate(0.2deg); }
          75% { transform: translate(-0.5px, 1px) rotate(-0.15deg); }
          100% { transform: translate(1.5px, -0.5px) rotate(0.3deg); }
        }

        @keyframes cardGlowBurst {
          0% { transform: scale(1); }
          25% { transform: scale(0.9); }
          58% { transform: scale(0.9); }
          100% { transform: scale(1.15); }
        }

        @keyframes abilityGlowPulse {
          0% { opacity: 0; }
          30% { opacity: 1; }
          100% { opacity: 0.3; }
        }

        @keyframes holdHintPulse {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.85; }
        }

        @keyframes abilitySweepGlow {
          0% { background-position: 150% 0; }
          100% { background-position: -50% 0; }
        }
      `}</style>

      {/* Hidden Spotify embed host — kept in-tree to avoid document.body clutter */}
      <div
        ref={spotifyContainerRef}
        style={{
          position: "absolute",
          width: 0,
          height: 0,
          overflow: "hidden",
          opacity: 0,
          pointerEvents: "none",
        }}
      />
    </>
  );
}