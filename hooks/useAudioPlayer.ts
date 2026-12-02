'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type VoiceAccent = 'uk' | 'us';

export function useAudioPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accent, setAccent] = useState<VoiceAccent>('uk');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());
  const sessionIdRef = useRef<number>(0);
  const cloudTtsUnavailableRef = useRef<boolean>(
    typeof window !== 'undefined' &&
      sessionStorage.getItem('cts_cloud_tts_unavailable') === '1'
  );

  // Preload browser speech voices on mount so first Play click is instant
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  const stop = useCallback(() => {
    sessionIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const cache = cacheRef.current;
    return () => {
      stop();
      for (const url of cache.values()) {
        URL.revokeObjectURL(url);
      }
      cache.clear();
    };
  }, [stop]);

  const pickVoice = useCallback((): SpeechSynthesisVoice | undefined => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return undefined;
    }
    const voices = window.speechSynthesis.getVoices();
    if (accent === 'us') {
      return (
        voices.find(
          (v) =>
            (v.lang.startsWith('en-US') || v.lang.startsWith('en_US')) &&
            (v.name.includes('Google') ||
              v.name.includes('Natural') ||
              v.name.includes('Samantha') ||
              v.name.includes('Alex'))
        ) ||
        voices.find(
          (v) => v.lang.startsWith('en-US') || v.lang.startsWith('en_US')
        ) ||
        voices.find((v) => v.lang.startsWith('en'))
      );
    }

    return (
      voices.find(
        (v) =>
          (v.lang.startsWith('en-GB') || v.lang.startsWith('en_GB')) &&
          (v.name.includes('Google') ||
            v.name.includes('Natural') ||
            v.name.includes('Daniel') ||
            v.name.includes('Serena') ||
            v.name.includes('Kate'))
      ) ||
      voices.find(
        (v) => v.lang.startsWith('en-GB') || v.lang.startsWith('en_GB')
      ) ||
      voices.find((v) => v.lang.startsWith('en'))
    );
  }, [accent]);

  const playWithBrowserTTS = useCallback(
    (text: string, onEnded?: () => void) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setError('Audio playback is not supported in this browser.');
        setIsPlaying(false);
        setIsLoading(false);
        return;
      }

      const mySession = ++sessionIdRef.current;
      window.speechSynthesis.cancel();

      // Split into sentences so Chrome/macOS never overlaps or clips long stories
      const sentences = text
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);

      if (sentences.length === 0) {
        setIsPlaying(false);
        setIsLoading(false);
        onEnded?.();
        return;
      }

      const preferredVoice = pickVoice();
      setIsLoading(false);
      setIsPlaying(true);

      let index = 0;

      const speakNext = () => {
        if (sessionIdRef.current !== mySession) return;
        if (index >= sentences.length) {
          setIsPlaying(false);
          onEnded?.();
          return;
        }

        const utterance = new SpeechSynthesisUtterance(sentences[index]);
        utterance.rate = 0.9; // Clear, crisp word separation
        utterance.pitch = 1.0;
        utterance.volume = 1.0;

        if (preferredVoice) {
          utterance.voice = preferredVoice;
          utterance.lang = preferredVoice.lang;
        } else {
          utterance.lang = accent === 'us' ? 'en-US' : 'en-GB';
        }

        utterance.onend = () => {
          if (sessionIdRef.current !== mySession) return;
          index += 1;
          // Brief natural pause between sentences to prevent word overlap
          setTimeout(speakNext, 160);
        };

        utterance.onerror = () => {
          if (sessionIdRef.current !== mySession) return;
          setIsPlaying(false);
          setIsLoading(false);
          setError('Audio playback failed. Please try again.');
        };

        window.speechSynthesis.speak(utterance);
      };

      // Small delay after cancel() so Chrome's speech engine resets cleanly
      setTimeout(speakNext, 60);
    },
    [accent, pickVoice]
  );

  const playText = useCallback(
    async (text: string, onEnded?: () => void) => {
      if (isPlaying || isLoading) return;
      setError(null);
      setIsLoading(true);

      try {
        let audioUrl = cacheRef.current.get(text);

        if (!audioUrl) {
          if (cloudTtsUnavailableRef.current) {
            playWithBrowserTTS(text, onEnded);
            return;
          }

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 1200);

          const res = await fetch('/api/audio', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
            signal: controller.signal,
          });
          clearTimeout(timeoutId);

          if (!res.ok) {
            cloudTtsUnavailableRef.current = true;
            if (typeof window !== 'undefined') {
              sessionStorage.setItem('cts_cloud_tts_unavailable', '1');
            }
            playWithBrowserTTS(text, onEnded);
            return;
          }

          const blob = await res.blob();
          audioUrl = URL.createObjectURL(blob);
          cacheRef.current.set(text, audioUrl);
        }

        const audio = new Audio(audioUrl);
        audioRef.current = audio;

        audio.onended = () => {
          setIsPlaying(false);
          onEnded?.();
        };

        audio.onerror = () => {
          playWithBrowserTTS(text, onEnded);
        };

        setIsLoading(false);
        setIsPlaying(true);
        await audio.play();
      } catch {
        playWithBrowserTTS(text, onEnded);
      }
    },
    [isLoading, isPlaying, playWithBrowserTTS]
  );

  return {
    isPlaying,
    isLoading,
    error,
    accent,
    setAccent,
    playText,
    stop,
  };
}
