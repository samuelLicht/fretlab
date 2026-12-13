import { Search } from "lucide-react";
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
          placeholder="Buscar canciones, tabs o presets"
        />
      </label>
    </header>
  );
}
