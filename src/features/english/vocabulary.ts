/** Vocabulario de inglés para guitarristas, con un ejemplo por palabra. */

export type VocabCategory = "Guitarra" | "Ampli y equipo" | "Técnica" | "Música" | "Banda";

export interface Word {
  id: string;
  en: string;
  es: string;
  category: VocabCategory;
  example: string;
  exampleEs: string;
}

const w = (category: VocabCategory, en: string, es: string, example: string, exampleEs: string): Word => ({
  id: en.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, ""),
  en,
  es,
  category,
  example,
  exampleEs,
});

export const VOCABULARY: Word[] = [
  w("Guitarra", "neck", "mástil", "Slide your hand up the neck.", "Desliza la mano hacia arriba por el mástil."),
  w("Guitarra", "fretboard", "diapasón", "Learn the notes on the fretboard.", "Aprende las notas del diapasón."),
  w("Guitarra", "fret", "traste", "Press the string just behind the fret.", "Presiona la cuerda justo detrás del traste."),
  w("Guitarra", "headstock", "clavijero", "The brand logo is on the headstock.", "El logo de la marca está en el clavijero."),
  w("Guitarra", "tuning pegs", "clavijas", "Turn the tuning pegs slowly.", "Gira las clavijas despacio."),
  w("Guitarra", "nut", "cejuela", "The strings rest on the nut.", "Las cuerdas se apoyan en la cejuela."),
  w("Guitarra", "bridge", "puente", "Rest your palm near the bridge.", "Apoya la palma cerca del puente."),
  w("Guitarra", "pickup", "pastilla", "Switch to the neck pickup for a warmer tone.", "Cambia a la pastilla del mástil para un tono más cálido."),
  w("Guitarra", "pickup selector", "selector de pastillas", "Move the pickup selector to the middle.", "Mueve el selector de pastillas al centro."),
  w("Guitarra", "strings", "cuerdas", "I need to change my strings.", "Necesito cambiar mis cuerdas."),
  w("Guitarra", "pick", "púa", "I always lose my pick.", "Siempre pierdo mi púa."),
  w("Guitarra", "strap", "correa", "Adjust the strap so the guitar sits higher.", "Ajusta la correa para que la guitarra quede más alta."),
  w("Guitarra", "whammy bar", "palanca de trémolo", "Use the whammy bar for a dive.", "Usa la palanca para hacer una caída."),
  w("Guitarra", "input jack", "entrada de cable", "Plug the cable into the input jack.", "Conecta el cable en la entrada."),
  w("Ampli y equipo", "amplifier", "amplificador", "Turn on the amplifier last.", "Enciende el amplificador de último."),
  w("Ampli y equipo", "gain", "ganancia", "Too much gain makes the sound muddy.", "Demasiada ganancia ensucia el sonido."),
  w("Ampli y equipo", "treble", "agudos", "Lower the treble if it sounds harsh.", "Baja los agudos si suena chillón."),
  w("Ampli y equipo", "bass", "graves", "Add some bass for a fuller sound.", "Sube un poco los graves para un sonido más lleno."),
  w("Ampli y equipo", "reverb", "reverberación", "A little reverb adds space.", "Un poco de reverb da espacio."),
  w("Ampli y equipo", "delay", "delay / eco", "Set the delay to the song's tempo.", "Ajusta el delay al tempo de la canción."),
  w("Ampli y equipo", "pedal", "pedal", "Step on the pedal for the solo.", "Pisa el pedal para el solo."),
  w("Ampli y equipo", "cable", "cable", "This cable is making noise.", "Este cable está haciendo ruido."),
  w("Ampli y equipo", "distortion", "distorsión", "Rock rhythm parts often use distortion.", "Las bases de rock suelen usar distorsión."),
  w("Ampli y equipo", "clean tone", "sonido limpio", "Use a clean tone for the intro.", "Usa sonido limpio para la intro."),
  w("Ampli y equipo", "feedback", "acople", "Step away from the amp to stop the feedback.", "Aléjate del ampli para parar el acople."),
  w("Ampli y equipo", "knob", "perilla", "Turn the volume knob up a little.", "Sube un poco la perilla del volumen."),
  w("Técnica", "strum", "rasguear", "Strum down on every beat.", "Rasguea hacia abajo en cada tiempo."),
  w("Técnica", "pluck", "puntear", "Pluck each string separately.", "Puntea cada cuerda por separado."),
  w("Técnica", "alternate picking", "púa alternada", "Alternate picking helps you play faster.", "La púa alternada te ayuda a tocar más rápido."),
  w("Técnica", "bend", "bend / estirar", "Bend the note up a whole step.", "Estira la nota un tono entero."),
  w("Técnica", "slide", "deslizar", "Slide from the fifth to the seventh fret.", "Desliza del quinto al séptimo traste."),
  w("Técnica", "hammer-on", "ligado ascendente", "Do a hammer-on with your ring finger.", "Haz un ligado con el dedo anular."),
  w("Técnica", "pull-off", "ligado descendente", "A pull-off sounds smoother than picking.", "Un pull-off suena más suave que usar la púa."),
  w("Técnica", "palm mute", "apagado con la palma", "Keep the palm mute tight and short.", "Mantén el palm mute corto y apretado."),
  w("Técnica", "vibrato", "vibrato", "Add vibrato at the end of the phrase.", "Agrega vibrato al final de la frase."),
  w("Técnica", "fingering", "digitación", "This fingering is easier for me.", "Esta digitación me resulta más fácil."),
  w("Música", "chord", "acorde", "Play a G chord.", "Toca un acorde de Sol."),
  w("Música", "power chord", "power chord / quinta", "The song is just three power chords.", "La canción son solo tres power chords."),
  w("Música", "scale", "escala", "Practice the pentatonic scale every day.", "Practica la escala pentatónica todos los días."),
  w("Música", "key", "tonalidad", "What key is this song in?", "¿En qué tonalidad está esta canción?"),
  w("Música", "riff", "riff", "That riff is easy to remember.", "Ese riff es fácil de recordar."),
  w("Música", "solo", "solo", "I'm learning the guitar solo.", "Estoy aprendiendo el solo de guitarra."),
  w("Música", "tempo", "tempo", "Let's slow down the tempo.", "Bajemos el tempo."),
  w("Música", "beat", "pulso / tiempo", "Count four beats before we start.", "Cuenta cuatro tiempos antes de empezar."),
  w("Música", "bar", "compás", "Repeat the last two bars.", "Repite los dos últimos compases."),
  w("Música", "in tune", "afinado", "Is my guitar in tune?", "¿Mi guitarra está afinada?"),
  w("Música", "out of tune", "desafinado", "The B string is out of tune.", "La cuerda Si está desafinada."),
  w("Música", "sharp", "sostenido / alto", "Your E string is a little sharp.", "Tu cuerda Mi está un poco alta."),
  w("Música", "flat", "bemol / bajo", "That note sounds flat.", "Esa nota suena baja."),
  w("Música", "verse", "estrofa", "The verse is quiet and clean.", "La estrofa es suave y limpia."),
  w("Música", "chorus", "coro", "Everyone sings in the chorus.", "Todos cantan en el coro."),
  w("Música", "lyrics", "letra", "I don't know the lyrics yet.", "Todavía no me sé la letra."),
  w("Banda", "band", "banda", "We started a band last year.", "Armamos una banda el año pasado."),
  w("Banda", "bandmate", "compañero de banda", "My bandmate plays the drums.", "Mi compañero de banda toca la batería."),
  w("Banda", "rehearsal", "ensayo", "Rehearsal starts at seven.", "El ensayo empieza a las siete."),
  w("Banda", "gig", "toque / concierto", "We have a gig on Friday.", "Tenemos un toque el viernes."),
  w("Banda", "setlist", "lista de canciones", "Put the fast songs at the end of the setlist.", "Pon las canciones rápidas al final de la lista."),
  w("Banda", "soundcheck", "prueba de sonido", "The soundcheck took an hour.", "La prueba de sonido tomó una hora."),
  w("Banda", "stage", "escenario", "There isn't much space on the stage.", "No hay mucho espacio en el escenario."),
  w("Banda", "crowd", "público", "The crowd loved the last song.", "Al público le encantó la última canción."),
  w("Banda", "jam session", "zapada", "Come to the jam session tonight.", "Ven a la zapada esta noche."),
  w("Banda", "cover", "cover / versión", "We play covers and a few originals.", "Tocamos covers y algunas propias."),
];

export const VOCAB_CATEGORIES: VocabCategory[] = ["Guitarra", "Ampli y equipo", "Técnica", "Música", "Banda"];
