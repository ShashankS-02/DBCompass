import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CSP_LABELS, fetchHistory, type AssessmentSummary } from "../api/assessments";
import Icon from "../components/Icon";
import { PageLoader } from "../components/Loader";

const CLOUD_DOT: Record<string, string> = { aws: "bg-amber-400", gcp: "bg-cyan-400", azure: "bg-brand-400" };

function relativeTime(iso: string): string {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) {
      return formatter.format(-Math.round(seconds / size), unit);
    }
  }
  return "just now";
}

export default function History() {
  const [rows, setRows] = useState<AssessmentSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetchHistory()
      .then(setRows)
      .catch((loadError: Error) => setError(loadError.message));
  }, []);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!rows || !needle) return rows ?? [];
    return rows.filter((row) =>
      `${row.app_name ?? ""} ${row.top_recommendation ?? ""} ${row.app_type ?? ""}`.toLowerCase().includes(needle),
    );
  }, [rows, query]);

  if (error) {
    return <p className="text-rose-600">Could not load history: {error}</p>;
  }
  if (!rows) {
    return <PageLoader label="Loading history" steps={["Fetching your assessments", "Sorting by date"]} />;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Your workspace</p>
          <h1 className="mt-2 text-4xl font-bold">History</h1>
          <p className="mt-2 max-w-xl text-sm text-slate-600">
            Assessments made in this browser. There are no accounts: open a result and use <span className="font-semibold">Share</span> to
            send it to someone.
          </p>
        </div>
        <Link to="/assessments/new" className="btn-primary">
          <Icon name="plus" className="h-4 w-4" /> New assessment
        </Link>
      </header>

      {rows.length === 0 ? (
        <div className="card-neon flex flex-col items-center px-6 py-16 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-gradient text-white shadow-glow">
            <Icon name="history" className="h-7 w-7" />
          </span>
          <h2 className="mt-5 text-xl font-bold text-slate-900">Nothing here yet</h2>
          <p className="mt-2 max-w-md text-sm text-slate-600">
            Run an assessment or try one of the sample scenarios; every result you create shows up here.
          </p>
          <div className="mt-6 flex gap-3">
            <Link to="/#samples" className="btn-ghost">
              Try a sample
            </Link>
            <Link to="/assessments/new" className="btn-primary">
              Start an assessment
            </Link>
          </div>
        </div>
      ) : (
        <>
          <label className="relative block max-w-md">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter by name or service…"
              className="w-full py-2 pl-9 pr-3 text-sm"
              aria-label="Filter history"
            />
          </label>
          <ul className="stagger grid gap-3">
            {shown.map((row) => (
              <li key={row.id}>
                <Link to={`/assessments/${row.id}`} className="card card-hover group flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-500/10 text-brand-600 ring-1 ring-brand-500/20 transition group-hover:bg-brand-gradient group-hover:text-white">
                    <Icon name="database" className="h-5 w-5" />
                  </span>
                  <span className="min-w-[12rem] flex-1">
                    <span className="block font-semibold text-slate-900">{row.app_name ?? "Unnamed application"}</span>
                    <span className="block text-xs text-slate-500">{row.app_type ?? "unspecified app type"}</span>
                  </span>
                  <span className="min-w-[14rem] flex-1">
                    <span className="block font-mono text-[10px] uppercase tracking-widest text-slate-400">Top pick</span>
                    <span className="flex items-center gap-2 text-sm text-slate-800">
                      {row.top_csp && <span className={`h-2 w-2 rounded-full ${CLOUD_DOT[row.top_csp]}`} />}
                      {row.top_recommendation ?? "No recommendation"}
                      {row.top_csp && <span className="text-xs text-slate-500">· {CSP_LABELS[row.top_csp]}</span>}
                    </span>
                  </span>
                  <span className="font-mono text-xs text-slate-500" title={new Date(row.created_at).toLocaleString()}>
                    {relativeTime(row.created_at)}
                  </span>
                  <Icon name="arrow" className="h-4 w-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-brand-500" />
                </Link>
              </li>
            ))}
          </ul>
          {shown.length === 0 && <p className="text-sm text-slate-500">No assessment matches “{query}”.</p>}
        </>
      )}
    </div>
  );
}
