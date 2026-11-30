import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { CSP_LABELS } from "../api/assessments";
import { fetchCatalog, type CatalogResponse, type CatalogService } from "../api/catalog";
import { engineLabel } from "../api/labels";
import Icon from "../components/Icon";
import { PageLoader } from "../components/Loader";

const FAMILY_LABELS: Record<string, string> = {
  relational: "Relational",
  document: "Document",
  key_value: "Key-value",
  wide_column: "Wide-column",
  graph: "Graph",
  time_series: "Time series",
  search: "Search",
  vector: "Vector",
  analytics: "Analytics",
  cache: "Cache",
  in_memory: "In-memory",
  distributed_sql: "Distributed SQL",
};

const DEPLOYMENT_LABELS: Record<string, string> = { managed: "Managed", serverless: "Serverless", iaas: "Self-managed VM" };
const LATENCY_LABELS: Record<string, string> = { sub_ms: "< 1 ms", low_ms: "single-digit ms", tens_ms: "tens of ms", seconds: "seconds" };
const MULTI_REGION_LABELS: Record<string, string> = {
  none: "Single region",
  active_passive: "Active-passive",
  active_active: "Active-active",
};
const CLOUD_STYLES: Record<string, string> = {
  aws: "border-amber-400/40 bg-amber-400/10 text-amber-700",
  gcp: "border-cyan-400/40 bg-cyan-400/10 text-cyan-700",
  azure: "border-brand-400/40 bg-brand-400/10 text-brand-700",
};

const CAPABILITY_LABELS: Record<string, string> = {
  json_documents: "JSON",
  vector: "Vector",
  geospatial: "Geo",
  graph: "Graph",
  cdc: "CDC",
  private_endpoint: "Private link",
  cmk_encryption: "CMK",
  audit: "Audit",
};

type SortKey = "name" | "sla" | "storage" | "replicas";

const ACRONYMS: Record<string, string> = {
  oltp: "OLTP",
  htap: "HTAP",
  bi: "BI",
  rag: "RAG",
  plsql: "PL/SQL",
  sql: "SQL",
  db2: "Db2",
  dba: "DBA",
  rac: "RAC",
  saas: "SaaS",
  dotnet: ".NET",
  mongodb: "MongoDB",
  oracle: "Oracle",
  cassandra: "Cassandra",
  server: "Server",
};

/** "heavy_plsql_without_refactor" → "Heavy PL/SQL without refactor". */
function humanize(tag: string): string {
  const words = tag.split("_").map((word) => ACRONYMS[word] ?? word);
  const sentence = words.join(" ");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

function label(map: Record<string, string>, value: string): string {
  return map[value] ?? value.replace(/_/g, " ");
}

function formatStorage(gb: number | null): string {
  if (gb === null) return "Unlimited";
  if (gb >= 1024) return `${(gb / 1024).toLocaleString(undefined, { maximumFractionDigits: 0 })} TB`;
  return `${gb.toLocaleString()} GB`;
}

function capabilities(service: CatalogService): string[] {
  const list: string[] = [];
  for (const [key, text] of Object.entries(CAPABILITY_LABELS)) {
    if (service.supports[key] === true) list.push(text);
  }
  if (service.supports.full_text && service.supports.full_text !== "none") list.push("Full-text");
  return list;
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
        active
          ? "border-transparent bg-brand-gradient text-white shadow-glow"
          : "border-slate-200 bg-surface/60 text-slate-600 hover:border-brand-400 hover:text-slate-900"
      }`}
    >
      {children}
    </button>
  );
}

function ServiceCard({ service, onOpen }: { service: CatalogService; onOpen: () => void }) {
  const caps = capabilities(service);
  return (
    <button type="button" onClick={onOpen} className="card card-hover group flex h-full flex-col p-5 text-left">
      <div className="flex items-start justify-between gap-3">
        <span
          className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${CLOUD_STYLES[service.csp]}`}
        >
          {CSP_LABELS[service.csp]}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
          {label(DEPLOYMENT_LABELS, service.deployment)}
        </span>
      </div>
      <h3 className="mt-3 font-semibold leading-snug text-slate-900 group-hover:text-brand-600">{service.name}</h3>
      <p className="mt-1 text-xs text-slate-500">
        {label(FAMILY_LABELS, service.family)} · {service.engines.map((engine) => engineLabel(engine)).join(", ")}
      </p>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-slate-100/70 p-2">
          <dt className="font-mono text-[9px] uppercase tracking-wider text-slate-500">SLA</dt>
          <dd className="text-sm font-bold tabular-nums text-slate-900">
            {service.best_sla_percent ? `${service.best_sla_percent}%` : "n/a"}
          </dd>
        </div>
        <div className="rounded-lg bg-slate-100/70 p-2">
          <dt className="font-mono text-[9px] uppercase tracking-wider text-slate-500">Storage</dt>
          <dd className="text-sm font-bold tabular-nums text-slate-900">{formatStorage(service.max_storage_gb)}</dd>
        </div>
        <div className="rounded-lg bg-slate-100/70 p-2">
          <dt className="font-mono text-[9px] uppercase tracking-wider text-slate-500">Regions</dt>
          <dd className="text-sm font-bold tabular-nums text-slate-900">{service.region_count}</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-1 flex-wrap content-end gap-1.5">
        {caps.slice(0, 5).map((cap) => (
          <span key={cap} className="chip !px-2 !text-[10px]">
            {cap}
          </span>
        ))}
        {caps.length > 5 && <span className="chip !px-2 !text-[10px]">+{caps.length - 5}</span>}
      </div>
    </button>
  );
}

function ServiceDetail({ service, onClose }: { service: CatalogService; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const facts: [string, string][] = [
    ["Data model", [service.family, ...service.secondary_families].map((family) => label(FAMILY_LABELS, family)).join(", ")],
    ["Engines", service.engines.map((engine) => engineLabel(engine)).join(", ")],
    ["Deployment", label(DEPLOYMENT_LABELS, service.deployment)],
    ["Best SLA", service.best_sla_percent ? `${service.best_sla_percent}%` : "Not published"],
    ["Max storage", formatStorage(service.max_storage_gb)],
    ["Read replicas", String(service.read_replicas_max)],
    ["Write scaling", service.horizontal_write_scaling ? "Horizontal (sharded)" : "Vertical"],
    ["Multi-AZ", service.multi_az ? "Yes" : "No"],
    ["Multi-region", label(MULTI_REGION_LABELS, service.multi_region)],
    ["Latency class", label(LATENCY_LABELS, service.latency_class)],
    ["Operations effort", service.ops_complexity],
    ["Lock-in", service.proprietary_lock_in],
  ];
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={service.name}>
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 animate-fade-in bg-night-950/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <aside className="relative h-full w-full max-w-lg animate-fade-up overflow-y-auto border-l border-slate-200/70 bg-canvas/95 p-6 shadow-lift backdrop-blur-xl">
        <div className="flex items-start justify-between gap-3">
          <span
            className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${CLOUD_STYLES[service.csp]}`}
          >
            {CSP_LABELS[service.csp]}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close details"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
        <h2 className="mt-3 text-2xl font-bold text-slate-900">{service.name}</h2>
        <p className="mt-1 font-mono text-xs text-slate-500">{service.id}</p>
        <dl className="mt-6 grid grid-cols-2 gap-3">
          {facts.map(([term, value]) => (
            <div key={term} className="rounded-xl border border-slate-200/70 bg-surface/60 p-3">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{term}</dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-900">{value.charAt(0).toUpperCase() + value.slice(1)}</dd>
            </div>
          ))}
        </dl>
        {service.good_for.length > 0 && (
          <div className="mt-6">
            <p className="eyebrow !text-emerald-600">Good for</p>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
              {service.good_for.map((line) => (
                <li key={line} className="flex gap-2">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  {humanize(line)}
                </li>
              ))}
            </ul>
          </div>
        )}
        {service.avoid_when.length > 0 && (
          <div className="mt-6">
            <p className="eyebrow !text-rose-600">Avoid when</p>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
              {service.avoid_when.map((line) => (
                <li key={line} className="flex gap-2">
                  <Icon name="close" className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                  {humanize(line)}
                </li>
              ))}
            </ul>
          </div>
        )}
        {service.compliance.length > 0 && (
          <div className="mt-6">
            <p className="eyebrow !text-slate-500">Compliance</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {service.compliance.map((item) => (
                <span key={item} className="chip uppercase">
                  {item.replace(/_/g, " ")}
                </span>
              ))}
            </div>
          </div>
        )}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-4 text-xs text-slate-500">
          <span>Verified {new Date(service.last_verified).toLocaleDateString()}</span>
          <a
            href={service.source_url}
            target="_blank"
            rel="noreferrer"
            className="link-underline inline-flex items-center gap-1 font-semibold text-brand-600"
          >
            Official documentation <Icon name="external" className="h-3.5 w-3.5" />
          </a>
        </div>
      </aside>
    </div>,
    document.body,
  );
}

export default function Explore() {
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [clouds, setClouds] = useState<Set<string>>(new Set());
  const [family, setFamily] = useState<string | null>(null);
  const [deployment, setDeployment] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("name");
  const [open, setOpen] = useState<CatalogService | null>(null);

  useEffect(() => {
    fetchCatalog()
      .then(setCatalog)
      .catch((loadError: Error) => setError(loadError.message));
  }, []);

  const families = useMemo(() => {
    const seen = new Set<string>();
    catalog?.services.forEach((service) => seen.add(service.family));
    return [...seen].sort();
  }, [catalog]);

  const shown = useMemo(() => {
    if (!catalog) return [];
    const needle = query.trim().toLowerCase();
    const list = catalog.services.filter((service) => {
      if (clouds.size && !clouds.has(service.csp)) return false;
      if (family && service.family !== family && !service.secondary_families.includes(family)) return false;
      if (deployment && service.deployment !== deployment) return false;
      if (!needle) return true;
      const haystack = `${service.name} ${service.engines.join(" ")} ${service.family} ${service.good_for.join(" ")}`.toLowerCase();
      return haystack.includes(needle);
    });
    const sorted = [...list];
    sorted.sort((left, right) => {
      if (sort === "sla") return (right.best_sla_percent ?? 0) - (left.best_sla_percent ?? 0);
      if (sort === "storage") return (right.max_storage_gb ?? Number.MAX_SAFE_INTEGER) - (left.max_storage_gb ?? Number.MAX_SAFE_INTEGER);
      if (sort === "replicas") return right.read_replicas_max - left.read_replicas_max;
      return left.name.localeCompare(right.name);
    });
    return sorted;
  }, [catalog, query, clouds, family, deployment, sort]);

  if (error) return <p className="text-rose-600">The catalog could not be loaded: {error}</p>;
  if (!catalog) return <PageLoader label="Loading the catalog" steps={["Reading 40 service entries"]} />;

  const toggleCloud = (csp: string) => {
    const next = new Set(clouds);
    if (next.has(csp)) next.delete(csp);
    else next.add(csp);
    setClouds(next);
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="eyebrow">Service catalog</p>
          <h1 className="mt-2 text-4xl font-bold">
            Every database DBCompass <span className="text-gradient">knows about</span>
          </h1>
          <p className="mt-3 text-slate-600">
            {catalog.stats.services} services across {catalog.stats.clouds} clouds and {catalog.stats.engines} engines, each with limits,
            SLAs, compliance and an official source. The recommendation engine chooses from exactly this list.
          </p>
        </div>
        <Link to="/assessments/new" className="btn-primary">
          Get a recommendation <Icon name="arrow" className="h-4 w-4" />
        </Link>
      </header>

      <div className="card sticky top-[68px] z-20 space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative min-w-[220px] flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, engine or use case…"
              className="w-full py-2 pl-9 pr-3 text-sm"
              aria-label="Search services"
            />
          </label>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            className="py-2 pl-3 pr-8 text-sm"
            aria-label="Sort by"
          >
            <option value="name">Sort: name</option>
            <option value="sla">Sort: best SLA</option>
            <option value="storage">Sort: max storage</option>
            <option value="replicas">Sort: read replicas</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(["aws", "gcp", "azure"] as const).map((csp) => (
            <FilterChip key={csp} active={clouds.has(csp)} onClick={() => toggleCloud(csp)}>
              {CSP_LABELS[csp]}
            </FilterChip>
          ))}
          <span className="mx-1 h-5 w-px bg-slate-200" />
          {Object.entries(DEPLOYMENT_LABELS).map(([value, text]) => (
            <FilterChip key={value} active={deployment === value} onClick={() => setDeployment(deployment === value ? null : value)}>
              {text}
            </FilterChip>
          ))}
          <span className="mx-1 h-5 w-px bg-slate-200" />
          {families.map((value) => (
            <FilterChip key={value} active={family === value} onClick={() => setFamily(family === value ? null : value)}>
              {label(FAMILY_LABELS, value)}
            </FilterChip>
          ))}
        </div>
      </div>

      <p className="font-mono text-xs text-slate-500">
        {shown.length} of {catalog.services.length} services
      </p>
      {shown.length === 0 ? (
        <div className="card p-10 text-center text-slate-500">No service matches these filters.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((service) => (
            <ServiceCard key={service.id} service={service} onOpen={() => setOpen(service)} />
          ))}
        </div>
      )}
      {open && <ServiceDetail service={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
