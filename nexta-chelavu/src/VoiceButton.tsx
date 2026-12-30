import { ExpoSpeechRecognitionModule as Speech, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useEffect, useRef, useState } from 'react';
import { CATEGORIES } from './logic';
import { Button, C, P } from './ui';

/** Malayalam when this iPhone's recognizer has it, else Indian English: the category words include Manglish and English. */
async function pickLanguage(): Promise<string> {
  const { locales } = await Speech.getSupportedLocales({});
  return ['ml-IN', 'en-IN', 'en-US'].find((want) => locales.some((l) => l.replace('_', '-') === want)) ?? 'en-US';
}

export function VoiceButton({ onText }: { onText: (text: string) => void }) {
  const [status, setStatus] = useState<'idle' | 'starting' | 'listening'>('idle');
  const [message, setMessage] = useState('');
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; try { Speech.abort(); } catch { /* not running */ } };
  }, []);

  useSpeechRecognitionEvent('start', () => setStatus('listening'));
  useSpeechRecognitionEvent('end', () => setStatus('idle'));
  useSpeechRecognitionEvent('result', (e) => { const t = e.results[0]?.transcript?.trim(); if (t) onText(t); });
  useSpeechRecognitionEvent('error', (e) => {
    setStatus('idle');
    if (e.error !== 'aborted') setMessage(e.error === 'no-speech' ? 'ഒന്നും കേട്ടില്ല. വീണ്ടും പറയൂ.' : 'വോയ്സ് കിട്ടിയില്ല. വീണ്ടും ശ്രമിക്കൂ, അല്ലെങ്കിൽ താഴെ തിരഞ്ഞെടുക്കൂ.');
  });

  const press = async () => {
    if (status === 'listening') return Speech.stop();
    setMessage('');
    setStatus('starting');
    try {
      if (!(await Speech.requestPermissionsAsync()).granted) {
        setMessage('മൈക്ക് അനുമതി ഇല്ല. Settings → Nexta Chelavu എന്നതിൽ Microphone, Speech Recognition ഓൺ ആക്കൂ.');
        return setStatus('idle');
      }
      const lang = await pickLanguage();
      if (!mounted.current) return;
      if (lang !== 'ml-IN') setMessage('ഈ iPhone-ൽ മലയാളം വോയ്സ് ഇല്ല. ഇംഗ്ലീഷ് വാക്ക് പറയൂ: food, petrol, rent, grocery…');
      Speech.start({ lang, interimResults: true, contextualStrings: CATEGORIES.flatMap((c) => c.words).slice(0, 100) });
    } catch {
      setStatus('idle');
      setMessage('ഈ ഫോണിൽ വോയ്സ് ലഭ്യമല്ല. താഴെ തിരഞ്ഞെടുക്കൂ.');
    }
  };

  return (
    <>
      <Button title={status === 'listening' ? '⏹  കേൾക്കുന്നു… നിർത്താൻ അമർത്തൂ' : '🎤  പറയൂ'} onPress={press} disabled={status === 'starting'} />
      {message ? <P style={{ color: C.soft, marginTop: 8 }}>{message}</P> : null}
    </>
  );
}
