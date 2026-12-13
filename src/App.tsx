import { HashRouter, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { ComingSoon } from "./components/layout/ComingSoon";
import { MODULES } from "./features/registry";

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          {MODULES.map((module) => (
            <Route
              key={module.id}
              path={module.path}
              element={<ComingSoon module={module} />}
            />
          ))}
        </Route>
      </Routes>
    </HashRouter>
  );
}
