import { Check, ChevronDown, ExternalLink, KeyRound, Library, Link2, Loader2, Search, X } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { Labeled, TextInput } from "../../components/ui/Field";
import { GlassCard } from "../../components/ui/GlassCard";
import { openExternal } from "../../lib/links";
import { songsRepo } from "../../lib/repository";
import { useCollection } from "../../lib/useCollection";
import { formatTime } from "../tabs/formats";
import { parseMusicLink, tabSearchLinks, type MusicLink } from "./links";
import {
  clearHistory,
  fetchTrackInfo,
  loadHistory,
  loadSpotifyCredentials,
  MetadataError,
  pushHistory,
  saveSpotifyCredentials,
  type HistoryEntry,
  type TrackInfo,
} from "./metadata";

const SPOTIFY_TYPE_ES: Record<string, string> = {
  album: "un álbum",
  playlist: "una lista",
  artist: "un artista",
  episode: "un episodio",
  show: "un podcast",
};

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

export function ConnectorPage() {
  const songs = useCollection(songsRepo);
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [link, setLink] = useState<MusicLink | null>(null);
  const [info, setInfo] = useState<TrackInfo | null>(null);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);

  const lookup = async (raw: string) => {
    const parsed = parseMusicLink(raw);
    setError(null);
    if (!parsed) {
      setError("Ese link no parece de YouTube ni de Spotify.");
      return;
    }
    setLink(parsed);
    setLoading(true);
    try {
      const data = await fetchTrackInfo(parsed);
      setInfo(data);
      setTitle(data.title);
      setArtist(data.artist);
      setHistory(
        pushHistory({
          url: parsed.url,
          kind: parsed.kind,
          title: data.title,
          artist: data.artist,
          thumbnail: data.thumbnail,
          at: new Date().toISOString(),
        }),
      );
    } catch (e) {
      setInfo(null);
      setError(e instanceof MetadataError ? e.message : "No pude leer ese link.");
    } finally {
      setLoading(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void lookup(input);
  };

  const existing = useMemo(() => {
    if (!link) return null;
    return (
      songs.items.find(
        (s) =>
          s.sourceUrl === link.url ||
          (title && normalize(s.title) === normalize(title) && normalize(s.artist) === normalize(artist)),
      ) ?? null
    );
  }, [songs.items, link, title, artist]);

  const saveSong = async () => {
    if (!link || !title.trim()) return;
    await songsRepo.create({
      title: title.trim(),
      artist: artist.trim(),
      tuning: "E Standard",
      bpm: null,
      sourceUrl: link.url,
      notes: "",
    });
    await songs.reload();
  };

  const searches = title.trim() ? tabSearchLinks(title.trim(), artist.trim()) : [];

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Conector"
        description="Pega un link de Spotify o YouTube: saco la canción y el artista y te dejo la búsqueda de la tab lista."
      />

      <form onSubmit={submit} className="glass-card mb-4 flex items-center gap-2 p-2">
        <Link2 size={18} className="ml-2 shrink-0 text-ink-muted" />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text");
            if (parseMusicLink(pasted)) {
              e.preventDefault();
              setInput(pasted.trim());
              void lookup(pasted);
            }
          }}
          placeholder="https://open.spotify.com/track/…  o  https://youtu.be/…"
          className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm outline-none placeholder:text-ink-muted"
        />
        <Button type="submit" disabled={loading || !input.trim()}>
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} Buscar
        </Button>
      </form>

      {error && <p className="mb-4 text-sm text-red-300">{error}</p>}

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-4">
          {info && link ? (
            <GlassCard className="flex flex-col gap-4">
              <div className="flex gap-4">
                {info.thumbnail && (
                  <img
                    src={info.thumbnail}
                    alt=""
                    className={`shrink-0 rounded-xl object-cover ${link.kind === "youtube" ? "h-24 w-40" : "h-28 w-28"}`}
                  />
                )}
                <div className="grid min-w-0 flex-1 gap-2">
                  <Labeled label="Canción">
                    <TextInput value={title} onChange={(e) => setTitle(e.target.value)} />
                  </Labeled>
                  <Labeled label="Artista">
                    <TextInput
                      value={artist}
                      placeholder={info.via === "spotify-oembed" ? "Spotify no lo dice sin tus credenciales; escríbelo" : ""}
                      onChange={(e) => setArtist(e.target.value)}
                    />
                  </Labeled>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <span className="rounded-md bg-white/8 px-2 py-0.5">{link.kind === "youtube" ? "YouTube" : "Spotify"}</span>
                {info.durationMs && <span>{formatTime(info.durationMs)}</span>}
                {link.kind === "spotify" && link.type !== "track" && (
                  <span>Es {SPOTIFY_TYPE_ES[link.type]}; para buscar la tab conviene el link de una canción.</span>
                )}
                {info.via === "youtube-oembed" && <span>Revisa canción y artista: los saqué del título del video.</span>}
                <button className="ml-auto inline-flex items-center gap-1 text-accent hover:underline" onClick={() => openExternal(link.url)}>
                  <ExternalLink size={12} /> Abrir original
                </button>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                {searches.map((s) => (
                  <button
                    key={s.site}
                    onClick={() => openExternal(s.url)}
                    className="rounded-xl bg-white/6 p-3 text-left transition-colors hover:bg-white/12"
                  >
                    <div className="flex items-center justify-between text-sm font-medium">
                      {s.site} <ExternalLink size={13} className="text-ink-muted" />
                    </div>
                    <div className="text-xs text-ink-muted">{s.label}</div>
                  </button>
                ))}
              </div>
              <p className="text-xs text-ink-muted">
                Cuando encuentres la tab, descárgala en Guitar Pro o MusicXML (si el sitio lo permite) e impórtala en Tablaturas.
              </p>

              <div className="flex flex-wrap justify-end gap-2">
                {existing ? (
                  <Button variant="ghost" className="glass-card" onClick={() => navigate(`/tabs?song=${existing.id}`)}>
                    <Check size={16} /> Ya está en tu biblioteca · ver tabs
                  </Button>
                ) : (
                  <Button disabled={!title.trim()} onClick={saveSong}>
                    <Library size={16} /> Guardar en la biblioteca
                  </Button>
                )}
              </div>
            </GlassCard>
          ) : (
            !loading && (
              <GlassCard className="text-sm text-ink-soft">
                <p>Funciona con:</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-muted">
                  <li>Canciones de Spotify (open.spotify.com/track/… o spotify:track:…)</li>
                  <li>Videos de YouTube y YouTube Music, incluidos youtu.be y Shorts</li>
                </ul>
                <p className="mt-3 text-xs text-ink-muted">
                  Fretlab no descarga tabs de otros sitios: abre la búsqueda en tu navegador para respetar sus condiciones.
                </p>
              </GlassCard>
            )
          )}
          <SpotifySettings />
        </div>

        <GlassCard className="flex flex-col gap-2 self-start">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Links recientes</h3>
            {history.length > 0 && (
              <button
                className="text-xs text-ink-muted hover:text-ink"
                onClick={() => {
                  clearHistory();
                  setHistory([]);
                }}
              >
                Borrar
              </button>
            )}
          </div>
          {history.length === 0 && <p className="text-sm text-ink-muted">Aquí aparecen los links que vayas pegando.</p>}
          {history.map((h) => (
            <button
              key={h.url}
              onClick={() => {
                setInput(h.url);
                void lookup(h.url);
              }}
              className="flex items-center gap-3 rounded-xl bg-white/5 p-2 text-left hover:bg-white/10"
            >
              {h.thumbnail ? (
                <img src={h.thumbnail} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
              ) : (
                <div className="h-10 w-10 shrink-0 rounded-lg bg-white/10" />
              )}
              <span className="min-w-0">
                <span className="block truncate text-sm">{h.title || h.url}</span>
                <span className="block truncate text-xs text-ink-muted">
                  {h.artist || (h.kind === "youtube" ? "YouTube" : "Spotify")}
                </span>
              </span>
            </button>
          ))}
        </GlassCard>
      </div>
    </div>
  );
}

function SpotifySettings() {
  const [open, setOpen] = useState(false);
  const [creds, setCreds] = useState(() => loadSpotifyCredentials() ?? { clientId: "", clientSecret: "" });
  const [saved, setSaved] = useState(() => loadSpotifyCredentials() !== null);

  const save = () => {
    const clean = { clientId: creds.clientId.trim(), clientSecret: creds.clientSecret.trim() };
    if (!clean.clientId || !clean.clientSecret) return;
    saveSpotifyCredentials(clean);
    setSaved(true);
  };
  const remove = () => {
    saveSpotifyCredentials(null);
    setCreds({ clientId: "", clientSecret: "" });
    setSaved(false);
  };

  return (
    <GlassCard className="flex flex-col gap-3 !py-3">
      <button className="flex items-center gap-2 text-left text-sm" onClick={() => setOpen((v) => !v)}>
        <KeyRound size={15} className="text-accent" />
        <span className="flex-1">
          Spotify con artista {saved ? <span className="text-xs text-accent">· conectado</span> : <span className="text-xs text-ink-muted">· opcional</span>}
        </span>
        <ChevronDown size={15} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <ol className="list-decimal space-y-1 pl-5 text-xs text-ink-soft">
            <li>
              Entra a{" "}
              <button className="text-accent hover:underline" onClick={() => openExternal("https://developer.spotify.com/dashboard")}>
                developer.spotify.com/dashboard
              </button>{" "}
              con tu cuenta y crea una app (es gratis).
            </li>
            <li>En Redirect URI pon http://127.0.0.1:8888/callback y marca Web API.</li>
            <li>Copia el Client ID y el Client Secret y pégalos aquí.</li>
          </ol>
          <div className="grid gap-2 sm:grid-cols-2">
            <TextInput
              placeholder="Client ID"
              value={creds.clientId}
              onChange={(e) => setCreds({ ...creds, clientId: e.target.value })}
            />
            <TextInput
              type="password"
              placeholder="Client Secret"
              value={creds.clientSecret}
              onChange={(e) => setCreds({ ...creds, clientSecret: e.target.value })}
            />
          </div>
          <p className="text-[11px] text-ink-muted">Se guardan solo en este computador y nunca van al repositorio.</p>
          <div className="flex justify-end gap-2">
            {saved && (
              <Button variant="ghost" onClick={remove}>
                <X size={16} /> Quitar
              </Button>
            )}
            <Button onClick={save} disabled={!creds.clientId.trim() || !creds.clientSecret.trim()}>
              Guardar
            </Button>
          </div>
        </>
      )}
    </GlassCard>
  );
}
