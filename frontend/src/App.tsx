import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { AuroraBackdrop, CompassMark, Wordmark } from "./components/Brand";
import CommandPalette from "./components/CommandPalette";
import Icon from "./components/Icon";
import { PageLoader } from "./components/Loader";
import { REPO_URL } from "./lib/constants";
import { useTheme } from "./lib/useTheme";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";

const Intake = lazy(() => import("./pages/Intake"));
const Results = lazy(() => import("./pages/Results"));
const MigrationPlanPage = lazy(() => import("./pages/MigrationPlan"));
const History = lazy(() => import("./pages/History"));
const Explore = lazy(() => import("./pages/Explore"));
const Help = lazy(() => import("./pages/Help"));

const NAV_ITEMS = [
  { to: "/explore", label: "Explore", icon: "explore" },
  { to: "/assessments/new", label: "Assess", icon: "intake" },
  { to: "/migrations/new", label: "Migrate", icon: "migrate" },
  { to: "/history", label: "History", icon: "history" },
  { to: "/help", label: "Help", icon: "help" },
];

function isMac(): boolean {
  return typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
}

function NavItems({ onNavigate, vertical = false }: { onNavigate?: () => void; vertical?: boolean }) {
  return (
    <>
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `group relative flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-medium transition ${
              isActive ? "bg-brand-500/15 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            } ${vertical ? "py-2.5" : ""}`
          }
        >
          {({ isActive }) => (
            <>
              <Icon name={item.icon} className={`h-4 w-4 ${isActive ? "text-brand-500" : "text-slate-400 group-hover:text-slate-600"}`} />
              {item.label}
              {!vertical && (
                <span
                  className={`absolute inset-x-3 -bottom-[9px] h-0.5 origin-left rounded-full bg-neon-gradient transition-transform duration-300 ${
                    isActive ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              )}
            </>
          )}
        </NavLink>
      ))}
    </>
  );
}

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-surface/60 text-slate-600 hover:border-brand-400 hover:text-brand-600"
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={theme === "dark" ? "Light theme" : "Dark theme"}
    >
      <Icon name={theme === "dark" ? "sun" : "moon"} className="h-4 w-4" />
    </button>
  );
}

function Header({ onOpenPalette }: { onOpenPalette: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-300 ${
        scrolled ? "border-slate-200/70 bg-canvas/75 shadow-soft backdrop-blur-xl" : "border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
        <Link to="/" className="group flex items-center gap-2.5" aria-label="DBCompass home">
          <CompassMark className="h-9 w-9 transition-transform duration-500 group-hover:rotate-[20deg] group-hover:scale-105" />
          <Wordmark />
        </Link>
        <nav className="ml-4 hidden flex-1 items-center gap-1 lg:flex" aria-label="Main">
          <NavItems />
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPalette}
            className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-surface/60 py-1.5 pl-3 pr-1.5 text-sm text-slate-500 hover:border-brand-400 hover:text-slate-700 md:flex"
            aria-label="Open command palette"
          >
            <Icon name="search" className="h-4 w-4" />
            <span className="pr-6">Search…</span>
            <span className="kbd">{isMac() ? "⌘" : "Ctrl"} K</span>
          </button>
          <ThemeToggle />
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="hidden h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-surface/60 text-slate-600 hover:border-brand-400 hover:text-brand-600 sm:grid"
            aria-label="Source code on GitHub"
          >
            <Icon name="github" className="h-4 w-4" />
          </a>
          <Link to="/assessments/new" className="btn-primary hidden px-3.5 py-2 sm:inline-flex">
            Get started
          </Link>
          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-xl text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon name={menuOpen ? "close" : "menu"} className="h-5 w-5" />
          </button>
        </div>
      </div>
      {menuOpen && (
        <nav className="glass mx-4 mb-3 flex animate-fade-up flex-col gap-1 rounded-2xl p-2 lg:hidden" aria-label="Main (mobile)">
          <NavItems vertical onNavigate={() => setMenuOpen(false)} />
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenPalette();
            }}
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            <Icon name="search" className="h-4 w-4 text-slate-400" /> Search and commands
          </button>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200/60">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm text-slate-500 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <CompassMark className="h-8 w-8" />
            <Wordmark />
          </div>
          <p className="mt-3 max-w-sm">
            An open-source advisor that picks the right database, cloud, size and cost for an application, explains every decision and plans
            the migration.
          </p>
        </div>
        <div>
          <p className="eyebrow !text-slate-400">Product</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link className="link-underline hover:text-slate-800" to="/assessments/new">
                New assessment
              </Link>
            </li>
            <li>
              <Link className="link-underline hover:text-slate-800" to="/explore">
                Service catalog
              </Link>
            </li>
            <li>
              <Link className="link-underline hover:text-slate-800" to="/migrations/new">
                Migration planner
              </Link>
            </li>
            <li>
              <Link className="link-underline hover:text-slate-800" to="/help">
                Guides
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="eyebrow !text-slate-400">Project</p>
          <ul className="mt-3 space-y-2">
            <li>
              <a className="link-underline hover:text-slate-800" href={REPO_URL} target="_blank" rel="noreferrer">
                Source on GitHub
              </a>
            </li>
            <li>
              <a className="link-underline hover:text-slate-800" href="/api/docs" target="_blank" rel="noreferrer">
                REST API (OpenAPI)
              </a>
            </li>
            <li>
              <a
                className="link-underline hover:text-slate-800"
                href={`${REPO_URL}/blob/main/docs/11_TECHNICAL_REFERENCE.md`}
                target="_blank"
                rel="noreferrer"
              >
                Architecture
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-200/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 font-mono text-[11px] text-slate-400">
          <span>© {new Date().getFullYear()} DBCompass · MIT licensed</span>
          <span>List prices from the official AWS, Google Cloud and Azure price lists</span>
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  const location = useLocation();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const closePalette = useCallback(() => setPaletteOpen(false), []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isHome = location.pathname === "/";

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      <AuroraBackdrop />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <Header onOpenPalette={() => setPaletteOpen(true)} />
      <main id="main" className={isHome ? "flex-1" : "mx-auto w-full max-w-7xl flex-1 px-4 py-8"}>
        <div key={location.pathname} className="animate-fade-up">
          <Suspense fallback={<PageLoader label="Loading" steps={["Warming up the engine"]} />}>
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/assessments/new" element={<Intake />} />
              <Route path="/assessments/:id" element={<Results />} />
              <Route path="/migrations/new" element={<MigrationPlanPage />} />
              <Route path="/migrations/:id" element={<MigrationPlanPage />} />
              <Route path="/history" element={<History />} />
              <Route path="/help" element={<Help />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </div>
      </main>
      <Footer />
      <CommandPalette open={paletteOpen} onClose={closePalette} />
    </div>
  );
}
