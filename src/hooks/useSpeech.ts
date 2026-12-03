import { useCallback, useEffect, useState } from 'react';

const supported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Reads French text aloud with the Web Speech API, when the browser offers it. */
export function useSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const available = supported();

  const stop = useCallback(() => {
    if (!supported()) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text: string) => {
    if (!supported()) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR';
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith('fr'));
    if (voice) utterance.voice = voice;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }, []);

  useEffect(() => stop, [stop]);

  return { available, speaking, speak, stop };
}
