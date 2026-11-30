import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchSamples, type Sample } from "../api/catalog";
import { useRunSample } from "../hooks/useRunSample";
import { useTheme } from "../lib/useTheme";
import Icon from "./Icon";

interface PaletteAction {
  id: string;
  label: string;
  hint: string;
  icon: string;
  group: "Navigate" | "Try a sample" | "Preferences";
  perform: () => void;
}

/** ⌘K / Ctrl+K command palette: jump anywhere, run a sample scenario, switch theme. */
export default function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { run, runningId } = useRunSample();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [samples, setSamples] = useState<Sample[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
      if (samples.length === 0) {
        fetchSamples()
          .then(setSamples)
          .catch(() => setSamples([]));
      }
    }
  }, [open, samples.length]);

  const actions = useMemo<PaletteAction[]>(() => {
    const go = (path: string) => () => {
      navigate(path);
      onClose();
    };
    const list: PaletteAction[] = [
      { id: "home", label: "Home", hint: "Landing page", icon: "home", group: "Navigate", perform: go("/") },
      {
        id: "assess",
        label: "New assessment",
        hint: "Guided intake, about five minutes",
        icon: "intake",
        group: "Navigate",
        perform: go("/assessments/new"),
      },
      {
        id: "explore",
        label: "Explore the catalog",
        hint: "40 database services on three clouds",
        icon: "explore",
        group: "Navigate",
        perform: go("/explore"),
      },
      {
        id: "migrate",
        label: "Plan a migration",
        hint: "Strategy, runbook, risks and rollback",
        icon: "migrate",
        group: "Navigate",
        perform: go("/migrations/new"),
      },
      { id: "history", label: "History", hint: "Your past assessments", icon: "history", group: "Navigate", perform: go("/history") },
      {
        id: "help",
        label: "Help and guides",
        hint: "How recommendations work, per-engine queries",
        icon: "help",
        group: "Navigate",
        perform: go("/help"),
      },
    ];
    samples.forEach((sample) =>
      list.push({
        id: `sample-${sample.id}`,
        label: sample.title,
        hint: sample.tagline,
        icon: sample.icon,
        group: "Try a sample",
        perform: () => {
          void run(sample).then(onClose);
        },
      }),
    );
    list.push({
      id: "theme",
      label: theme === "dark" ? "Switch to light theme" : "Switch to dark theme",
      hint: "Also on the header toggle",
      icon: theme === "dark" ? "sun" : "moon",
      group: "Preferences",
      perform: () => {
        toggleTheme();
        onClose();
      },
    });
    return list;
  }, [navigate, onClose, run, samples, theme, toggleTheme]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return actions;
    return actions.filter((action) => `${action.label} ${action.hint} ${action.group}`.toLowerCase().includes(needle));
  }, [actions, query]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  if (!open) return null;

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => Math.min(current + 1, filtered.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => Math.max(current - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      filtered[active]?.perform();
    } else if (event.key === "Escape") {
      onClose();
    }
  };

  let lastGroup = "";
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <button
        type="button"
        aria-label="Close command palette"
        className="absolute inset-0 animate-fade-in bg-night-950/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="card-neon relative w-full max-w-xl animate-fade-up overflow-hidden shadow-lift" onKeyDown={onKeyDown}>
        <div className="flex items-center gap-3 border-b border-slate-200/70 px-4">
          <Icon name="search" className="h-5 w-5 text-brand-500" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search pages, samples, actions…"
            className="w-full !rounded-none !border-0 !bg-transparent py-4 text-base !ring-0"
            aria-label="Search commands"
          />
          <span className="kbd">Esc</span>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
          {filtered.length === 0 && <li className="px-3 py-6 text-center text-sm text-slate-500">Nothing matches “{query}”.</li>}
          {filtered.map((action, index) => {
            const header = action.group !== lastGroup ? action.group : null;
            lastGroup = action.group;
            const selected = index === active;
            return (
              <li key={action.id} role="option" aria-selected={selected}>
                {header && (
                  <p className="px-3 pb-1 pt-3 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">{header}</p>
                )}
                <button
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onClick={action.perform}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ${selected ? "bg-brand-500/15 text-slate-900" : "text-slate-700"}`}
                >
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${selected ? "bg-brand-gradient text-white shadow-glow" : "bg-slate-100 text-slate-500"}`}
                  >
                    <Icon name={action.icon} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{action.label}</span>
                    <span className="block truncate text-xs text-slate-500">
                      {runningId && action.id === `sample-${runningId}` ? "Running the engine…" : action.hint}
                    </span>
                  </span>
                  {selected && <Icon name="arrow" className="h-4 w-4 text-brand-500" />}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center justify-between border-t border-slate-200/70 px-4 py-2 text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="kbd">↑</span>
            <span className="kbd">↓</span> to move · <span className="kbd">↵</span> to run
          </span>
          <span className="font-mono">DBCompass</span>
        </div>
      </div>
    </div>
  );
}
