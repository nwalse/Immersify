import defaultImage from "figma:asset/b367426ba1c96215e93dfa980504944c38736c3c.png";

export interface PokemonType {
  name: string;
  color: string;
  bgGradient: string;
  borderColor: string;
  icon: string;
  weakness: string[];
  resistance: string[];
}

export const POKEMON_TYPES: Record<string, PokemonType> = {
  Grass: {
    name: "Grass", color: "#4CAF50",
    bgGradient: "linear-gradient(135deg, #7BC74D 0%, #5A9E3E 50%, #3D7A2A 100%)",
    borderColor: "#3D7A2A", icon: "🌿",
    weakness: ["Fire"], resistance: ["Water"],
  },
  Fire: {
    name: "Fire", color: "#F44336",
    bgGradient: "linear-gradient(135deg, #FF6F43 0%, #E53935 50%, #C62828 100%)",
    borderColor: "#C62828", icon: "🔥",
    weakness: ["Water"], resistance: ["Metal"],
  },
  Water: {
    name: "Water", color: "#2196F3",
    bgGradient: "linear-gradient(135deg, #42A5F5 0%, #1E88E5 50%, #1565C0 100%)",
    borderColor: "#1565C0", icon: "💧",
    weakness: ["Lightning"], resistance: ["Fire"],
  },
  Lightning: {
    name: "Lightning", color: "#FFC107",
    bgGradient: "linear-gradient(135deg, #FFD54F 0%, #FFC107 50%, #FF8F00 100%)",
    borderColor: "#FF8F00", icon: "⚡",
    weakness: ["Fighting"], resistance: ["Metal"],
  },
  Psychic: {
    name: "Psychic", color: "#9C27B0",
    bgGradient: "linear-gradient(135deg, #CE93D8 0%, #AB47BC 50%, #7B1FA2 100%)",
    borderColor: "#7B1FA2", icon: "🔮",
    weakness: ["Darkness"], resistance: ["Fighting"],
  },
  Fighting: {
    name: "Fighting", color: "#D84315",
    bgGradient: "linear-gradient(135deg, #D4A56A 0%, #BF6A30 50%, #8D4E22 100%)",
    borderColor: "#8D4E22", icon: "👊",
    weakness: ["Psychic"], resistance: ["Lightning"],
  },
  Darkness: {
    name: "Darkness", color: "#37474F",
    bgGradient: "linear-gradient(135deg, #546E7A 0%, #37474F 50%, #1C2833 100%)",
    borderColor: "#1C2833", icon: "🌑",
    weakness: ["Fighting"], resistance: ["Psychic"],
  },
  Metal: {
    name: "Metal", color: "#9E9E9E",
    bgGradient: "linear-gradient(135deg, #CFD8DC 0%, #90A4AE 50%, #607D8B 100%)",
    borderColor: "#607D8B", icon: "⚙️",
    weakness: ["Fire"], resistance: ["Psychic"],
  },
  Dragon: {
    name: "Dragon", color: "#C49A2A",
    bgGradient: "linear-gradient(135deg, #F0D060 0%, #C49A2A 50%, #8B6914 100%)",
    borderColor: "#8B6914", icon: "🐉",
    weakness: ["Dragon"], resistance: ["Fire"],
  },
  Fairy: {
    name: "Fairy", color: "#EC407A",
    bgGradient: "linear-gradient(135deg, #F8BBD0 0%, #EC407A 50%, #C2185B 100%)",
    borderColor: "#C2185B", icon: "✨",
    weakness: ["Metal"], resistance: ["Darkness"],
  },
  Normal: {
    name: "Normal", color: "#BDBDBD",
    bgGradient: "linear-gradient(135deg, #EEEEEE 0%, #BDBDBD 50%, #9E9E9E 100%)",
    borderColor: "#9E9E9E", icon: "⭐",
    weakness: ["Fighting"], resistance: [],
  },
};

export type TypeName = keyof typeof POKEMON_TYPES;

export interface MoveData {
  name: string;
  damage: string;
  description: string;
  energyCost: number;
}

export interface CardData {
  name: string;
  hp: string;
  type: TypeName;
  image: string | null;
  imagePosition: { x: number; y: number };
  imageScale: number;
  imageOrientation: "horizontal" | "vertical";
  moves: MoveData[];
  retreatCost: number;
  spotifyUrl: string;
  audioFile: string | null;
  immersiveDuration: number; // total immersive animation duration in seconds
  spotifyLoggedIn: boolean; // whether user is logged into Spotify (full playback vs 30s preview)
}

export const DEFAULT_CARD: CardData = {
  name: "Snorlax",
  hp: "220",
  type: "Normal",
  image: defaultImage,
  imagePosition: { x: 180, y: 57},
  imageScale: 3,
  imageOrientation: "horizontal",
  moves: [{ name: "Tailbun Slam", damage: "150", description: "This pokemon is now asleep", energyCost: 3 }],
  retreatCost: 4,
  spotifyUrl: "https://open.spotify.com/track/36vmaZyO0iAE6FZ7287fg2?si=eaa01e87f371466b",
  audioFile: null,
  immersiveDuration: 30,
  spotifyLoggedIn: false,
};