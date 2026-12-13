/** Conversaciones guiadas: tú eliges la respuesta y la otra persona reacciona. */

export interface DialogueOption {
  en: string;
  es: string;
  /** La mejor respuesta suma un punto. */
  best: boolean;
  feedback: string;
  next: string | null;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  en: string;
  es: string;
  options: DialogueOption[];
}

export interface Dialogue {
  id: string;
  title: string;
  scene: string;
  level: 1 | 2 | 3;
  start: string;
  nodes: DialogueNode[];
}

export const DIALOGUES: Dialogue[] = [
  {
    id: "music-store",
    title: "En la tienda de música",
    scene: "Vas a comprar cuerdas nuevas para tu guitarra eléctrica.",
    level: 1,
    start: "hello",
    nodes: [
      {
        id: "hello",
        speaker: "Clerk",
        en: "Hi there! Can I help you find anything?",
        es: "¡Hola! ¿Te ayudo a encontrar algo?",
        options: [
          { en: "Yes, I'm looking for electric guitar strings.", es: "Sí, busco cuerdas para guitarra eléctrica.", best: true, feedback: "Perfecto: claro y amable.", next: "gauge" },
          { en: "I want strings.", es: "Quiero cuerdas.", best: false, feedback: "Se entiende, pero suena seco. \"I'm looking for…\" es más natural.", next: "gauge" },
          { en: "Yes, I looking strings.", es: "(con error)", best: false, feedback: "Falta el verbo: \"I'm looking for strings\".", next: "gauge" },
        ],
      },
      {
        id: "gauge",
        speaker: "Clerk",
        en: "Sure. What gauge do you usually use?",
        es: "Claro. ¿Qué calibre usas normalmente?",
        options: [
          { en: "I usually play tens, but I'd like to try nines.", es: "Normalmente uso 10, pero quiero probar 9.", best: true, feedback: "Muy bien: \"tens\" y \"nines\" es como hablan los guitarristas.", next: "price" },
          { en: "I don't know. What do you recommend for beginners?", es: "No sé. ¿Qué recomiendas para principiantes?", best: true, feedback: "Excelente pregunta; pedir recomendación es muy natural.", next: "recommend" },
          { en: "The thin ones, please.", es: "Las delgadas, por favor.", best: false, feedback: "Funciona, pero \"light gauge\" es el término correcto.", next: "recommend" },
        ],
      },
      {
        id: "recommend",
        speaker: "Clerk",
        en: "Most people start with nines or tens. Tens are a good balance.",
        es: "La mayoría empieza con 9 o 10. Las 10 son un buen equilibrio.",
        options: [
          { en: "Great, I'll take a pack of tens.", es: "Genial, llevo un paquete de 10.", best: true, feedback: "\"I'll take…\" es la forma típica de decidir una compra.", next: "price" },
          { en: "Ok tens.", es: "Ok, 10.", best: false, feedback: "Muy corto. Prueba \"I'll take the tens\".", next: "price" },
        ],
      },
      {
        id: "price",
        speaker: "Clerk",
        en: "That's twelve dollars. Do you need picks too?",
        es: "Son doce dólares. ¿Necesitas púas también?",
        options: [
          { en: "Yes, could I get three medium picks?", es: "Sí, ¿me das tres púas medianas?", best: true, feedback: "\"Could I get…\" es una forma educada de pedir.", next: "bye" },
          { en: "No, thanks. That's all.", es: "No, gracias. Eso es todo.", best: true, feedback: "Natural y educado.", next: "bye" },
        ],
      },
      {
        id: "bye",
        speaker: "Clerk",
        en: "Here you go. Have fun playing!",
        es: "Aquí tienes. ¡Diviértete tocando!",
        options: [{ en: "Thanks, have a good day!", es: "¡Gracias, que tengas buen día!", best: true, feedback: "¡Conversación completa!", next: null }],
      },
    ],
  },
  {
    id: "rehearsal",
    title: "Primer ensayo con la banda",
    scene: "Llegas al ensayo y la baterista te pregunta cómo vas con la canción.",
    level: 2,
    start: "ready",
    nodes: [
      {
        id: "ready",
        speaker: "Drummer",
        en: "Hey! Did you have time to learn the new song?",
        es: "¡Hola! ¿Tuviste tiempo de aprender la canción nueva?",
        options: [
          { en: "Mostly. I know the riff, but the solo is still hard for me.", es: "Casi. Me sé el riff, pero el solo todavía me cuesta.", best: true, feedback: "Muy bien: \"still hard for me\" es natural.", next: "tempo" },
          { en: "Yes, I learned all.", es: "Sí, aprendí todo.", best: false, feedback: "Se dice \"I learned all of it\" o \"I learned the whole song\".", next: "tempo" },
        ],
      },
      {
        id: "tempo",
        speaker: "Drummer",
        en: "No worries. Do you want me to play it slower the first time?",
        es: "Tranquilo. ¿Quieres que la toque más lento la primera vez?",
        options: [
          { en: "Yes, please. Could we try it at about 90 BPM?", es: "Sí, por favor. ¿Probamos a unos 90 BPM?", best: true, feedback: "Pedir un tempo concreto ayuda mucho en un ensayo.", next: "count" },
          { en: "Slow, slow.", es: "Lento, lento.", best: false, feedback: "Mejor una frase completa: \"Yes, a little slower, please\".", next: "count" },
        ],
      },
      {
        id: "count",
        speaker: "Drummer",
        en: "Sure. I'll count you in. One, two, three, four!",
        es: "Claro. Te cuento la entrada. ¡Uno, dos, tres, cuatro!",
        options: [
          { en: "Wait, I need to tune my B string first.", es: "Espera, primero tengo que afinar la cuerda Si.", best: true, feedback: "Perfecto vocabulario: \"tune my B string\".", next: "after" },
          { en: "Let's go!", es: "¡Vamos!", best: true, feedback: "¡A tocar!", next: "after" },
        ],
      },
      {
        id: "after",
        speaker: "Drummer",
        en: "That sounded good! Maybe a bit less gain on the verse?",
        es: "¡Sonó bien! ¿Quizá un poco menos de ganancia en la estrofa?",
        options: [
          { en: "Good idea. I'll switch to a cleaner tone for the verse.", es: "Buena idea. Cambio a un tono más limpio en la estrofa.", best: true, feedback: "Excelente: usas \"switch to\" y \"cleaner tone\".", next: "end" },
          { en: "No, I like it like this.", es: "No, me gusta así.", best: false, feedback: "Válido, aunque en banda conviene negociar: \"Let's try both and compare\".", next: "end" },
        ],
      },
      {
        id: "end",
        speaker: "Drummer",
        en: "Nice. Let's take it from the top!",
        es: "Bien. ¡Vamos desde el principio!",
        options: [{ en: "Ready when you are.", es: "Listo cuando quieras.", best: true, feedback: "¡Conversación completa!", next: null }],
      },
    ],
  },
  {
    id: "soundcheck",
    title: "Prueba de sonido",
    scene: "El ingeniero de sonido te habla desde la consola antes del toque.",
    level: 2,
    start: "line",
    nodes: [
      {
        id: "line",
        speaker: "Engineer",
        en: "Okay, guitar. Can you play something with your normal volume?",
        es: "Bien, guitarra. ¿Puedes tocar algo con tu volumen normal?",
        options: [
          { en: "Sure. Here's my rhythm sound, and then my solo sound.", es: "Claro. Este es mi sonido de base y luego el del solo.", best: true, feedback: "Muy profesional: mostrar ambos sonidos ayuda al ingeniero.", next: "monitor" },
          { en: "Yes.", es: "Sí.", best: false, feedback: "Corto; explicar qué vas a tocar ayuda: \"Here's my rhythm sound\".", next: "monitor" },
        ],
      },
      {
        id: "monitor",
        speaker: "Engineer",
        en: "Got it. How's your monitor? Do you need more of anything?",
        es: "Listo. ¿Cómo está tu monitor? ¿Necesitas más de algo?",
        options: [
          { en: "Could I get a little more vocals and less bass, please?", es: "¿Me pones un poco más de voz y menos bajo, por favor?", best: true, feedback: "\"A little more… less…\" es justo lo que se dice en una prueba.", next: "feedback" },
          { en: "More me!", es: "¡Más yo!", best: false, feedback: "Se entiende y es común en broma, pero mejor: \"More guitar in my monitor, please\".", next: "feedback" },
        ],
      },
      {
        id: "feedback",
        speaker: "Engineer",
        en: "I hear some feedback. Can you turn down your gain a bit?",
        es: "Escucho algo de acople. ¿Puedes bajar un poco la ganancia?",
        options: [
          { en: "Sure, I'll turn it down and step back from the amp.", es: "Claro, la bajo y me alejo del ampli.", best: true, feedback: "Perfecto: \"turn it down\" y \"step back\".", next: "done" },
          { en: "Feedback is cool.", es: "El acople es genial.", best: false, feedback: "A veces sí, pero en la prueba conviene colaborar.", next: "done" },
        ],
      },
      {
        id: "done",
        speaker: "Engineer",
        en: "Perfect, that's much better. Have a great show!",
        es: "Perfecto, mucho mejor. ¡Que tengas un gran show!",
        options: [{ en: "Thanks for your help!", es: "¡Gracias por tu ayuda!", best: true, feedback: "¡Conversación completa!", next: null }],
      },
    ],
  },
  {
    id: "teacher",
    title: "Preguntándole a un profesor",
    scene: "En una clase en línea quieres pedir ayuda con una técnica.",
    level: 3,
    start: "ask",
    nodes: [
      {
        id: "ask",
        speaker: "Teacher",
        en: "So, what would you like to work on today?",
        es: "Bueno, ¿en qué te gustaría trabajar hoy?",
        options: [
          { en: "I'd like to improve my bends. They always sound out of tune.", es: "Quiero mejorar mis bends. Siempre suenan desafinados.", best: true, feedback: "Explicas el problema con precisión. ¡Muy bien!", next: "check" },
          { en: "Bends bad.", es: "Bends mal.", best: false, feedback: "Usa una frase completa: \"My bends sound bad\".", next: "check" },
        ],
      },
      {
        id: "check",
        speaker: "Teacher",
        en: "Okay. Are you using one finger or several fingers to push the string?",
        es: "Bien. ¿Empujas la cuerda con un dedo o con varios?",
        options: [
          { en: "Just my ring finger.", es: "Solo con el anular.", best: true, feedback: "Respuesta clara.", next: "tip" },
          { en: "I'm not sure. How should I do it?", es: "No estoy seguro. ¿Cómo debería hacerlo?", best: true, feedback: "Preguntar \"How should I…?\" es muy útil.", next: "tip" },
        ],
      },
      {
        id: "tip",
        speaker: "Teacher",
        en: "Try supporting it with your first and second fingers, and play the target note first so you can hear it.",
        es: "Ayúdate con el índice y el medio, y toca primero la nota objetivo para escucharla.",
        options: [
          { en: "That makes sense. So I play the reference note, then bend to match it?", es: "Tiene sentido. ¿Entonces toco la nota de referencia y luego estiro hasta igualarla?", best: true, feedback: "Excelente: confirmas que entendiste con tus palabras.", next: "homework" },
          { en: "Ok.", es: "Ok.", best: false, feedback: "Confirmar con tus palabras ayuda a no quedarte con dudas.", next: "homework" },
        ],
      },
      {
        id: "homework",
        speaker: "Teacher",
        en: "Exactly. Practice that for ten minutes a day this week.",
        es: "Exacto. Practica eso diez minutos al día esta semana.",
        options: [{ en: "Will do. Thanks, see you next week!", es: "Lo haré. ¡Gracias, nos vemos la próxima semana!", best: true, feedback: "¡Conversación completa!", next: null }],
      },
    ],
  },
];

export const findDialogue = (id: string) => DIALOGUES.find((d) => d.id === id);

/** Mejor puntaje posible en una conversación siguiendo siempre la mejor respuesta. */
export function maxScore(dialogue: Dialogue): number {
  let score = 0;
  let node = dialogue.nodes.find((n) => n.id === dialogue.start);
  const seen = new Set<string>();
  while (node && !seen.has(node.id)) {
    seen.add(node.id);
    const best = node.options.find((o) => o.best) ?? node.options[0];
    score += 1;
    node = best.next ? dialogue.nodes.find((n) => n.id === best.next) : undefined;
  }
  return score;
}
