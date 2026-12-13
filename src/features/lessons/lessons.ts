/**
 * Lecciones incluidas en Fretlab. Todos los ejercicios son originales y están
 * escritos en alphaTex para que se puedan ver y escuchar en el visor.
 */

export type LessonCategory = "Calentamiento" | "Acordes" | "Escalas" | "Técnica" | "Riffs";

export interface AmpTone {
  voice: number;
  gain: number;
  fxSelect: number;
}

export interface Lesson {
  id: string;
  title: string;
  category: LessonCategory;
  level: 1 | 2 | 3;
  summary: string;
  steps: string[];
  startBpm: number;
  targetBpm: number;
  tone: AmpTone;
  /** Cuerpo de la tab (sin \tempo ni encabezado de pista). */
  body: string;
}

export const CATEGORY_ORDER: LessonCategory[] = ["Calentamiento", "Acordes", "Escalas", "Técnica", "Riffs"];

const CLEAN: AmpTone = { voice: 4, gain: 3, fxSelect: 9 };
const CRUNCH: AmpTone = { voice: 7, gain: 6, fxSelect: 10 };
const HIGH_GAIN: AmpTone = { voice: 10, gain: 6, fxSelect: 1 };

export const LESSONS: Lesson[] = [
  {
    id: "cromatico",
    title: "Calentamiento cromático 1-2-3-4",
    category: "Calentamiento",
    level: 1,
    summary: "Un dedo por traste en las seis cuerdas, subiendo y bajando. Despierta la mano izquierda.",
    steps: [
      "Dedo 1 en el traste 1, dedo 2 en el 2, y así hasta el 4.",
      "Deja cada dedo apoyado hasta que lo necesites en otra cuerda.",
      "Alterna la púa: abajo, arriba, abajo, arriba.",
      "Sube 5 BPM solo cuando salga limpio dos veces seguidas.",
    ],
    startBpm: 60,
    targetBpm: 120,
    tone: CLEAN,
    body: `:8 1.6 2.6 3.6 4.6 1.5 2.5 3.5 4.5 | 1.4 2.4 3.4 4.4 1.3 2.3 3.3 4.3 |
1.2 2.2 3.2 4.2 1.1 2.1 3.1 4.1 | 4.1 3.1 2.1 1.1 4.2 3.2 2.2 1.2 |
4.3 3.3 2.3 1.3 4.4 3.4 2.4 1.4 | 4.5 3.5 2.5 1.5 4.6 3.6 2.6 1.6 |`,
  },
  {
    id: "pua-alternada",
    title: "Púa alternada en semicorcheas",
    category: "Calentamiento",
    level: 1,
    summary: "Cuatro golpes por nota para fijar el movimiento abajo-arriba de la muñeca.",
    steps: [
      "Mueve la muñeca, no el brazo, en golpes cortos.",
      "Empieza siempre cada grupo de cuatro con púa hacia abajo.",
      "Apaga las cuerdas que no tocas con la palma y los dedos sobrantes.",
    ],
    startBpm: 60,
    targetBpm: 110,
    tone: CLEAN,
    body: `:16 5.5 5.5 5.5 5.5 7.5 7.5 7.5 7.5 8.5 8.5 8.5 8.5 7.5 7.5 7.5 7.5 |
5.4 5.4 5.4 5.4 7.4 7.4 7.4 7.4 8.4 8.4 8.4 8.4 7.4 7.4 7.4 7.4 |
5.3 5.3 5.3 5.3 7.3 7.3 7.3 7.3 9.3 9.3 9.3 9.3 7.3 7.3 7.3 7.3 |
:2 5.5 r |`,
  },
  {
    id: "acordes-abiertos",
    title: "Acordes abiertos: Mi menor, Sol, Do y Re",
    category: "Acordes",
    level: 1,
    summary: "Los cuatro acordes que aparecen en cientos de canciones, con cambios en negras.",
    steps: [
      "Arma cada acorde y toca cuerda por cuerda para revisar que todas suenen.",
      "Practica el cambio sin rasguear: forma, suelta, forma.",
      "Rasguea cuatro veces cada acorde sin parar entre cambios.",
      "Si un cambio cuesta, repite solo ese par de acordes.",
    ],
    startBpm: 60,
    targetBpm: 100,
    tone: CLEAN,
    body: `:4 (0.6 2.5 2.4 0.3 0.2 0.1) (0.6 2.5 2.4 0.3 0.2 0.1) (0.6 2.5 2.4 0.3 0.2 0.1) (0.6 2.5 2.4 0.3 0.2 0.1) |
(3.6 2.5 0.4 0.3 0.2 3.1) (3.6 2.5 0.4 0.3 0.2 3.1) (3.6 2.5 0.4 0.3 0.2 3.1) (3.6 2.5 0.4 0.3 0.2 3.1) |
(3.5 2.4 0.3 1.2 0.1) (3.5 2.4 0.3 1.2 0.1) (3.5 2.4 0.3 1.2 0.1) (3.5 2.4 0.3 1.2 0.1) |
(0.4 2.3 3.2 2.1) (0.4 2.3 3.2 2.1) (0.4 2.3 3.2 2.1) (0.4 2.3 3.2 2.1) |`,
  },
  {
    id: "power-chords",
    title: "Power chords en la 6ª y la 5ª cuerda",
    category: "Acordes",
    level: 1,
    summary: "La base del rock: raíz y quinta. Misma forma, la mueves por el mástil.",
    steps: [
      "Dedo 1 en la raíz y dedo 3 dos trastes más arriba en la cuerda siguiente.",
      "Toca solo esas dos cuerdas; apaga el resto con el dedo 1.",
      "Mueve la forma sin levantar del todo los dedos para cambiar más rápido.",
    ],
    startBpm: 70,
    targetBpm: 120,
    tone: CRUNCH,
    body: `:8 (0.6 2.5) (0.6 2.5) (0.6 2.5) (0.6 2.5) (3.6 5.5) (3.6 5.5) (5.6 7.5) (5.6 7.5) |
(5.5 7.4) (5.5 7.4) (5.5 7.4) (5.5 7.4) (3.5 5.4) (3.5 5.4) (5.6 7.5) (5.6 7.5) |
(0.6 2.5) (0.6 2.5) (0.6 2.5) (0.6 2.5) (3.6 5.5) (3.6 5.5) (5.6 7.5) (5.6 7.5) |
:2 (0.6 2.5) r |`,
  },
  {
    id: "palm-mute",
    title: "Palm mute con power chords",
    category: "Acordes",
    level: 2,
    summary: "Apaga la cuerda grave con la palma y abre los acordes para dar contraste.",
    steps: [
      "Apoya el canto de la mano justo sobre el puente, sin aplastar las cuerdas.",
      "Busca un sonido corto y con cuerpo, no un golpe sordo.",
      "Levanta la palma solo en los acordes para que suenen abiertos.",
    ],
    startBpm: 80,
    targetBpm: 140,
    tone: HIGH_GAIN,
    body: `:8 0.6{pm} 0.6{pm} 0.6{pm} 0.6{pm} (3.6 5.5) (3.6 5.5) 0.6{pm} 0.6{pm} |
0.6{pm} 0.6{pm} 0.6{pm} 0.6{pm} (5.6 7.5) (5.6 7.5) (3.6 5.5) r |
0.6{pm} 0.6{pm} 0.6{pm} 0.6{pm} (3.6 5.5) (3.6 5.5) 0.6{pm} 0.6{pm} |
0.6{pm} 0.6{pm} (5.6 7.5) 0.6{pm} (7.6 9.5) (7.6 9.5) (5.6 7.5) r |`,
  },
  {
    id: "pentatonica-la",
    title: "Pentatónica menor de La, posición 1",
    category: "Escalas",
    level: 1,
    summary: "La escala más usada en solos de rock y blues, en el traste 5.",
    steps: [
      "Dedo 1 en el traste 5; usa el 3 o el 4 para los trastes 7 y 8.",
      "Di el nombre de la nota raíz (La) cada vez que la tocas.",
      "Sube y baja sin pausa entre cuerdas.",
    ],
    startBpm: 60,
    targetBpm: 120,
    tone: CRUNCH,
    body: `:8 5.6 8.6 5.5 7.5 5.4 7.4 5.3 7.3 | 5.2 8.2 5.1 8.1 8.1 5.1 8.2 5.2 |
7.3 5.3 7.4 5.4 7.5 5.5 8.6 5.6 | :2 5.6 r |`,
  },
  {
    id: "ligados",
    title: "Hammer-ons y pull-offs",
    category: "Técnica",
    level: 2,
    summary: "Notas que suenan sin volver a usar la púa. Hacen que el fraseo fluya.",
    steps: [
      "Hammer-on: golpea la cuerda con la yema, firme y cerca del traste.",
      "Pull-off: tira de la cuerda un poco hacia abajo al soltarla.",
      "Ambas notas deben sonar con el mismo volumen.",
    ],
    startBpm: 60,
    targetBpm: 110,
    tone: CRUNCH,
    body: `:8 5.3{h} 7.3 5.3{h} 7.3 5.2{h} 8.2 5.2{h} 8.2 | 7.3{h} 5.3 7.3{h} 5.3 8.2{h} 5.2 8.2{h} 5.2 |
5.1{h} 8.1 8.1{h} 5.1 8.2{h} 5.2 7.3{h} 5.3 | :2 5.3 r |`,
  },
  {
    id: "slides",
    title: "Slides entre posiciones",
    category: "Técnica",
    level: 2,
    summary: "Desliza el dedo sin soltar la presión para unir dos notas.",
    steps: [
      "Mantén la presión mientras viajas; si aflojas, la nota se corta.",
      "Mira el traste de llegada antes de moverte.",
      "Practica primero en negras y luego en corcheas.",
    ],
    startBpm: 60,
    targetBpm: 100,
    tone: CRUNCH,
    body: `:4 5.3{sl} 7.3 7.3{sl} 9.3 | 9.3{sl} 7.3 7.3{sl} 5.3 |
:8 7.5 5.5{sl} 7.5 5.4 7.4{sl} 9.4 7.4 r | :2 5.3 r |`,
  },
  {
    id: "bends",
    title: "Bends afinados",
    category: "Técnica",
    level: 3,
    summary: "Primero escuchas la nota de referencia y luego la alcanzas estirando la cuerda.",
    steps: [
      "Empuja con tres dedos juntos (1, 2 y 3), no con uno solo.",
      "El giro sale de la muñeca, como girar una perilla.",
      "Compara el bend con la nota de referencia: deben sonar igual.",
    ],
    startBpm: 60,
    targetBpm: 90,
    tone: CRUNCH,
    body: `:4 9.3 7.3{b (0 4)} 9.3 7.3{b (0 4)} | 10.2 8.2{b (0 4)} 10.2 8.2{b (0 4)} |
8.3 7.3{b (0 2)} 8.3 7.3{b (0 2)} | :2 7.3{b (0 4 4 0)} r |`,
  },
  {
    id: "vibrato",
    title: "Vibrato controlado",
    category: "Técnica",
    level: 3,
    summary: "Le da vida a las notas largas. Busca un movimiento parejo, ni muy rápido ni muy lento.",
    steps: [
      "Haz pequeños bends repetidos desde la muñeca.",
      "Sigue el pulso: por ejemplo, cuatro oscilaciones por tiempo.",
      "Prueba vibrato al final de un bend sin perder la afinación.",
    ],
    startBpm: 60,
    targetBpm: 80,
    tone: CRUNCH,
    body: `:2 7.3{v} 8.2{v} | 5.1{v} 8.1{v} | :2 7.3{b (0 4) v} r | :1 5.2{v} |`,
  },
  {
    id: "riff-rock-mi",
    title: "Riff de rock en Mi",
    category: "Riffs",
    level: 2,
    summary: "Un riff original que junta palm mute, pentatónica de Mi y power chords.",
    steps: [
      "Toca primero solo las notas apagadas de la cuerda 6 para fijar el ritmo.",
      "Añade las notas del traste 3 y 5 sin perder el palm mute.",
      "Al final, suelta la palma en los acordes para que el riff respire.",
    ],
    startBpm: 80,
    targetBpm: 130,
    tone: HIGH_GAIN,
    body: `:8 0.6{pm} 0.6{pm} 3.6 0.6{pm} 5.6 0.6{pm} 3.6 0.6{pm} | 0.6{pm} 0.6{pm} 3.6 0.6{pm} (5.6 7.5) (5.6 7.5) (3.6 5.5) r |
0.6{pm} 0.6{pm} 3.6 0.6{pm} 5.6 0.6{pm} 3.6 0.6{pm} | 0.6{pm} 0.6{pm} 3.6 0.6{pm} (7.6 9.5) (5.6 7.5) (3.6 5.5) (0.6 2.5) |`,
  },
];

/** Tab completa en alphaTex para un tempo dado. */
export function lessonTex(lesson: Lesson, bpm: number = lesson.startBpm): string {
  return `\\title "${lesson.title}"
\\tempo ${Math.round(bpm)}
\\track "Guitarra"
\\staff {tabs}
\\ts (4 4)
${lesson.body}
`;
}

export const findLesson = (id: string) => LESSONS.find((l) => l.id === id);

/** Primera lección sin dominar, en el orden del curso. */
export function nextLesson(mastered: Set<string>): Lesson | null {
  return LESSONS.find((l) => !mastered.has(l.id)) ?? null;
}
