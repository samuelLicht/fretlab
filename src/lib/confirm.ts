import { ask, message } from "@tauri-apps/plugin-dialog";
import { inTauri } from "./platform";

export async function confirmAction(text: string): Promise<boolean> {
  if (inTauri()) return ask(text, { title: "Fretlab", kind: "warning" });
  return window.confirm(text);
}

export async function notify(text: string, kind: "info" | "error" = "info"): Promise<void> {
  if (inTauri()) {
    await message(text, { title: "Fretlab", kind: kind === "error" ? "error" : "info" });
    return;
  }
  window.alert(text);
}
