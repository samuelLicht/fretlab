/** Ayudas para escribir tablaturas en alphaTex, el formato de texto de alphaTab. */

export const NEW_TAB_TEMPLATE = `\\title "Mi riff"
\\tempo 90
\\track "Guitarra"
\\staff {tabs}
\\ts (4 4)

// Cada nota es traste.cuerda (la 6 es la Mi grave). | separa compases.
:8 0.6 0.6 3.6 0.6 5.6 0.6 3.6 0.6 |
:8 0.6{pm} 0.6{pm} 0.6{pm} 0.6{pm} (5.6 7.5) r :4 r |
`;

export interface TexSnippet {
  label: string;
  text: string;
  hint: string;
}

export const SNIPPETS: TexSnippet[] = [
  { label: "Compás", text: " |\n", hint: "Cierra el compás y empieza otro" },
  { label: "Corchea", text: ":8 ", hint: "Las notas siguientes duran 1/8" },
  { label: "Negra", text: ":4 ", hint: "Las notas siguientes duran 1/4" },
  { label: "Semicorchea", text: ":16 ", hint: "Las notas siguientes duran 1/16" },
  { label: "Power chord", text: "(5.6 7.5) ", hint: "Quinta sobre la 6ª cuerda" },
  { label: "Palm mute", text: "0.6{pm} ", hint: "Nota apagada con la palma" },
  { label: "Bend", text: "7.3{b (0 4)} ", hint: "Bend de un tono" },
  { label: "Hammer-on", text: "5.3{h} 7.3 ", hint: "Ligado ascendente" },
  { label: "Slide", text: "5.3{sl} 7.3 ", hint: "Deslizar al siguiente traste" },
  { label: "Vibrato", text: "7.2{v} ", hint: "Vibrato en la nota" },
  { label: "Muerta", text: "x.6 ", hint: "Nota muerta (rasgueo apagado)" },
  { label: "Silencio", text: "r ", hint: "Silencio con la duración actual" },
];

export const CHEATSHEET: { syntax: string; meaning: string }[] = [
  { syntax: "3.6", meaning: "Traste 3 en la cuerda 6 (Mi grave). La 1 es la Mi aguda." },
  { syntax: ":4  :8  :16", meaning: "Cambia la duración: negra, corchea, semicorchea." },
  { syntax: "(5.6 7.5 7.4)", meaning: "Acorde: notas que suenan juntas." },
  { syntax: "r", meaning: "Silencio." },
  { syntax: "|", meaning: "Fin del compás." },
  { syntax: "{pm} {h} {sl} {v}", meaning: "Palm mute, hammer-on/pull-off, slide, vibrato." },
  { syntax: "{b (0 4)}", meaning: "Bend: 4 = un tono, 2 = medio tono." },
  { syntax: "\\tempo 90", meaning: "Tempo en BPM al inicio de la tab." },
  { syntax: "// texto", meaning: "Comentario que no suena." },
];

/** Inserta un fragmento en la posición del cursor y devuelve el nuevo texto y cursor. */
export function insertAt(text: string, start: number, end: number, snippet: string) {
  const next = text.slice(0, start) + snippet + text.slice(end);
  return { text: next, cursor: start + snippet.length };
}

/** Lee el título declarado con \title, si lo hay. */
export function texTitle(tex: string): string | null {
  const match = /\\title\s+"([^"]*)"/.exec(tex);
  return match ? match[1].trim() || null : null;
}

/** Cambia (o añade) el \tempo de una tab alphaTex. */
export function withTempo(tex: string, bpm: number): string {
  const value = Math.round(bpm);
  if (/\\tempo\s+\d+/.test(tex)) return tex.replace(/\\tempo\s+\d+/, `\\tempo ${value}`);
  return `\\tempo ${value}\n${tex}`;
}
