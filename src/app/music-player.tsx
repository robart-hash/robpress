"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

const tracks = [
  "/music/sweater-weather.mp3",
  "/music/ill-do-it.mp3",
  "/music/love-potions.mp3",
  "/music/mahabharat-phonk.mp3",
];

export function MusicPlayer() {
  const audio = useRef<HTMLAudioElement>(null);
  const enabled = useRef(true);
  const index = useRef(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    const play = () => { if (enabled.current) void player.play().catch(() => {}); };
    const advance = () => {
      index.current = (index.current + 1) % tracks.length;
      player.src = tracks[index.current];
      play();
    };
    const unlock = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest("[data-music-toggle]")) return;
      if (player.paused) play();
    };
    const keyboardUnlock = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest("[data-music-toggle]")) return;
      if (player.paused) play();
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    player.src = tracks[index.current];
    player.addEventListener("ended", advance);
    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onPause);
    document.addEventListener("pointerdown", unlock);
    document.addEventListener("keydown", keyboardUnlock);
    play();
    return () => {
      player.removeEventListener("ended", advance);
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onPause);
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("keydown", keyboardUnlock);
      player.pause();
    };
  }, []);

  function toggle() {
    const player = audio.current;
    if (!player) return;
    if (!player.paused) {
      enabled.current = false;
      player.pause();
    } else {
      enabled.current = true;
      void player.play().catch(() => setPlaying(false));
    }
  }
  return <>
    <audio ref={audio} preload="auto" />
    <button className="icon-button music-toggle" data-music-toggle aria-label={playing ? "Turn music off" : "Turn music on"} aria-pressed={playing} title={playing ? "Music off" : "Play music"} onClick={toggle}>
      {playing ? <Volume2 size={19} /> : <VolumeX size={19} />}
    </button>
  </>;
}
