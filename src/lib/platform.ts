import { isTauri } from "@tauri-apps/api/core";

/** true cuando la app corre dentro de Tauri; false en `npm run dev` en el navegador. */
export const inTauri = (): boolean => isTauri();
