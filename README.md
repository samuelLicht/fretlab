# Fretlab

App de escritorio para aprender guitarra eléctrica: tablaturas con reproducción MIDI, metrónomo, afinador, presets de amplificador por canción, rutina de práctica y más. Funciona de forma local, sin cuentas ni servidores.

Hecha con **Tauri 2**, **React + TypeScript**, **Tailwind CSS** y **SQLite**.

## Módulos y fases

| Fase | Módulo | Qué hace |
| --- | --- | --- |
| 1 | Biblioteca | Canciones con sus tablaturas, enlaces y presets |
| 1 | Tablaturas | Abre Guitar Pro y MusicXML y los reproduce con MIDI (alphaTab) |
| 1 | Metrónomo | Tempo preciso con acentos, subdivisiones y tap tempo |
| 1 | Afinador | Afinación por micrófono |
| 1 | Ampli | Presets del Fender Champion II 25, exportables como archivo |
| 2 | Editor de tabs | Escribe tus propias tabs en alphaTex con vista previa y reproducción |
| 2 | Lecciones | 11 lecciones con tempo objetivo, progreso y tono sugerido para el ampli |
| 2 | Práctica | Rutina diaria de 1 hora por bloques, racha de días y calendario |
| 3 | Conector | Link de Spotify o YouTube → canción y artista → búsqueda de la tablatura |
| 4 | Visualizador | Orbe, anillo y partículas 3D que reaccionan al micrófono o a un archivo (three.js) |
| 5 | Inglés | Tarjetas con repaso espaciado, quiz, dictado, completar frases, conversaciones y misiones diarias |

### Conector y Spotify

Los links de YouTube funcionan sin configurar nada. Para Spotify, la app lee el título de la canción; si además quieres el artista exacto, crea una app gratuita en el [panel de desarrolladores de Spotify](https://developer.spotify.com/dashboard) y pega su Client ID y Client Secret en el conector. Se guardan solo en tu equipo.

### Inglés

La pronunciación usa las voces del sistema. En Windows puedes agregar una voz en inglés en Configuración → Hora e idioma → Voz.

## Requisitos (Windows)

1. [Node.js](https://nodejs.org/) 20 o superior.
2. [Rust](https://www.rust-lang.org/tools/install) (instalador `rustup`).
3. Microsoft C++ Build Tools con la carga de trabajo **Desarrollo para el escritorio con C++**.
4. WebView2 (ya viene con Windows 10 y 11).

Guía oficial: <https://v2.tauri.app/start/prerequisites/>

## Cómo correrla

```bash
npm install
npm run tauri dev
```

Para correr las pruebas:

```bash
npm test
```

Para generar el instalador:

```bash
npm run tauri build
```

## Estructura

```
fretlab/
├── src/                     # Frontend (React + TypeScript)
│   ├── components/
│   │   ├── layout/          # Ventana, barra lateral, encabezados
│   │   └── ui/              # Botones, tarjetas de vidrio
│   ├── features/            # Un módulo por carpeta + registry.ts
│   ├── lib/                 # Acceso a SQLite y utilidades
│   └── styles/              # Tema y estilos de vidrio
├── src-tauri/               # Parte nativa (Rust)
│   ├── migrations/          # Esquema SQLite
│   ├── capabilities/        # Permisos de la ventana
│   └── src/
└── public/                  # Archivos estáticos (soundfont, lecciones)
```

## Tablaturas y derechos de autor

Fretlab no descarga tablaturas de sitios de terceros. El conector solo abre la búsqueda en el navegador; las tabs se importan desde archivos propios o se escriben en el editor.

## Licencia

[MIT](LICENSE) © Samuel Díaz
