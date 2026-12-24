import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, ArrowLeftRight, Users, LogOut as LogOutIcon, Sun, Moon, Wallet2, ChevronDown, Plus } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useWorkspace } from "../context/WorkspaceContext";
import { useTheme } from "../context/ThemeContext";
import { money } from "../lib/format";
import AddTransactionSheet from "./AddTransactionSheet";

const NAV = [
  { to: "", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "transactions", label: "Transactions", icon: ArrowLeftRight },
  { to: "founders", label: "Founders", icon: Users },
  { to: "exit", label: "Exit snapshot", icon: Wallet2 },
];

export default function AppShell() {
  const { user, workspaces, logout } = useAuth();
  const { workspace, calc, loading, workspaceId } = useWorkspace();
  const { theme, toggle } = useTheme();
  const nav = useNavigate();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const cash = calc?.cashRemaining ?? 0;

  return (
    <div className="min-h-full flex flex-col lg:flex-row bg-bg">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 flex-col border-r border-border bg-surface shrink-0">
        <div className="p-5 border-b border-border relative">
          <button
            onClick={() => setSwitcherOpen((s) => !s)}
            className="w-full flex items-center gap-2.5 text-left group"
          >
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shrink-0">
              <Wallet2 size={16} className="text-accentInk" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-display font-semibold text-sm truncate">{workspace?.name || "Loading…"}</div>
              <div className="text-xs text-muted">Founder Ledger</div>
            </div>
            <ChevronDown size={15} className="text-muted group-hover:text-ink shrink-0" />
          </button>
          {switcherOpen && (
            <div className="absolute left-5 right-5 top-[88%] mt-1 bg-surface border border-border rounded-xl shadow-card z-20 overflow-hidden rise-in">
              {workspaces.map((w) => (
                <button
                  key={w.id}
                  onClick={() => {
                    setSwitcherOpen(false);
                    nav(`/w/${w.id}`);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 text-sm hover:bg-surface2 transition-colors ${
                    w.id === workspaceId ? "text-accent font-medium" : "text-ink"
                  }`}
                >
                  {w.name}
                </button>
              ))}
              <button
                onClick={() => {
                  setSwitcherOpen(false);
                  nav("/onboarding");
                }}
                className="w-full text-left px-3.5 py-2.5 text-sm text-muted hover:bg-surface2 flex items-center gap-1.5 border-t border-border"
              >
                <Plus size={14} /> New or join workspace
              </button>
            </div>
          )}
        </div>

        <nav className="flex-1 p-3 space-y-0.5">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive ? "bg-accent/10 text-accent" : "text-muted hover:text-ink hover:bg-surface2"
                }`
              }
            >
              <item.icon size={17} />
              {item.label}
            </NavLink>
          ))}
          <NavLink
            to="settings"
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive ? "bg-accent/10 text-accent" : "text-muted hover:text-ink hover:bg-surface2"
              }`
            }
          >
            Settings
          </NavLink>
        </nav>

        <div className="p-3 border-t border-border space-y-0.5">
          <button
            onClick={toggle}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-muted hover:text-ink hover:bg-surface2 transition-colors"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
          <button
            onClick={() => {
              logout();
              nav("/login");
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-muted hover:text-bad hover:bg-bad/10 transition-colors"
          >
            <LogOutIcon size={16} />
            Sign out
          </button>
          <div className="flex items-center gap-2 px-3 pt-2 text-xs text-muted">
            <div className="w-5 h-5 rounded-full bg-surface2 border border-border flex items-center justify-center text-[10px] font-medium">
              {user?.name?.[0]}
            </div>
            <span className="truncate">{user?.name}</span>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur border-b border-border">
          <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5">
            <div className="lg:hidden flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
                <Wallet2 size={14} className="text-accentInk" />
              </div>
              <span className="font-display font-semibold text-sm truncate max-w-[140px]">{workspace?.name}</span>
            </div>
            <div className="hidden lg:block" />
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-[11px] text-muted leading-tight">Cash in account</div>
                <div className={`tabular font-mono font-semibold text-base leading-tight ${cash < 0 ? "text-bad" : "text-accent"}`}>
                  {loading ? "…" : money(cash)}
                </div>
              </div>
              <button onClick={toggle} className="lg:hidden p-2 rounded-lg text-muted hover:bg-surface2">
                {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
              </button>
              <button
                onClick={() => setAddOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 bg-accent text-accentInk text-sm font-semibold px-3.5 py-2 rounded-lg hover:brightness-110 transition-all active:scale-[0.98]"
              >
                <Plus size={16} /> Add entry
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-5 pb-24 lg:pb-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>

        {/* Mobile bottom nav */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface border-t border-border flex items-stretch px-1 pb-[env(safe-area-inset-bottom)]">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                  isActive ? "text-accent" : "text-muted"
                }`
              }
            >
              <item.icon size={19} />
              {item.label.split(" ")[0]}
            </NavLink>
          ))}
          <button
            onClick={() => setAddOpen(true)}
            className="flex-1 flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium text-muted"
          >
            <span className="w-7 h-7 rounded-full bg-accent text-accentInk flex items-center justify-center -mt-1">
              <Plus size={16} />
            </span>
            Add
          </button>
        </nav>
      </div>

      <AddTransactionSheet open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}
