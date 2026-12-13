import { Outlet } from "react-router-dom";
import { PracticeProvider } from "../../features/practice/PracticeContext";
import { SearchProvider } from "../../lib/search";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

export function AppShell() {
  return (
    <SearchProvider>
      <PracticeProvider>
        <div className="app-backdrop flex h-full items-center justify-center p-6">
          <div className="glass-panel flex h-full w-full overflow-hidden">
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col">
              <TopBar />
              <main className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-5">
                <Outlet />
              </main>
            </div>
          </div>
        </div>
      </PracticeProvider>
    </SearchProvider>
  );
}
