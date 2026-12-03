import { useCallback, useEffect, useRef, useState } from 'react';

const supported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Splits text into sentences: Chrome stops long single utterances after ~15 s. */
export function splitSentences(text: string): string[] {
  return (text.match(/[^.!?…]+[.!?…]*/g) ?? []).map((s) => s.trim()).filter(Boolean);
}

/** Reads French text aloud with the Web Speech API, when the browser offers it. */
export function useSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const run = useRef(0);
  const available = supported();

  const stop = useCallback(() => {
    if (!supported()) return;
    run.current += 1;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text: string) => {
    if (!supported()) return;
    window.speechSynthesis.cancel();
    const id = ++run.current;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith('fr'));
    const sentences = splitSentences(text);
    sentences.forEach((sentence, index) => {
      const utterance = new SpeechSynthesisUtterance(sentence);
      utterance.lang = 'fr-FR';
      if (voice) utterance.voice = voice;
      const last = index === sentences.length - 1;
      utterance.onend = () => {
        if (last && run.current === id) setSpeaking(false);
      };
      utterance.onerror = () => {
        if (run.current === id) setSpeaking(false);
      };
      window.speechSynthesis.speak(utterance);
    });
    setSpeaking(sentences.length > 0);
  }, []);

  useEffect(() => stop, [stop]);

  return { available, speaking, speak, stop };
}
