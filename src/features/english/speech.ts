/** Pronunciación con la voz del sistema (Web Speech API, gratis y sin conexión en Windows). */

export const speechAvailable = () => typeof window !== "undefined" && "speechSynthesis" in window;

function englishVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === "en-US" && /natural|online/i.test(v.name)) ??
    voices.find((v) => v.lang === "en-US") ??
    voices.find((v) => v.lang.startsWith("en"))
  );
}

export function speak(text: string, rate = 0.95) {
  if (!speechAvailable()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = rate;
  const voice = englishVoice();
  if (voice) utterance.voice = voice;
  synth.speak(utterance);
}

export function stopSpeaking() {
  if (speechAvailable()) window.speechSynthesis.cancel();
}

/** Algunas plataformas cargan las voces tarde; esto las precarga. */
export function warmUpVoices() {
  if (speechAvailable()) window.speechSynthesis.getVoices();
}
