import { openUrl } from "@tauri-apps/plugin-opener";
import { inTauri } from "./platform";

/** Abre un enlace http(s) en el navegador del sistema. */
export async function openExternal(url: string): Promise<void> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return;
  if (inTauri()) await openUrl(parsed.toString());
  else window.open(parsed.toString(), "_blank", "noopener");
}
