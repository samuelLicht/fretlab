/** Reconoce links de YouTube y Spotify y arma búsquedas de tablaturas. */

export type MusicLink =
  | { kind: "youtube"; id: string; url: string }
  | { kind: "spotify"; type: SpotifyType; id: string; url: string };

export type SpotifyType = "track" | "album" | "playlist" | "artist" | "episode" | "show";

const YT_ID = /^[\w-]{11}$/;
const SPOTIFY_ID = /^[A-Za-z0-9]{22}$/;
const SPOTIFY_TYPES: SpotifyType[] = ["track", "album", "playlist", "artist", "episode", "show"];

export function parseMusicLink(raw: string): MusicLink | null {
  const input = raw.trim();
  if (!input) return null;

  const uri = /^spotify:(track|album|playlist|artist|episode|show):([A-Za-z0-9]{22})$/.exec(input);
  if (uri) {
    const type = uri[1] as SpotifyType;
    return { kind: "spotify", type, id: uri[2], url: `https://open.spotify.com/${type}/${uri[2]}` };
  }

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  if (host === "youtu.be") {
    const id = parts[0];
    return id && YT_ID.test(id) ? youtube(id) : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const v = url.searchParams.get("v");
    if (v && YT_ID.test(v)) return youtube(v);
    if (["shorts", "embed", "live", "v"].includes(parts[0]) && parts[1] && YT_ID.test(parts[1])) return youtube(parts[1]);
    return null;
  }
  if (host === "open.spotify.com") {
    const clean = /^intl-[a-z-]+$/i.test(parts[0] ?? "") ? parts.slice(1) : parts;
    const type = clean[0] as SpotifyType;
    const id = clean[1];
    if (SPOTIFY_TYPES.includes(type) && id && SPOTIFY_ID.test(id)) {
      return { kind: "spotify", type, id, url: `https://open.spotify.com/${type}/${id}` };
    }
  }
  return null;
}

const youtube = (id: string): MusicLink => ({ kind: "youtube", id, url: `https://www.youtube.com/watch?v=${id}` });

const NOISE =
  /\s*[([](?:[^)\]]*\b(?:official|oficial|video|vídeo|audio|lyrics?|letra|hd|hq|4k|remaster(?:ed)?|visuali[sz]er|mv|clip)\b[^)\]]*)[)\]]/gi;

/** Quita "(Official Video)", "[Lyrics]", "HD" y similares de un título de YouTube. */
export function stripTitleNoise(title: string): string {
  return title
    .replace(NOISE, "")
    .replace(/\s*\|\s*.*$/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Limpia el nombre del canal: "Artista - Topic", "ArtistaVEVO", "Artista Official". */
export function cleanChannel(channel: string): string {
  return channel
    .replace(/\s*-\s*topic$/i, "")
    .replace(/\s*vevo$/i, "")
    .replace(/\s*(official|oficial)(\s+channel)?$/i, "")
    .replace(/\s*tv$/i, "")
    .trim();
}

/** Deduce canción y artista a partir del título del video y el canal. */
export function guessFromVideo(title: string, channel: string): { title: string; artist: string } {
  const clean = stripTitleNoise(title);
  const split = /\s[-–—]\s/.exec(clean);
  if (split) {
    const artist = clean.slice(0, split.index).trim();
    const song = clean.slice(split.index + split[0].length).trim();
    if (artist && song) return { title: stripQuotes(song), artist };
  }
  return { title: stripQuotes(clean), artist: cleanChannel(channel) };
}

const stripQuotes = (s: string) => s.replace(/^["“'‘]+|["”'’]+$/g, "").trim();

export interface SearchLink {
  site: string;
  label: string;
  url: string;
}

/** Búsquedas que se abren en el navegador; Fretlab no descarga nada de estos sitios. */
export function tabSearchLinks(title: string, artist: string): SearchLink[] {
  const query = [artist, title].filter(Boolean).join(" ").trim();
  const q = encodeURIComponent(query);
  return [
    { site: "Songsterr", label: "Tab interactiva", url: `https://www.songsterr.com/?pattern=${q}` },
    {
      site: "Ultimate Guitar",
      label: "Tabs y acordes",
      url: `https://www.ultimate-guitar.com/search.php?search_type=title&value=${q}`,
    },
    {
      site: "YouTube",
      label: "Clases de guitarra",
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${query} guitar lesson`)}`,
    },
  ];
}
