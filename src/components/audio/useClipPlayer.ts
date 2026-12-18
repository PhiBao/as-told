"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface ClipRequest {
  id: string;
  src: string;
  startMs: number;
  endMs: number;
}

export interface ClipPlayer {
  activeId: string | null;
  isPlaying: boolean;
  positionMs: number;
  errorId: string | null;
  playClip: (clip: ClipRequest) => Promise<void>;
  toggleClip: (clip: ClipRequest) => Promise<void>;
  stop: () => void;
}

/**
 * Single shared <audio> element for tape/step/answer playback. A clip plays
 * only its [startMs, endMs] range of the original recording and pauses at
 * the end. No autoplay loops, no generated audio.
 */
export function useClipPlayer(): ClipPlayer {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const clipRef = useRef<ClipRequest | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [errorId, setErrorId] = useState<string | null>(null);

  const getAudio = useCallback((): HTMLAudioElement => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = "auto";
    }
    return audioRef.current;
  }, []);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
    }
    clipRef.current = null;
    setActiveId(null);
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      audioRef.current?.pause();
    };
  }, []);

  const timerRef = useRef<number | null>(null);

  const startTicker = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      const audio = audioRef.current;
      const clip = clipRef.current;
      if (!audio || !clip) return;
      const posMs = Math.round(audio.currentTime * 1000);
      setPositionMs(posMs);
      if (posMs >= clip.endMs) {
        audio.pause();
        setIsPlaying(false);
        setActiveId(null);
        clipRef.current = null;
        if (timerRef.current) window.clearInterval(timerRef.current);
      }
    }, 200);
  }, []);

  const playClip = useCallback(
    async (clip: ClipRequest) => {
      const audio = getAudio();
      clipRef.current = clip;
      setErrorId(null);
      try {
        if (audio.src !== clip.src) {
          audio.src = clip.src;
          await new Promise<void>((resolve, reject) => {
            const onOk = () => {
              audio.removeEventListener("loadedmetadata", onOk);
              audio.removeEventListener("error", onErr);
              resolve();
            };
            const onErr = () => {
              audio.removeEventListener("loadedmetadata", onOk);
              audio.removeEventListener("error", onErr);
              reject(new Error("audio_load_failed"));
            };
            audio.addEventListener("loadedmetadata", onOk);
            audio.addEventListener("error", onErr);
            audio.load();
          });
        }
        audio.currentTime = clip.startMs / 1000;
        await audio.play();
        setActiveId(clip.id);
        setIsPlaying(true);
        setPositionMs(clip.startMs);
        startTicker();
      } catch {
        setErrorId(clip.id);
        setIsPlaying(false);
      }
    },
    [getAudio, startTicker],
  );

  const toggleClip = useCallback(
    async (clip: ClipRequest) => {
      const audio = audioRef.current;
      if (clipRef.current?.id === clip.id && audio && !audio.paused) {
        audio.pause();
        setIsPlaying(false);
        return;
      }
      if (clipRef.current?.id === clip.id && audio && audio.src === clip.src) {
        try {
          await audio.play();
          setIsPlaying(true);
          setActiveId(clip.id);
          startTicker();
        } catch {
          await playClip(clip);
        }
        return;
      }
      await playClip(clip);
    },
    [playClip, startTicker],
  );

  return { activeId, isPlaying, positionMs, errorId, playClip, toggleClip, stop };
}

export function formatMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
