import { Pause, Play, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { usePractice } from "../../features/practice/PracticeContext";
import { formatClock } from "../../features/practice/stats";
import { useSearch } from "../../lib/search";

export function TopBar() {
  const { query, setQuery } = useSearch();
  return (
    <header className="flex items-center gap-3 px-6 pt-5">
      <label className="glass-input flex w-80 items-center gap-2 px-3 py-2 text-sm">
        <Search size={15} className="text-ink-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full bg-transparent outline-none placeholder:text-ink-muted"
          placeholder="Buscar canciones, tabs, presets o lecciones"
        />
      </label>
      <PracticePill />
    </header>
  );
}

/** Muestra la sesión de práctica en curso desde cualquier pantalla. */
function PracticePill() {
  const practice = usePractice();
  const navigate = useNavigate();
  if (!practice.current) return null;
  const running = practice.status === "running";
  return (
    <div className="glass-card ml-auto flex items-center gap-1 py-1 pl-1 pr-3 text-sm">
      <button
        className="grid h-7 w-7 place-items-center rounded-lg bg-white text-neutral-900"
        onClick={running ? practice.pause : practice.resume}
        aria-label={running ? "Pausar práctica" : "Seguir práctica"}
      >
        {running ? <Pause size={14} /> : <Play size={14} />}
      </button>
      <button className="flex items-center gap-2 pl-1" onClick={() => navigate("/practica")}>
        <span className="text-ink-soft">{practice.current.name}</span>
        <span className="font-medium tabular-nums">{formatClock(practice.remainingInBlock)}</span>
      </button>
    </div>
  );
}
