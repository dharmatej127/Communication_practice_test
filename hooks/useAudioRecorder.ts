'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface RecordedAudioResult {
  blob: Blob;
  url: string;
  durationSec: number;
  mimeType: string;
  browserTranscript: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [audioResult, setAudioResult] = useState<RecordedAudioResult | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const finalTranscriptRef = useRef<string>('');
  const interimTranscriptRef = useRef<string>('');
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const stopResolverRef = useRef<((res: RecordedAudioResult | null) => void) | null>(
    null
  );

  const cleanupStream = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupStream();
      if (audioResult?.url) {
        URL.revokeObjectURL(audioResult.url);
      }
    };
  }, [cleanupStream, audioResult?.url]);

  const resetRecording = useCallback(() => {
    if (audioResult?.url) {
      URL.revokeObjectURL(audioResult.url);
    }
    setAudioResult(null);
    setElapsedSeconds(0);
    setLiveTranscript('');
    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';
    setError(null);
  }, [audioResult]);

  const startBrowserSpeechRecognition = useCallback(() => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';
      finalTranscriptRef.current = '';
      interimTranscriptRef.current = '';

      rec.onresult = (event: SpeechRecognitionEventLike) => {
        let finalStr = '';
        let interimStr = '';
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res[0]?.transcript || '';
          if (res.isFinal) {
            finalStr += text + ' ';
          } else {
            interimStr += text + ' ';
          }
        }
        finalTranscriptRef.current = finalStr.trim();
        interimTranscriptRef.current = interimStr.trim();
        const combined = `${finalStr}${interimStr}`.trim();
        setLiveTranscript(combined);
      };

      rec.onerror = () => {
        // Silently ignore browser speech recognition errors; MediaRecorder still runs
      };

      rec.start();
      recognitionRef.current = rec;
    } catch {
      // Ignore if SpeechRecognition cannot start
    }
  }, []);

  const startRecording = useCallback(async (): Promise<boolean> => {
    setError(null);
    setLiveTranscript('');
    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';

    if (
      typeof window === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setError(
        'Microphone recording is not supported in this browser. Please use a modern browser over HTTPS or localhost.'
      );
      return false;
    }

    if (typeof MediaRecorder === 'undefined') {
      setError('MediaRecorder API is not supported in this browser.');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;
      chunksRef.current = [];

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const mimeType =
        preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalMime });
        const url = URL.createObjectURL(blob);
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - startTimeRef.current) / 1000)
        );
        const browserTranscript =
          finalTranscriptRef.current || interimTranscriptRef.current || '';

        const result: RecordedAudioResult = {
          blob,
          url,
          durationSec,
          mimeType: finalMime,
          browserTranscript: browserTranscript.trim(),
        };
        setAudioResult(result);
        setIsRecording(false);
        cleanupStream();
        if (stopResolverRef.current) {
          stopResolverRef.current(result);
          stopResolverRef.current = null;
        }
      };

      recorder.onerror = () => {
        setError('Recording was interrupted by an audio device error.');
        setIsRecording(false);
        cleanupStream();
        if (stopResolverRef.current) {
          stopResolverRef.current(null);
          stopResolverRef.current = null;
        }
      };

      startTimeRef.current = Date.now();
      setElapsedSeconds(0);
      recorder.start(250);
      startBrowserSpeechRecognition();
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        setElapsedSeconds(
          Math.floor((Date.now() - startTimeRef.current) / 1000)
        );
      }, 500);

      return true;
    } catch (err) {
      cleanupStream();
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError(
          'Microphone permission was denied. Please allow microphone access in your browser address bar and try again.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setError(
          'No microphone was detected. Please connect a microphone or headset and try again.'
        );
      } else {
        setError(
          'Unable to access your microphone. Please check your browser and OS audio permissions.'
        );
      }
      return false;
    }
  }, [cleanupStream, startBrowserSpeechRecognition]);

  const stopRecording = useCallback((): Promise<RecordedAudioResult | null> => {
    return new Promise((resolve) => {
      const recorder = mediaRecorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        setIsRecording(false);
        cleanupStream();
        resolve(null);
        return;
      }
      stopResolverRef.current = resolve;
      recorder.stop();
    });
  }, [cleanupStream]);

  return {
    isRecording,
    elapsedSeconds,
    liveTranscript,
    audioResult,
    error,
    startRecording,
    stopRecording,
    resetRecording,
  };
}
