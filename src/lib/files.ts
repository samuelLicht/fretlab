import { open, save } from "@tauri-apps/plugin-dialog";
import {
  BaseDirectory,
  exists,
  mkdir,
  readFile,
  remove,
  writeFile,
  writeTextFile,
} from "@tauri-apps/plugin-fs";
import { inTauri } from "./platform";

export interface PickedFile {
  name: string;
  extension: string;
  bytes: Uint8Array;
}

export interface FileFilter {
  name: string;
  extensions: string[];
}

const extensionOf = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";
const baseName = (path: string) => path.split(/[\\/]/).pop() ?? path;

/** Pide al usuario un archivo y devuelve su contenido (null si cancela). */
export async function pickFile(filter: FileFilter): Promise<PickedFile | null> {
  if (inTauri()) {
    const path = await open({ multiple: false, directory: false, filters: [filter] });
    if (typeof path !== "string") return null;
    const name = baseName(path);
    return { name, extension: extensionOf(name), bytes: await readFile(path) };
  }
  return pickFileInBrowser(filter);
}

function pickFileInBrowser(filter: FileFilter): Promise<PickedFile | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = filter.extensions.map((e) => `.${e}`).join(",");
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      resolve({
        name: file.name,
        extension: extensionOf(file.name),
        bytes: new Uint8Array(await file.arrayBuffer()),
      });
    };
    input.click();
  });
}

/** Guarda texto en un archivo que el usuario elige. Devuelve false si cancela. */
export async function saveTextAs(defaultName: string, text: string, filter: FileFilter): Promise<boolean> {
  if (inTauri()) {
    const path = await save({ defaultPath: defaultName, filters: [filter] });
    if (!path) return false;
    await writeTextFile(path, text);
    return true;
  }
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = defaultName;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

export const decodeText = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

/* ---------- Archivos de tablaturas dentro de la carpeta de datos ---------- */

const TABS_DIR = "tabs";
const sessionFiles = new Map<string, Uint8Array>();

export async function storeTabFile(id: number, extension: string, bytes: Uint8Array): Promise<string> {
  const relative = `${TABS_DIR}/${id}.${extension}`;
  if (!inTauri()) {
    sessionFiles.set(relative, bytes);
    return relative;
  }
  if (!(await exists(TABS_DIR, { baseDir: BaseDirectory.AppData }))) {
    await mkdir(TABS_DIR, { baseDir: BaseDirectory.AppData, recursive: true });
  }
  await writeFile(relative, bytes, { baseDir: BaseDirectory.AppData });
  return relative;
}

export async function loadTabFile(relative: string): Promise<Uint8Array | null> {
  if (!inTauri()) return sessionFiles.get(relative) ?? null;
  if (!(await exists(relative, { baseDir: BaseDirectory.AppData }))) return null;
  return readFile(relative, { baseDir: BaseDirectory.AppData });
}

export async function deleteTabFile(relative: string): Promise<void> {
  if (!inTauri()) {
    sessionFiles.delete(relative);
    return;
  }
  if (await exists(relative, { baseDir: BaseDirectory.AppData })) {
    await remove(relative, { baseDir: BaseDirectory.AppData });
  }
}

