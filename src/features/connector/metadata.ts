import { fetch as tauriFetch } from "@tauri-apps/plugin-http";
import { inTauri } from "../../lib/platform";
import { guessFromVideo, type MusicLink } from "./links";

/** Datos de la canción a partir de un link. */
export interface TrackInfo {
  title: string;
  artist: string;
  thumbnail: string | null;
  durationMs: number | null;
  /** De dónde salieron los datos, para mostrarlo en pantalla. */
  via: "youtube-oembed" | "spotify-api" | "spotify-oembed";
}

export class MetadataError extends Error {}

/** Dentro de Tauri las peticiones salen desde Rust, sin problemas de CORS. */
const httpFetch: typeof fetch = (input, init) =>
  inTauri() ? tauriFetch(input as string, init) : window.fetch(input, init);

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await httpFetch(url, init);
  } catch {
    throw new MetadataError("No hay conexión o el servicio no respondió.");
  }
  if (!response.ok) {
    throw new MetadataError(
      response.status === 404 || response.status === 400
        ? "No encontré ese contenido. Revisa que el link sea público."
        : `El servicio respondió con un error (${response.status}).`,
    );
  }
  return (await response.json()) as T;
}

interface OEmbed {
  title?: string;
  author_name?: string;
  thumbnail_url?: string;
}

/* ---------- Credenciales de Spotify (opcionales, de tu propia app de desarrollador) ---------- */

const SPOTIFY_KEY = "fretlab:spotify";

export interface SpotifyCredentials {
  clientId: string;
  clientSecret: string;
}

export function loadSpotifyCredentials(): SpotifyCredentials | null {
  try {
    const data = JSON.parse(localStorage.getItem(SPOTIFY_KEY) ?? "null") as SpotifyCredentials | null;
    return data?.clientId && data?.clientSecret ? data : null;
  } catch {
    return null;
  }
}

export function saveSpotifyCredentials(creds: SpotifyCredentials | null) {
  token = null;
  if (creds) localStorage.setItem(SPOTIFY_KEY, JSON.stringify(creds));
  else localStorage.removeItem(SPOTIFY_KEY);
}

let token: { value: string; expiresAt: number } | null = null;

async function spotifyToken(creds: SpotifyCredentials): Promise<string> {
  if (token && token.expiresAt > Date.now() + 30_000) return token.value;
  const data = await getJson<{ access_token: string; expires_in: number }>("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${btoa(`${creds.clientId}:${creds.clientSecret}`)}`,
    },
    body: "grant_type=client_credentials",
  }).catch((e: unknown) => {
    throw e instanceof MetadataError
      ? new MetadataError("Spotify rechazó tus credenciales. Revisa el Client ID y el Client Secret.")
      : e;
  });
  token = { value: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return token.value;
}

interface SpotifyTrack {
  name: string;
  duration_ms: number;
  artists: { name: string }[];
  album: { images: { url: string; width: number }[] };
}

/* ---------- Consulta principal ---------- */

export async function fetchTrackInfo(link: MusicLink): Promise<TrackInfo> {
  if (link.kind === "youtube") {
    const data = await getJson<OEmbed>(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(link.url)}`,
    );
    const guess = guessFromVideo(data.title ?? "", data.author_name ?? "");
    return { ...guess, thumbnail: data.thumbnail_url ?? null, durationMs: null, via: "youtube-oembed" };
  }

  const creds = loadSpotifyCredentials();
  if (creds && link.type === "track") {
    const access = await spotifyToken(creds);
    const track = await getJson<SpotifyTrack>(`https://api.spotify.com/v1/tracks/${link.id}`, {
      headers: { Authorization: `Bearer ${access}` },
    });
    const images = [...track.album.images].sort((a, b) => a.width - b.width);
    return {
      title: track.name,
      artist: track.artists.map((a) => a.name).join(", "),
      thumbnail: (images.find((i) => i.width >= 200) ?? images[images.length - 1])?.url ?? null,
      durationMs: track.duration_ms,
      via: "spotify-api",
    };
  }

  // Sin credenciales, oEmbed da el nombre de la canción pero no el artista.
  const data = await getJson<OEmbed>(`https://open.spotify.com/oembed?url=${encodeURIComponent(link.url)}`);
  return {
    title: data.title ?? "",
    artist: "",
    thumbnail: data.thumbnail_url ?? null,
    durationMs: null,
    via: "spotify-oembed",
  };
}

/* ---------- Historial ---------- */

const HISTORY_KEY = "fretlab:connector-history";

export interface HistoryEntry {
  url: string;
  kind: MusicLink["kind"];
  title: string;
  artist: string;
  thumbnail: string | null;
  at: string;
}

export function loadHistory(): HistoryEntry[] {
  try {
    const data = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]") as HistoryEntry[];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function pushHistory(entry: HistoryEntry): HistoryEntry[] {
  const next = [entry, ...loadHistory().filter((h) => h.url !== entry.url)].slice(0, 12);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  return next;
}

export function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
}
