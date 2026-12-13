import type { ComponentType } from "react";
import { HashRouter, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { ComingSoon } from "./components/layout/ComingSoon";
import { AmpPage } from "./features/amp/AmpPage";
import { ConnectorPage } from "./features/connector/ConnectorPage";
import { EnglishPage } from "./features/english/EnglishPage";
import { LessonsPage } from "./features/lessons/LessonsPage";
import { LibraryPage } from "./features/library/LibraryPage";
import { MetronomePage } from "./features/metronome/MetronomePage";
import { PracticePage } from "./features/practice/PracticePage";
import { MODULES } from "./features/registry";
import { TabEditorPage } from "./features/tabs/TabEditorPage";
import { VisualizerPage } from "./features/visualizer/VisualizerPage";
import { TabsPage } from "./features/tabs/TabsPage";
import { TunerPage } from "./features/tuner/TunerPage";

const PAGES: Record<string, ComponentType> = {
  library: LibraryPage,
  tabs: TabsPage,
  metronome: MetronomePage,
  tuner: TunerPage,
  amp: AmpPage,
  practice: PracticePage,
  lessons: LessonsPage,
  connector: ConnectorPage,
  visualizer: VisualizerPage,
  english: EnglishPage,
};

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/tabs/editor/:id?" element={<TabEditorPage />} />
          {MODULES.map((module) => {
            const Page = PAGES[module.id];
            return (
              <Route
                key={module.id}
                path={module.path}
                element={Page ? <Page /> : <ComingSoon module={module} />}
              />
            );
          })}
        </Route>
      </Routes>
    </HashRouter>
  );
}
