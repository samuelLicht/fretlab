import type { TabFormat } from "../../lib/types";

export const TAB_EXTENSIONS = ["gp", "gp3", "gp4", "gp5", "gpx", "xml", "musicxml", "mxl"];

export const TAB_FILTER = { name: "Tablaturas (Guitar Pro, MusicXML)", extensions: TAB_EXTENSIONS };

export function formatFromExtension(extension: string): TabFormat | null {
  const ext = extension.toLowerCase();
  if (ext.startsWith("gp")) return "gp";
  if (ext === "xml" || ext === "musicxml" || ext === "mxl") return "musicxml";
  return null;
}

export const stripExtension = (name: string) => name.replace(/\.[^.]+$/, "");

export function formatTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
