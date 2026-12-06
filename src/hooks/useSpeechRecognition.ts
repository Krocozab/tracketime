import { useState, useCallback, useEffect, useRef } from 'react';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

type Subscription = { remove: () => void };

export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isAvailable, setIsAvailable] = useState(true);
  const [permissionsGranted, setPermissionsGranted] = useState(false);

  const subscriptions = useRef<Subscription[]>([]);
  const mounted = useRef(true);

  const clearSubscriptions = useCallback(() => {
    subscriptions.current.forEach(sub => {
      try {
        sub.remove();
      } catch {
        // already removed
      }
    });
    subscriptions.current = [];
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearSubscriptions();
      try {
        ExpoSpeechRecognitionModule.abort();
      } catch {
        // ignore
      }
    };
  }, [clearSubscriptions]);

  const requestPermissions = useCallback(async () => {
    try {
      const permissions = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      const granted = permissions.granted === true;
      if (mounted.current) setPermissionsGranted(granted);
      return granted;
    } catch {
      if (mounted.current) setPermissionsGranted(false);
      return false;
    }
  }, []);

  const startListening = useCallback(async () => {
    setError(null);

    try {
      const available = await ExpoSpeechRecognitionModule.isRecognitionAvailable();
      if (mounted.current) setIsAvailable(available);
      if (!available) {
        setError('Распознавание речи недоступно на этом устройстве');
        return;
      }

      let granted = permissionsGranted;
      if (!granted) {
        granted = await requestPermissions();
      }
      if (!granted) {
        setError('Нужно разрешение на использование микрофона');
        return;
      }

      clearSubscriptions();
      setTranscript('');

      subscriptions.current = [
        ExpoSpeechRecognitionModule.addListener('result', (event: any) => {
          const text = event?.results?.[0]?.transcript;
          if (typeof text === 'string' && mounted.current) {
            setTranscript(text);
          }
        }),
        ExpoSpeechRecognitionModule.addListener('error', (event: any) => {
          if (!mounted.current) return;
          setError(event?.message || 'Не удалось распознать речь');
          setIsListening(false);
        }),
        ExpoSpeechRecognitionModule.addListener('end', () => {
          if (mounted.current) setIsListening(false);
        }),
      ];

      await ExpoSpeechRecognitionModule.start({
        lang: 'ru-RU',
        interimResults: true,
        continuous: false,
        requiresOnDeviceRecognition: false,
        addsPunctuation: true,
      });

      if (mounted.current) setIsListening(true);
    } catch (e) {
      console.warn('Speech recognition failed to start:', e);
      if (mounted.current) {
        setError('Не удалось запустить распознавание речи');
        setIsListening(false);
      }
    }
  }, [permissionsGranted, requestPermissions, clearSubscriptions]);

  const stopListening = useCallback(async () => {
    try {
      await ExpoSpeechRecognitionModule.stop();
    } catch {
      // ignore stop errors
    }
    if (mounted.current) setIsListening(false);
  }, []);

  const clearTranscript = useCallback(() => {
    setTranscript('');
  }, []);

  return {
    isListening,
    transcript,
    error,
    isAvailable,
    permissionsGranted,
    startListening,
    stopListening,
    clearTranscript,
    requestPermissions,
  };
}
