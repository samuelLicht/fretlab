import * as alphaTab from "@coderline/alphatab";
import { useEffect, useRef, useState } from "react";

export interface PlayerInfo {
  ready: boolean;
  playing: boolean;
  currentMs: number;
  endMs: number;
  title: string;
  artist: string;
  tracks: { index: number; name: string }[];
  error: string | null;
}

const INITIAL: PlayerInfo = {
  ready: false,
  playing: false,
  currentMs: 0,
  endMs: 0,
  title: "",
  artist: "",
  tracks: [],
  error: null,
};

/** Crea el visor y reproductor de alphaTab sobre un contenedor. */
export function useAlphaTab() {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<alphaTab.AlphaTabApi | null>(null);
  const [info, setInfo] = useState<PlayerInfo>(INITIAL);

  useEffect(() => {
    if (!containerRef.current || !viewportRef.current) return;
    const api = new alphaTab.AlphaTabApi(containerRef.current, {
      core: { fontDirectory: "/font/" },
      display: { scale: 0.95, layoutMode: alphaTab.LayoutMode.Page },
      player: {
        playerMode: alphaTab.PlayerMode.EnabledSynthesizer,
        soundFont: "/soundfont/sonivox.sf2",
        scrollElement: viewportRef.current,
      },
    });
    apiRef.current = api;

    api.scoreLoaded.on((score) => {
      setInfo((i) => ({
        ...i,
        title: score.title,
        artist: score.artist,
        tracks: score.tracks.map((t) => ({ index: t.index, name: t.name || `Pista ${t.index + 1}` })),
        error: null,
      }));
    });
    api.playerReady.on(() => setInfo((i) => ({ ...i, ready: true })));
    api.playerStateChanged.on((e) =>
      setInfo((i) => ({ ...i, playing: e.state === alphaTab.synth.PlayerState.Playing })),
    );
    api.playerPositionChanged.on((e) =>
      setInfo((i) =>
        Math.abs(i.currentMs - e.currentTime) < 250 && i.endMs === e.endTime
          ? i
          : { ...i, currentMs: e.currentTime, endMs: e.endTime },
      ),
    );
    api.error.on((e) => setInfo((i) => ({ ...i, error: e.message })));

    return () => {
      api.destroy();
      apiRef.current = null;
    };
  }, []);

  const load = (data: Uint8Array | string) => {
    const api = apiRef.current;
    if (!api) return false;
    setInfo((i) => ({ ...i, currentMs: 0, endMs: 0, error: null }));
    if (typeof data === "string") {
      api.tex(data);
      return true;
    }
    return api.load(data, [0]);
  };

  const selectTrack = (index: number) => {
    const api = apiRef.current;
    const track = api?.score?.tracks[index];
    if (api && track) api.renderTracks([track]);
  };

  return { containerRef, viewportRef, api: apiRef, info, load, selectTrack };
}
