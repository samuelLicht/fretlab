import {
  AudioLines,
  Gauge,
  GraduationCap,
  Languages,
  Library,
  Link2,
  Music2,
  Orbit,
  SlidersHorizontal,
  Timer,
  type LucideIcon,
} from "lucide-react";

export interface FeatureModule {
  id: string;
  path: string;
  label: string;
  description: string;
  icon: LucideIcon;
  phase: 1 | 2 | 3 | 4 | 5;
}

export const MODULES: FeatureModule[] = [
  {
    id: "library",
    path: "/",
    label: "Biblioteca",
    description: "Tus canciones con sus tablaturas, enlaces y presets del ampli.",
    icon: Library,
    phase: 1,
  },
  {
    id: "tabs",
    path: "/tabs",
    label: "Tablaturas",
    description: "Abre archivos Guitar Pro o MusicXML y reprodúcelos con MIDI.",
    icon: Music2,
    phase: 1,
  },
  {
    id: "metronome",
    path: "/metronomo",
    label: "Metrónomo",
    description: "Tempo preciso con acentos y compases.",
    icon: Gauge,
    phase: 1,
  },
  {
    id: "tuner",
    path: "/afinador",
    label: "Afinador",
    description: "Afina con el micrófono del PC frente al ampli.",
    icon: AudioLines,
    phase: 1,
  },
  {
    id: "amp",
    path: "/ampli",
    label: "Ampli",
    description: "Presets del Fender Champion II 25 por canción.",
    icon: SlidersHorizontal,
    phase: 1,
  },
  {
    id: "practice",
    path: "/practica",
    label: "Práctica",
    description: "Sesión diaria de 1 hora por bloques y racha de días.",
    icon: Timer,
    phase: 2,
  },
  {
    id: "lessons",
    path: "/lecciones",
    label: "Lecciones",
    description: "Power chords, palm mute, pentatónica y más.",
    icon: GraduationCap,
    phase: 2,
  },
  {
    id: "connector",
    path: "/conector",
    label: "Conector",
    description: "Pega un link de Spotify o YouTube y busca la tablatura.",
    icon: Link2,
    phase: 3,
  },
  {
    id: "visualizer",
    path: "/visualizador",
    label: "Visualizador",
    description: "Formas 3D que reaccionan a tu guitarra.",
    icon: Orbit,
    phase: 4,
  },
  {
    id: "english",
    path: "/ingles",
    label: "Inglés",
    description: "Vocabulario musical, ejercicios y misiones.",
    icon: Languages,
    phase: 5,
  },
];
