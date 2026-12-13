import { useCallback, useEffect, useState } from "react";
import type { Repository } from "./repository";

/** Carga una colección del repositorio y expone una función para recargarla. */
export function useCollection<T, I>(repo: Repository<T, I>) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setItems(await repo.list());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [repo]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { items, loading, error, reload };
}
