import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCatalog, fetchSamples, type CatalogStats, type Sample } from "../api/catalog";
import { apiGet, type HealthResponse } from "../api/client";
import { DialBackdrop } from "../components/Brand";
import LogoMarquee from "../components/DatabaseLogos";
import Icon from "../components/Icon";
import Reveal from "../components/Reveal";
import { useRunSample } from "../hooks/useRunSample";
import { useCountUp } from "../hooks/useCountUp";

interface PricingStatus {
  snapshots: { csp: string; fetched_at: string | null; price_count: number }[];
  priced_services: number;
  not_priced_services: number;
}

type LoadState<T> = { status: "loading" } | { status: "ok"; data: T } | { status: "error"; message: string };

function useLoad<T>(load: () => Promise<T>): LoadState<T> {
  const [state, setState] = useState<LoadState<T>>({ status: "loading" });
  useEffect(() => {
    let cancelled = false;
    load()
      .then((data) => !cancelled && setState({ status: "ok", data }))
      .catch((error: Error) => !cancelled && setState({ status: "error", message: error.message }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount
  }, []);
  return state;
}

/* ----------------------------------------------------------------- hero: animated engine console */

interface RunRow {
  name: string;
  cloud: string;
  score: number;
  cut?: string; // filter that removes it in the example run
}

// An illustrative run, not live data: every name is a service in the knowledge base.
const RUN_ROWS: RunRow[] = [
  { name: "Amazon DocumentDB", cloud: "AWS", score: 0, cut: "shape" },
  { name: "Amazon RDS for PostgreSQL", cloud: "AWS", score: 86 },
  { name: "Oracle on Amazon EC2", cloud: "AWS", score: 0, cut: "budget" },
  { name: "AlloyDB for PostgreSQL", cloud: "GCP", score: 83 },
  { name: "Azure Managed Redis", cloud: "AZURE", score: 0, cut: "add-on" },
  { name: "Aurora PostgreSQL", cloud: "AWS", score: 91 },
  { name: "Azure Database for PostgreSQL", cloud: "AZURE", score: 78 },
];

const PHASES = ["candidates", "filter", "score", "rank"] as const;
const PHASE_MS = 2200;
const ROW_HEIGHT = 44;

function useRunPhase(): number {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setPhase((current) => (current + 1) % PHASES.length), PHASE_MS);
    return () => window.clearInterval(timer);
  }, []);
  return phase;
}

/** Row order for a phase: catalog order until ranking, then survivors by score and the removed ones below. */
function rowSlots(phase: number): number[] {
  const order = RUN_ROWS.map((_, index) => index);
  if (phase < 3) {
    return order;
  }
  const ranked = [...order].sort((left, right) => {
    const leftRow = RUN_ROWS[left];
    const rightRow = RUN_ROWS[right];
    if (Boolean(leftRow.cut) !== Boolean(rightRow.cut)) return leftRow.cut ? 1 : -1;
    return rightRow.score - leftRow.score;
  });
  const slots: number[] = [];
  ranked.forEach((rowIndex, slot) => {
    slots[rowIndex] = slot;
  });
  return slots;
}

function RunRowView({ row, slot, phase, rank }: { row: RunRow; slot: number; phase: number; rank: number | null }) {
  const removed = Boolean(row.cut) && phase >= 1;
  const scored = !row.cut && phase >= 2;
  const winner = rank === 1;
  return (
    <div
      className="absolute inset-x-0 px-3 transition-transform duration-700 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]"
      style={{ transform: `translateY(${slot * ROW_HEIGHT}px)`, height: ROW_HEIGHT }}
    >
      <div
        className={`flex h-[38px] items-center gap-3 rounded-lg border px-3 font-mono text-[12px] transition-all duration-500 ${
          winner
            ? "border-transparent bg-brand-gradient text-white shadow-glow"
            : removed
              ? "border-transparent bg-transparent text-white/40 opacity-60"
              : "border-white/5 bg-white/[0.04] text-white/85"
        }`}
      >
        <span className={`w-5 shrink-0 text-center font-bold ${rank ? (winner ? "text-white" : "text-cyan-300") : "text-white/30"}`}>
          {rank ?? "·"}
        </span>
        <span className={`min-w-0 flex-1 truncate ${removed ? "line-through decoration-pink-500 decoration-2" : ""}`}>{row.name}</span>
        {removed ? (
          <span className="shrink-0 animate-fade-in rounded border border-pink-500/50 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-pink-300">
            ✕ {row.cut}
          </span>
        ) : (
          <>
            <span className={`hidden w-20 overflow-hidden rounded-full sm:block ${winner ? "bg-white/30" : "bg-white/10"}`}>
              <span
                className={`block h-1.5 rounded-full transition-[width] duration-700 ${winner ? "bg-white" : "bg-gradient-to-r from-brand-400 to-cyan-400"}`}
                style={{ width: scored ? `${row.score}%` : "0%" }}
              />
            </span>
            <span
              className={`w-7 shrink-0 text-right font-bold tabular-nums transition-opacity duration-500 ${scored ? "opacity-100" : "opacity-0"}`}
            >
              {row.score}
            </span>
          </>
        )}
        <span className={`w-12 shrink-0 text-right text-[10px] tracking-wider ${winner ? "text-white/80" : "text-white/45"}`}>
          {row.cloud}
        </span>
      </div>
    </div>
  );
}

function EngineConsole() {
  const phase = useRunPhase();
  const slots = rowSlots(phase);
  return (
    <div className="card-neon overflow-hidden !bg-night-900/90 p-1.5 text-white shadow-lift">
      <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-pink-500/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
        <span className="ml-3 font-mono text-[11px] text-white/50">dbcompass engine · example run</span>
      </div>
      <div className="flex items-center gap-1 px-3 pb-2 pt-3 font-mono text-[11px]">
        <span className="hidden text-emerald-400 sm:inline">$</span>
        <span className="hidden text-white/70 sm:inline">rank --cloud any --tps 500</span>
        <span className="ml-auto flex gap-1">
          {PHASES.map((label, index) => (
            <span
              key={label}
              className={`rounded px-1.5 py-0.5 uppercase tracking-wider transition-colors duration-300 ${
                index === phase ? "bg-cyan-400/20 text-cyan-300" : index < phase ? "text-brand-300" : "text-white/30"
              }`}
            >
              {label}
            </span>
          ))}
        </span>
      </div>
      <div className="relative" style={{ height: RUN_ROWS.length * ROW_HEIGHT }}>
        {RUN_ROWS.map((row, index) => {
          const slot = slots[index];
          const rank = phase === 3 && !row.cut ? slot + 1 : null;
          return <RunRowView key={row.name} row={row} slot={slot} phase={phase} rank={rank} />;
        })}
      </div>
      <div className="m-1.5 flex items-center justify-between rounded-lg bg-white/[0.04] px-3 py-2.5 font-mono text-[11px]">
        <span className="text-white/60">same input → same ranking · every step traced</span>
        <span className="flex items-center gap-1.5 text-emerald-300">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> deterministic
        </span>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <DialBackdrop className="-right-[22rem] top-1/2 hidden h-[60rem] w-[60rem] -translate-y-1/2 lg:block" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-12 lg:grid-cols-[1.1fr_1fr] lg:pb-24 lg:pt-20">
        <div className="stagger">
          <a
            href="#samples"
            className="group inline-flex items-center gap-2 rounded-full border border-brand-400/40 bg-brand-500/10 py-1 pl-1 pr-3 text-xs font-semibold text-brand-700 backdrop-blur"
          >
            <span className="rounded-full bg-brand-gradient px-2 py-0.5 text-[10px] uppercase tracking-wider text-white">New</span>
            One-click sample scenarios
            <Icon name="arrow" className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </a>
          <h1 className="mt-6 font-display text-[2.6rem] font-bold leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-[4.2rem]">
            Find the right
            <span className="text-gradient block">cloud database.</span>
            <span className="block text-slate-500">In five minutes.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Describe your application. DBCompass filters 40 managed and self-hosted databases on AWS, Google Cloud and Azure, scores what
            fits, prices it from the official price lists and explains every decision, then plans the migration.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/assessments/new" className="btn-primary group px-5 py-3 text-base">
              Start an assessment
              <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
            </Link>
            <a href="#samples" className="btn-ghost px-5 py-3 text-base">
              <Icon name="play" className="h-4 w-4" /> Try a sample
            </a>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] uppercase tracking-wider text-slate-500">
            <span className="flex items-center gap-1.5">
              <Icon name="check" className="h-3.5 w-3.5 text-emerald-500" /> No sign-up
            </span>
            <span className="flex items-center gap-1.5">
              <Icon name="check" className="h-3.5 w-3.5 text-emerald-500" /> No code uploaded
            </span>
            <span className="flex items-center gap-1.5">
              <Icon name="check" className="h-3.5 w-3.5 text-emerald-500" /> Shareable results
            </span>
          </div>
        </div>
        <div className="animate-fade-up [animation-delay:200ms]">
          <EngineConsole />
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- live stats */

function Stat({ value, label, suffix = "", delayMs }: { value: number | null; label: string; suffix?: string; delayMs: number }) {
  const shown = useCountUp(value ?? 0, 1400);
  return (
    <Reveal delayMs={delayMs} className="px-6 py-6">
      <p className="font-display text-4xl font-bold tracking-tight text-slate-900">
        {value === null ? <span className="skeleton inline-block h-9 w-16 align-middle" /> : shown.toLocaleString()}
        <span className="text-gradient">{suffix}</span>
      </p>
      <p className="mt-1 text-sm text-slate-500">{label}</p>
    </Reveal>
  );
}

function StatsStrip({ stats }: { stats: LoadState<{ stats: CatalogStats }> }) {
  const data = stats.status === "ok" ? stats.data.stats : null;
  return (
    <section className="relative z-10 mx-auto max-w-7xl px-4">
      <div className="card grid grid-cols-2 divide-slate-200/70 overflow-hidden lg:grid-cols-4 lg:divide-x">
        <Stat value={data?.services ?? null} label="database services in the catalog" delayMs={0} />
        <Stat value={data?.prices ?? null} label="list prices from official price lists" delayMs={90} />
        <Stat value={data?.regions ?? null} label="cloud regions mapped" delayMs={180} />
        <Stat value={data?.rules ?? null} label="explainable rules in the engine" delayMs={270} />
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- samples */

const SAMPLE_ACCENTS = [
  "from-brand-500 to-pink-500",
  "from-cyan-500 to-brand-500",
  "from-pink-500 to-amber-400",
  "from-emerald-400 to-cyan-500",
  "from-amber-400 to-pink-500",
  "from-brand-400 to-cyan-400",
];

function Samples({ samples }: { samples: LoadState<Sample[]> }) {
  const { run, runningId, error } = useRunSample();
  return (
    <section id="samples" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="eyebrow">Try it in one click</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">Pick a scenario, get a full recommendation</h2>
          <p className="mt-3 text-slate-600">
            Each sample runs the real engine with a realistic set of answers. Open the result, then change anything you like.
          </p>
        </div>
        <Link to="/assessments/new" className="link-underline text-sm font-semibold text-brand-600">
          Or describe your own app →
        </Link>
      </Reveal>
      {error && <p className="mt-4 rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {samples.status === "loading" && [0, 1, 2, 3, 4, 5].map((index) => <div key={index} className="skeleton h-44" />)}
        {samples.status === "error" && <p className="text-sm text-rose-600">Samples could not be loaded: {samples.message}</p>}
        {samples.status === "ok" &&
          samples.data.map((sample, index) => {
            const running = runningId === sample.id;
            return (
              <Reveal key={sample.id} delayMs={(index % 3) * 90}>
                <button
                  type="button"
                  disabled={runningId !== null}
                  onClick={() => void run(sample)}
                  className="card card-hover group relative flex h-full w-full flex-col overflow-hidden p-6 text-left disabled:cursor-wait"
                >
                  <span
                    className={`absolute -right-12 -top-12 h-32 w-32 rounded-full bg-gradient-to-br opacity-20 blur-2xl transition duration-500 group-hover:scale-150 group-hover:opacity-40 ${SAMPLE_ACCENTS[index % SAMPLE_ACCENTS.length]}`}
                  />
                  <span
                    className={`relative grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br text-white shadow-soft transition duration-300 group-hover:rotate-6 group-hover:scale-110 ${SAMPLE_ACCENTS[index % SAMPLE_ACCENTS.length]}`}
                  >
                    <Icon name={sample.icon} />
                  </span>
                  <span className="relative mt-4 text-lg font-semibold text-slate-900">{sample.title}</span>
                  <span className="relative mt-1 flex-1 text-sm leading-relaxed text-slate-600">{sample.tagline}</span>
                  <span className="relative mt-4 flex flex-wrap gap-1.5">
                    {sample.tags.map((tag) => (
                      <span key={tag} className="chip">
                        {tag}
                      </span>
                    ))}
                  </span>
                  <span className="relative mt-5 flex items-center gap-2 text-sm font-semibold text-brand-600">
                    {running ? (
                      <>
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" /> Running
                        the engine…
                      </>
                    ) : (
                      <>
                        Run this sample <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
                      </>
                    )}
                  </span>
                </button>
              </Reveal>
            );
          })}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- features (bento) */

const FEATURES = [
  {
    icon: "rank",
    title: "Ranked, explainable picks",
    text: "Hard filters remove what cannot work; six weighted dimensions score the rest. Single databases or polyglot combinations (primary + cache + search).",
    wide: true,
  },
  {
    icon: "cost",
    title: "Real list prices",
    text: "Budget, Balanced and Performance tiers priced from the AWS, Google Cloud and Azure price lists, licences included, in 8 currencies.",
  },
  {
    icon: "migrate",
    title: "Migration planner",
    text: "Rehost, replatform or refactor compared over three years, with method, tools, runbook, risks and rollback.",
  },
  {
    icon: "trace",
    title: "Full rule trace",
    text: "Every result shows which rules fired, why each service was ruled out and the score per dimension.",
  },
  {
    icon: "sparkles",
    title: "Plain-English explanations",
    text: "An optional LLM writes the summary from a fact sheet; every number and service name is checked before it is shown.",
  },
  {
    icon: "doc",
    title: "Design document export",
    text: "One click to a Markdown or PDF design doc with charts, costs, the trace and the migration plan.",
    wide: true,
  },
];

function Features() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <Reveal className="max-w-2xl">
        <p className="eyebrow">What you get</p>
        <h2 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">From requirements to a decision you can defend</h2>
      </Reveal>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {FEATURES.map((feature, index) => (
          <Reveal key={feature.title} delayMs={(index % 3) * 100} className={feature.wide ? "md:col-span-2" : ""}>
            <article className="card card-hover group relative h-full overflow-hidden p-6">
              <span className="absolute inset-x-0 top-0 h-px bg-neon-gradient opacity-0 transition group-hover:opacity-100" />
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-500/10 text-brand-600 ring-1 ring-brand-500/20 transition duration-300 group-hover:bg-brand-gradient group-hover:text-white group-hover:shadow-glow">
                <Icon name={feature.icon} />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.text}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- pipeline */

const STEPS = [
  {
    icon: "intake",
    title: "Describe",
    text: 'A guided intake, one topic per screen, with "I don\'t know" everywhere. Metadata only, never code.',
  },
  { icon: "filter", title: "Filter", text: "Hard limits (data shape, SLA, residency, compliance, budget) remove what can't work." },
  {
    icon: "rank",
    title: "Score",
    text: "Performance, cost, reliability, operations, ecosystem and compliance, weighted by your priorities.",
  },
  { icon: "cost", title: "Price", text: "Instances sized from your load and priced per tier from snapshot price lists." },
  { icon: "sparkles", title: "Explain", text: "The why, the why-not, a setup guide and a migration plan, exportable as a design doc." },
];

function Pipeline() {
  return (
    <section className="relative py-20">
      <div className="mx-auto max-w-7xl px-4">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">A deterministic engine, not a guess</h2>
          <p className="mt-3 text-slate-600">
            The ranking comes from rules and data in a versioned knowledge base. The same answers always give the same result.
          </p>
        </Reveal>
        <div className="relative mt-12 grid gap-6 lg:grid-cols-5">
          <div className="absolute left-6 right-6 top-6 hidden h-px bg-neon-gradient opacity-60 lg:block" aria-hidden="true" />
          {STEPS.map((step, index) => (
            <Reveal key={step.title} delayMs={index * 110}>
              <div className="group relative">
                <span className="relative grid h-12 w-12 place-items-center rounded-2xl border border-slate-200 bg-surface text-brand-600 shadow-soft transition duration-300 group-hover:-translate-y-1 group-hover:bg-brand-gradient group-hover:text-white group-hover:shadow-glow">
                  <Icon name={step.icon} />
                </span>
                <p className="mt-4 font-mono text-[11px] text-slate-400">0{index + 1}</p>
                <h3 className="text-lg font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- databases and clouds */

const CLOUDS = [
  {
    name: "AWS",
    accent: "from-amber-400 to-pink-500",
    detail: "RDS, Aurora, DocumentDB, Keyspaces, ElastiCache, MemoryDB, Redshift, OpenSearch, Oracle Database@AWS and EC2",
  },
  {
    name: "Google Cloud",
    accent: "from-cyan-400 to-brand-500",
    detail: "Cloud SQL, AlloyDB, Memorystore, BigQuery, Vertex AI Search, Oracle Database@Google Cloud and Compute Engine",
  },
  {
    name: "Azure",
    accent: "from-brand-500 to-cyan-400",
    detail: "Azure SQL, SQL Managed Instance, PostgreSQL and MySQL Flexible Server, Cosmos DB, AI Search and Oracle Database@Azure",
  },
];

function Databases() {
  return (
    <section className="py-10">
      <div className="mx-auto max-w-7xl px-4">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="eyebrow">Coverage</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">
              Relational, document, key-value, wide-column, search and more
            </h2>
          </div>
          <Link to="/explore" className="btn-ghost">
            <Icon name="explore" className="h-4 w-4" /> Explore the catalog
          </Link>
        </Reveal>
      </div>
      <Reveal className="mx-auto mt-10 max-w-7xl">
        <LogoMarquee />
      </Reveal>
      <div className="mx-auto mt-12 grid max-w-7xl gap-5 px-4 md:grid-cols-3">
        {CLOUDS.map((cloud, index) => (
          <Reveal key={cloud.name} delayMs={index * 100}>
            <div className="card card-hover group relative h-full overflow-hidden p-6">
              <span
                className={`absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gradient-to-br opacity-25 blur-xl transition duration-500 group-hover:scale-[2] ${cloud.accent}`}
              />
              <p className="relative font-display text-xl font-bold text-slate-900">{cloud.name}</p>
              <p className="relative mt-2 text-sm leading-relaxed text-slate-600">{cloud.detail}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- principles, status and stack */

const PRINCIPLES = [
  {
    icon: "trace",
    title: "Deterministic and traced",
    text: "The engine, not an LLM, ranks. Every result shows which rules fired and why candidates were removed.",
  },
  {
    icon: "source",
    title: "Every number has a source",
    text: "Prices, SLAs and limits come from the knowledge base and official price lists, each with a source URL and a verified date.",
  },
  {
    icon: "lock",
    title: "Private by design",
    text: "No accounts and no code uploads. Your history is tied to this browser; results are shared only when you share the link.",
  },
];

const STACK = [
  "Python 3.12",
  "FastAPI",
  "Pydantic v2",
  "SQLAlchemy",
  "PostgreSQL",
  "React 18",
  "TypeScript",
  "Vite",
  "Tailwind CSS",
  "Recharts",
  "pytest",
  "Vitest",
  "GitHub Actions",
  "Vercel",
];

function StatusDot({ ok, loading }: { ok: boolean; loading: boolean }) {
  if (loading) return <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-slate-300" />;
  if (!ok) return <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />;
  return (
    <span className="relative flex h-2.5 w-2.5">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
    </span>
  );
}

function SystemStatus({ health, pricing }: { health: LoadState<HealthResponse>; pricing: LoadState<PricingStatus> }) {
  const rows: { label: string; state: LoadState<unknown>; text: string }[] = [
    {
      label: "API",
      state: health,
      text:
        health.status === "ok"
          ? `v${health.data.version} · ${health.data.storage ?? "database"} ${health.data.database}`
          : health.status === "error"
            ? health.message
            : "checking…",
    },
    {
      label: "Prices",
      state: pricing,
      text:
        pricing.status === "ok"
          ? pricing.data.snapshots
              .map(
                (snapshot) =>
                  `${snapshot.csp.toUpperCase()} ${snapshot.fetched_at ? new Date(snapshot.fetched_at).toLocaleDateString() : "n/a"}`,
              )
              .join(" · ")
          : pricing.status === "error"
            ? pricing.message
            : "checking…",
    },
  ];
  return (
    <div className="card-neon h-full p-6">
      <div className="flex items-center justify-between">
        <p className="eyebrow !text-slate-500">System status</p>
        <span className="font-mono text-[10px] text-slate-400">live</span>
      </div>
      <div className="mt-3 divide-y divide-slate-200/70">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center gap-3 py-2.5">
            <StatusDot ok={row.state.status === "ok"} loading={row.state.status === "loading"} />
            <span className="w-14 font-mono text-xs font-semibold uppercase text-slate-500">{row.label}</span>
            <span className="min-w-0 truncate text-sm text-slate-800">{row.text}</span>
          </div>
        ))}
      </div>
      <a
        href="/api/docs"
        target="_blank"
        rel="noreferrer"
        className="link-underline mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600"
      >
        <Icon name="code" className="h-4 w-4" /> Explore the REST API
      </a>
    </div>
  );
}

function Principles({ health, pricing }: { health: LoadState<HealthResponse>; pricing: LoadState<PricingStatus> }) {
  return (
    <section className="mx-auto grid max-w-7xl gap-10 px-4 py-20 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <Reveal>
          <p className="eyebrow">Built to be trusted</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900">Answers you can defend in a design review</h2>
        </Reveal>
        <div className="mt-8 space-y-3">
          {PRINCIPLES.map((principle, index) => (
            <Reveal key={principle.title} delayMs={index * 100}>
              <div className="group flex gap-4 rounded-2xl border border-transparent p-3 transition hover:border-slate-200 hover:bg-surface/60">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-500/10 text-cyan-600 ring-1 ring-cyan-500/20 transition group-hover:bg-cyan-500 group-hover:text-white">
                  <Icon name={principle.icon} />
                </span>
                <div>
                  <h3 className="font-semibold text-slate-900">{principle.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{principle.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
      <Reveal delayMs={150}>
        <SystemStatus health={health} pricing={pricing} />
      </Reveal>
    </section>
  );
}

function TechStack() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-16">
      <Reveal className="card p-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <p className="eyebrow !text-slate-500">Built with</p>
          {STACK.map((item) => (
            <span key={item} className="font-mono text-xs text-slate-600">
              {item}
            </span>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-8">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl bg-night-900 px-8 py-14 text-center shadow-lift sm:px-16">
          <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 animate-float rounded-full bg-brand-500/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 animate-float rounded-full bg-pink-500/30 blur-3xl [animation-delay:-3s]" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
          <h2 className="relative text-3xl font-bold text-white sm:text-4xl">
            Ready to find <span className="text-gradient">your</span> database?
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-white/70">
            About five minutes. No sign-up. Share the result with your team by link.
          </p>
          <div className="relative mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/assessments/new" className="btn-primary px-5 py-3 text-base">
              Start an assessment
            </Link>
            <Link
              to="/migrations/new"
              className="btn border border-white/20 px-5 py-3 text-base text-white hover:-translate-y-0.5 hover:bg-white/10"
            >
              Plan a migration
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export default function Home() {
  const catalog = useLoad(fetchCatalog);
  const samples = useLoad(fetchSamples);
  const health = useLoad(() => apiGet<HealthResponse>("/health"));
  const pricing = useLoad(() => apiGet<PricingStatus>("/pricing/status"));

  return (
    <div>
      <Hero />
      <StatsStrip stats={catalog} />
      <Samples samples={samples} />
      <Features />
      <Pipeline />
      <Databases />
      <Principles health={health} pricing={pricing} />
      <TechStack />
      <FinalCta />
    </div>
  );
}
