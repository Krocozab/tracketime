import { useState, useCallback, useEffect } from 'react';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isAvailable, setIsAvailable] = useState(false);
  const [permissionsGranted, setPermissionsGranted] = useState(false);

  useEffect(() => {
    let mounted = true;
    const check = async () => {
      try {
        const available = await ExpoSpeechRecognitionModule.isRecognitionAvailable();
        if (mounted) {
          setIsAvailable(available);
          
          if (available) {
            const permissions = await ExpoSpeechRecognitionModule.getPermissionsAsync();
            setPermissionsGranted(permissions.granted === true);
          }
        }
      } catch (e) {
        if (mounted) {
          setIsAvailable(false);
          setPermissionsGranted(false);
        }
      }
    };
    check();
    return () => { mounted = false; };
  }, []);

  const requestPermissions = useCallback(async () => {
    try {
      const permissions = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      const granted = permissions.granted === true;
      setPermissionsGranted(granted);
      return granted;
    } catch (e) {
      setPermissionsGranted(false);
      return false;
    }
  }, []);

  const startListening = useCallback(async (options?: any) => {
    if (!isAvailable) {
      setError('Распознавание речи недоступно на этом устройстве');
      return;
    }

    if (!permissionsGranted) {
      const granted = await requestPermissions();
      if (!granted) {
        setError('Нет разрешения на использование микрофона');
        return;
      }
    }

    try {
      setError(null);
      setTranscript('');
      
      const subscription = ExpoSpeechRecognitionModule.addListener('result', ({ results }: any) => {
        if (results.length > 0) {
          setTranscript(results[0].transcript);
        }
      });

      const errorSubscription = ExpoSpeechRecognitionModule.addListener('error', ({ error }: any) => {
        setError(`Ошибка распознавания: ${error.message || error.error}`);
        setIsListening(false);
      });

      const endSubscription = ExpoSpeechRecognitionModule.addListener('end', () => {
        setIsListening(false);
      });

      await ExpoSpeechRecognitionModule.start({
        lang: 'ru-RU',
        interimResults: true,
        continuous: false,
        ...options,
      });
      
      setIsListening(true);

      return () => {
        subscription.remove();
        errorSubscription.remove();
        endSubscription.remove();
      };
    } catch (e) {
      setError('Не удалось запустить распознавание речи');
      setIsListening(false);
    }
  }, [isAvailable, permissionsGranted, requestPermissions]);

  const stopListening = useCallback(async () => {
    try {
      await ExpoSpeechRecognitionModule.stop();
    } catch (e) {
      // Ignore stop errors
    }
    setIsListening(false);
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