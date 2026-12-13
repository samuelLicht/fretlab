import { NavLink } from "react-router-dom";
import { MODULES } from "../../features/registry";

export function Sidebar() {
  return (
    <nav className="flex w-16 flex-col items-center gap-1 border-r border-glass-line py-4">
      <div className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-glass-strong text-lg font-semibold">
        F
      </div>
      {MODULES.map(({ id, path, label, icon: Icon }) => (
        <NavLink
          key={id}
          to={path}
          end={path === "/"}
          title={label}
          className={({ isActive }) =>
            `grid h-10 w-10 place-items-center rounded-xl transition-colors ${
              isActive ? "bg-white/12 text-ink" : "text-ink-muted hover:bg-white/6 hover:text-ink"
            }`
          }
        >
          <Icon size={18} strokeWidth={1.75} />
        </NavLink>
      ))}
    </nav>
  );
}
