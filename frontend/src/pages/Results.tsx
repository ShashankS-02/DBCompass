import { useEffect, useMemo, useState } from "react";
import { PageLoader } from "../components/Loader";
import { Link, useParams } from "react-router-dom";
import {
  CSP_LABELS,
  ROLE_LABELS,
  fetchAssessment,
  type AssessmentResult,
  type Baseline,
  type CostLine,
  type Recommendation,
  type ServiceChoice,
} from "../api/assessments";
import { fetchIntake, type IntakeConfig } from "../api/intake";
import { describeValue, fetchQuestions, type PrioritySlider, type Question } from "../api/questions";
import Disclosure from "../components/Disclosure";
import SetupGuide, { SETUP_GUIDE_ID } from "../components/SetupGuide";
import { READINESS_STYLES, type Readiness } from "../api/intake";
import CostTiers from "../components/CostTiers";
import { CURRENCY_LABELS, formatMoney, formatUnitPrice, type Currency, type Rates } from "../lib/money";
import { useMe } from "../auth/useMe";
import Icon from "../components/Icon";
import ScoreRing from "../components/ScoreRing";
import { DIMENSION_LABELS } from "../lib/dimensions";
import ScoreRadar from "../components/ScoreRadar";
import WhyNotPanel from "../components/WhyNotPanel";
import ExplanationPanel from "../components/ExplanationPanel";
import ExportMenu from "../components/ExportMenu";

interface CardProps {
  recommendation: Recommendation;
  currency: Currency;
  rates: Rates;
  planLink?: string; // existing application: plan the migration to this option
  onSetupGuide?: () => void; // new application: open this option's setup guide
}

function optionTitle(recommendation: Recommendation): string {
  return recommendation.components.map((component) => component.service_name).join(" + ");
}

function ReadinessPanel({ readiness }: { readiness: Readiness }) {
  return (
    <section className={`card border p-4 ${READINESS_STYLES[readiness.verdict]}`}>
      <p className="eyebrow">Team readiness</p>
      <h2 className="mt-1 font-display text-lg font-bold">{readiness.label}</h2>
      <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm">
        {readiness.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
      {readiness.actions.length > 0 && (
        <p className="mt-2 text-sm">
          <span className="font-semibold">Next: </span>
          {readiness.actions.join(" ")}
        </p>
      )}
    </section>
  );
}

function lineLabel(line: CostLine): string {
  const parts = line.component.split(" · ");
  const kind = parts[parts.length - 1];
  if (kind === "licence") return "Licence";
  if (kind === "compute") return "Servers (compute)";
  const words = kind.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** One side of the comparison: its compute and licence lines, the environments factor and the total. */
function CoreBreakdown({
  title,
  name,
  lines,
  multiplier,
  total,
  tone,
  currency,
  rates,
}: {
  title: string;
  name: string;
  lines: CostLine[];
  multiplier: number;
  total: number;
  tone: "stay" | "move";
  currency: Currency;
  rates: Rates;
}) {
  const subtotal = lines.reduce((sum, line) => sum + line.monthly_usd, 0);
  return (
    <div className={`rounded-xl border p-3 ${tone === "stay" ? "border-sand-300 bg-sand-50" : "border-coral-200 bg-coral-50/50"}`}>
      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{title}</p>
      <p className="font-semibold text-slate-900">{name}</p>
      <table className="mt-2 w-full text-xs">
        <tbody>
          {lines.map((line) => (
            <tr key={`${line.component}-${line.description}`} className="border-t border-sand-200/70 align-top">
              <td className="py-1 pr-2">
                <span className="font-semibold text-slate-800">{lineLabel(line)}</span>
                <span className="block text-slate-500">{line.description}</span>
                <span className="block text-slate-400">
                  {line.quantity.toLocaleString()} {line.unit} × {formatUnitPrice(line.unit_usd, currency, rates)}
                </span>
              </td>
              <td className="py-1 text-right font-semibold tabular-nums text-slate-800">
                {formatMoney(line.monthly_usd, currency, rates)}
              </td>
            </tr>
          ))}
          {multiplier !== 1 && (
            <tr className="border-t border-sand-200/70">
              <td className="py-1 pr-2 text-slate-600">
                {formatMoney(subtotal, currency, rates)} × {multiplier.toFixed(2)} for your environments
                <span className="block text-slate-400">Production counts once; each other environment adds its share.</span>
              </td>
              <td />
            </tr>
          )}
          <tr className="border-t-2 border-sand-300">
            <td className="py-1.5 font-bold text-slate-900">Per month</td>
            <td className="py-1.5 text-right text-base font-extrabold tabular-nums text-slate-900">
              {formatMoney(total, currency, rates)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** The comparison with staying on the current engine, with the full working (M9, redone in M11). */
function PriceDifferenceBanner({
  recommendations,
  baselines,
  currency,
  rates,
}: {
  recommendations: Recommendation[];
  baselines: Record<string, Baseline>;
  currency: Currency;
  rates: Rates;
}) {
  const compared = recommendations.filter(
    (item) => item.versus_baseline && !item.versus_baseline.same_service && item.versus_baseline.delta_usd !== null,
  );
  const likeForLike = recommendations.filter((item) => item.versus_baseline?.same_service);
  const unpriced = recommendations.filter(
    (item) => item.versus_baseline && !item.versus_baseline.same_service && item.versus_baseline.delta_usd === null,
  );
  const entries = Object.values(baselines);
  if (!entries.length) return null;
  const engine = entries[0].engine_label;
  const bestSaving = compared.reduce((best, item) => Math.min(best, item.versus_baseline?.delta_usd ?? 0), 0);
  return (
    <section className="card overflow-hidden">
      <div className="bg-gradient-to-r from-coral-50 to-surface p-5">
        <p className="eyebrow">Price difference against staying on {engine}</p>
        <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          {bestSaving < -1 ? (
            <>
              Up to <span className="text-emerald-700">{formatMoney(Math.abs(bestSaving), currency, rates)} less a month</span>{" "}
              <span className="text-lg font-semibold text-slate-600">
                ({formatMoney(Math.abs(bestSaving) * 12, currency, rates)} a year)
              </span>
            </>
          ) : compared.length ? (
            <>No recommended option is cheaper than staying on {engine}</>
          ) : (
            <>Staying on {engine} cannot be priced for comparison</>
          )}
        </h2>
        <ol className="mt-3 grid gap-3 text-sm text-slate-700 md:grid-cols-3">
          <li className="rounded-xl bg-surface/80 p-3 ring-1 ring-sand-200">
            <span className="font-bold text-coral-700">1. What "staying" means.</span> Keep {engine} but move it to the same cloud as the
            option, on the cheapest {engine} service there that has a list price. It gets the same size and the same high-availability
            layout as the option.
          </li>
          <li className="rounded-xl bg-surface/80 p-3 ring-1 ring-sand-200">
            <span className="font-bold text-coral-700">2. What is compared.</span> Only the monthly cost of the servers and the database
            licences, at the Balanced tier list price. Storage, backup and network cost about the same either way, so they are left out.
          </li>
          <li className="rounded-xl bg-surface/80 p-3 ring-1 ring-sand-200">
            <span className="font-bold text-coral-700">3. The result.</span> Difference = option per month minus staying per month. A minus
            sign means the option is cheaper. A year is 12 months. List prices only: no enterprise discounts or taxes.
          </li>
        </ol>
      </div>

      {compared.length > 0 && (
        <div className="space-y-4 border-t border-sand-200 p-5">
          {compared.map((item) => {
            const versus = item.versus_baseline!;
            const baseline = baselines[item.csp];
            const delta = versus.delta_usd ?? 0;
            const cheaper = delta < 0;
            const percent = versus.baseline_core_usd ? Math.round((Math.abs(delta) / versus.baseline_core_usd) * 100) : null;
            return (
              <div key={`${item.rank}-${item.components[0].service_id}`} className="rounded-2xl border border-sand-200 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold text-slate-900">
                    <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      #{item.rank} · {CSP_LABELS[item.csp]} ·{" "}
                    </span>
                    {optionTitle(item)}
                  </p>
                  <p className={`text-2xl font-extrabold tabular-nums ${cheaper ? "text-emerald-700" : "text-rose-700"}`}>
                    {cheaper ? "−" : "+"}
                    {formatMoney(Math.abs(delta), currency, rates)}
                    <span className="text-sm font-semibold text-slate-500">
                      {" "}
                      / month{percent !== null ? ` (${cheaper ? "−" : "+"}${percent}%)` : ""} · {cheaper ? "saves" : "costs"}{" "}
                      {formatMoney(Math.abs(delta) * 12, currency, rates)} a year
                    </span>
                  </p>
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
                  <CoreBreakdown
                    title={`Staying on ${engine}`}
                    name={versus.baseline_service_name}
                    tone="stay"
                    lines={baseline?.core_lines ?? []}
                    multiplier={baseline?.environment_multiplier ?? 1}
                    total={versus.baseline_core_usd ?? 0}
                    currency={currency}
                    rates={rates}
                  />
                  <div className="grid place-items-center text-xl font-bold text-slate-400" aria-hidden="true">
                    vs
                  </div>
                  <CoreBreakdown
                    title="Moving to this option"
                    name={optionTitle(item)}
                    tone="move"
                    lines={versus.recommendation_core_lines ?? []}
                    multiplier={versus.recommendation_environment_multiplier ?? 1}
                    total={versus.recommendation_core_usd ?? 0}
                    currency={currency}
                    rates={rates}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  {formatMoney(versus.recommendation_core_usd ?? 0, currency, rates)} −{" "}
                  {formatMoney(versus.baseline_core_usd ?? 0, currency, rates)} ={" "}
                  <span className="font-semibold">
                    {cheaper ? "−" : "+"}
                    {formatMoney(Math.abs(delta), currency, rates)}
                  </span>{" "}
                  a month.
                </p>
              </div>
            );
          })}
        </div>
      )}

      {(likeForLike.length > 0 || unpriced.length > 0) && (
        <ul className="space-y-1 border-t border-sand-200 px-5 py-3 text-xs text-slate-600">
          {likeForLike.map((item) => (
            <li key={`same-${item.rank}`}>
              #{item.rank} {optionTitle(item)} is staying on {engine} itself, so there is no difference to show.
            </li>
          ))}
          {unpriced.map((item) => (
            <li key={`unpriced-${item.rank}`}>
              #{item.rank} {optionTitle(item)}: {item.versus_baseline?.message}
            </li>
          ))}
        </ul>
      )}

      <div className="border-t border-sand-200 bg-surface px-5 py-3 text-xs text-slate-500">
        <p className="font-semibold text-slate-700">How the "staying" price was found</p>
        <ul className="mt-1 space-y-1">
          {entries.map((baseline) => (
            <li key={baseline.csp}>
              <span className="font-semibold text-slate-700">{CSP_LABELS[baseline.csp]}:</span>{" "}
              {baseline.core_monthly_usd !== null
                ? `${formatMoney(baseline.core_monthly_usd, currency, rates)} a month on ${baseline.service_name}. `
                : ""}
              {baseline.note}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function AddOnsPanel({ result, intake }: { result: AssessmentResult; intake: IntakeConfig | null }) {
  if (!intake) return null;
  const keptOut = result.trace.filtered_out.filter((reason) => reason.rule_id === "SPECIAL-CASE");
  const byKind = new Map<string, string[]>();
  keptOut.forEach((reason) => {
    const message = reason.message;
    const kind = Object.entries(intake.engine_catalog.special_cases).find(([, spec]) =>
      message.toLowerCase().includes(spec.label.toLowerCase()),
    )?.[0];
    if (!kind) return;
    const list = byKind.get(kind) ?? [];
    const name = message.split(" is kept for")[0];
    if (!list.includes(name)) list.push(name);
    byKind.set(kind, list);
  });
  if (!byKind.size) return null;
  return (
    <section className="card p-4">
      <p className="eyebrow">If you need more than a database</p>
      <p className="mt-1 text-sm text-slate-600">
        These special-purpose services are kept for one job each. They are never the main database, but the engine adds them to a
        combination when the answers call for caching, search or analytics.
      </p>
      <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
        {[...byKind.entries()].map(([kind, serviceIds]) => (
          <li key={kind} className="rounded-xl border border-sand-200 bg-surface p-3">
            <p className="font-semibold text-slate-900">
              {intake.engine_catalog.special_cases[kind as keyof typeof intake.engine_catalog.special_cases]?.label ?? kind}
            </p>
            <p className="text-xs text-slate-500">
              {intake.engine_catalog.special_cases[kind as keyof typeof intake.engine_catalog.special_cases]?.description}
            </p>
            <p className="mt-1 text-xs text-slate-700">{serviceIds.join(" · ")}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AboutService({ component }: { component: ServiceChoice }) {
  const about = component.about;
  if (!about) return null;
  return (
    <div className="space-y-3">
      <div>
        <p className="font-semibold text-slate-900">{about.title}</p>
        <p className="mt-1 text-slate-700">{about.summary}</p>
      </div>
      <div className="space-y-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">The cloud provider handles</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-700">
            {about.provider_handles.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-coral-700">Your team handles</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-700">
            {about.team_handles.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
      {about.facts.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{component.service_name}</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-700">
            {about.facts.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      )}
      {about.source_url && (
        <a href={about.source_url} target="_blank" rel="noreferrer" className="link-underline text-xs font-semibold text-coral-700">
          Shared responsibility model
        </a>
      )}
    </div>
  );
}

function RecommendationCard({ recommendation, currency, rates, planLink, onSetupGuide }: CardProps) {
  const primary = recommendation.components[0];
  const aboutTitle =
    primary.about?.deployment === "iaas"
      ? "About self-managed"
      : primary.about?.deployment === "serverless"
        ? "About this serverless service"
        : "About this managed service";
  return (
    <article className={`card card-hover flex flex-col p-5 ${recommendation.rank === 1 ? "ring-1 ring-brand-500/40" : ""}`}>
      <header className="flex items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
            #{recommendation.rank} · {CSP_LABELS[recommendation.csp]}
          </p>
          <h2 className="mt-1 font-semibold text-slate-900">
            {recommendation.components.map((component) => component.service_name).join(" + ")}
          </h2>
        </div>
        <span className="rounded-lg bg-brand-gradient px-2 py-0.5 font-mono text-sm font-bold tabular-nums text-white shadow-glow">
          {recommendation.total_score.toFixed(1)}
        </span>
      </header>

      <ScoreRadar scores={recommendation.dimension_scores} />

      <dl className="space-y-2 text-sm">
        {recommendation.components.map((component) => (
          <div key={component.service_id} className="rounded-xl bg-sand-50 p-2.5">
            <dt className="text-xs font-medium text-slate-500">
              {ROLE_LABELS[component.role] ?? component.role} · {component.engine}
              {component.engine_version ? ` ${component.engine_version}` : ""}
            </dt>
            <dd className="text-slate-800">
              {component.instance_class} · {component.storage_tier}
              {component.replicas > 0 ? ` · ${component.replicas} replica${component.replicas > 1 ? "s" : ""}` : ""}
            </dd>
          </div>
        ))}
        <div>
          <dt className="text-xs font-medium text-slate-500">HA layout</dt>
          <dd className="text-slate-800">{recommendation.ha_topology}</dd>
        </div>
        <div>
          <dt className="mb-1 text-xs font-medium text-slate-500">Monthly cost (list price)</dt>
          <dd>
            <CostTiers tiers={recommendation.cost_tiers} currency={currency} rates={rates} />
          </dd>
        </div>
      </dl>

      <div className="mt-4 space-y-2">
        {primary.about && (
          <Disclosure title={aboutTitle} hint={primary.about.title}>
            <AboutService component={primary} />
          </Disclosure>
        )}
        <Disclosure title="Why this" hint={`${recommendation.why.length} reasons`}>
          <ul className="list-disc space-y-1 pl-4 text-slate-700">
            {recommendation.why.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </Disclosure>
        {recommendation.design_guidance.length > 0 && (
          <Disclosure title="Design notes" hint={`${recommendation.design_guidance.length} notes`}>
            <ul className="list-disc space-y-1 pl-4 text-slate-700">
              {recommendation.design_guidance.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </Disclosure>
        )}
      </div>
      {onSetupGuide && (recommendation.setup_guide ?? []).length > 0 && (
        <button type="button" onClick={onSetupGuide} className="btn-ghost mt-4 justify-center px-3 py-1.5 text-sm">
          Setup guide for this option
        </button>
      )}
      {planLink && (
        <Link to={planLink} className="btn-ghost mt-4 justify-center px-3 py-1.5 text-sm hover:border-slate-500">
          Plan migration to this option
        </Link>
      )}
    </article>
  );
}

function engineOf(value: unknown): string | null {
  const engine = (value as { engine?: string } | undefined)?.engine;
  return engine && engine !== "none" ? engine : null;
}

function ShareButton() {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) {
        await navigator.share({ title: "DBCompass recommendation", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  };
  return (
    <button type="button" onClick={() => void share()} className="btn-ghost px-3 py-1.5" aria-live="polite">
      <Icon name={copied ? "check" : "link"} className={`h-4 w-4 ${copied ? "text-emerald-500" : ""}`} />
      {copied ? "Link copied" : "Share"}
    </button>
  );
}

function CurrencyPicker({ currency, rates, onChange }: { currency: Currency; rates: Rates; onChange: (currency: Currency) => void }) {
  const codes = Object.keys(rates);
  if (codes.length < 2) return null;
  return (
    <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
      <span className="sr-only">Currency</span>
      <select
        value={currency}
        onChange={(event) => onChange(event.target.value)}
        className="!rounded-xl !py-1.5 pl-3 pr-8 text-sm font-semibold"
      >
        {codes.map((code) => (
          <option key={code} value={code}>
            {code.toUpperCase()} · {CURRENCY_LABELS[code] ?? code}
          </option>
        ))}
      </select>
    </label>
  );
}

function TopPick({ recommendation, currency, rates }: { recommendation: Recommendation; currency: Currency; rates: Rates }) {
  const balanced = recommendation.cost_tiers.balanced;
  return (
    <section className="card-neon overflow-hidden p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
      <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center">
        <ScoreRing score={recommendation.total_score} label="fit score" />
        <div className="min-w-0 flex-1">
          <p className="eyebrow">Top pick · {CSP_LABELS[recommendation.csp]}</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">{optionTitle(recommendation)}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {recommendation.components.map((component) => (
              <span key={component.service_id} className="chip">
                {ROLE_LABELS[component.role] ?? component.role} · {component.instance_class}
              </span>
            ))}
            <span className="chip">{recommendation.ha_topology}</span>
          </div>
          <ul className="mt-4 space-y-1.5 text-sm text-slate-700">
            {recommendation.why.slice(0, 3).map((line) => (
              <li key={line} className="flex gap-2">
                <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-3 lg:w-64 lg:grid-cols-1">
          <div className="rounded-2xl border border-slate-200/70 bg-surface/60 p-4">
            <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500">Balanced · per month</p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900">
              {balanced ? formatMoney(balanced.monthly_usd, currency, rates) : "n/a"}
            </p>
            {balanced && !balanced.complete && <p className="text-[11px] text-amber-700">Some parts not priced</p>}
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-surface/60 p-4">
            <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500">Strongest dimension</p>
            <p className="mt-1 font-display text-lg font-bold text-slate-900">{strongestDimension(recommendation)}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function strongestDimension(recommendation: Recommendation): string {
  const entries = Object.entries(recommendation.dimension_scores);
  if (!entries.length) return "n/a";
  const [dimension, score] = entries.reduce((best, entry) => (entry[1] > best[1] ? entry : best));
  return `${DIMENSION_LABELS[dimension] ?? dimension} · ${Math.round(score)}`;
}

function CompareTable({ recommendations, currency, rates }: { recommendations: Recommendation[]; currency: Currency; rates: Rates }) {
  const options = recommendations.slice(0, 4);
  if (options.length < 2) return null;
  const dimensions = Object.keys(DIMENSION_LABELS);
  const best = (values: number[]) => Math.max(...values);
  const cheapest = (values: (number | null)[]) => Math.min(...values.filter((value): value is number => value !== null));
  const balancedCosts = options.map((option) => option.cost_tiers.balanced?.monthly_usd ?? null);
  const budgetCosts = options.map((option) => option.cost_tiers.budget?.monthly_usd ?? null);
  return (
    <section id="compare" className="card scroll-mt-24 overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-2 p-5 pb-3">
        <div>
          <p className="eyebrow">Side by side</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">Compare the options</h2>
        </div>
        <p className="text-xs text-slate-500">Best value in each row is highlighted.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-y border-slate-200/70 bg-slate-50/60 text-left">
              <th className="px-5 py-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">Metric</th>
              {options.map((option) => (
                <th key={option.rank} className="px-4 py-3 align-bottom">
                  <span className="font-mono text-[11px] text-brand-600">
                    #{option.rank} · {CSP_LABELS[option.csp]}
                  </span>
                  <span className="block font-semibold text-slate-900">{optionTitle(option)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/60">
            <CompareRow
              label="Fit score"
              values={options.map((option) => option.total_score)}
              highlight={best(options.map((option) => option.total_score))}
              format={(value) => value.toFixed(1)}
              bar
            />
            {dimensions.map((dimension) => {
              const values = options.map((option) => option.dimension_scores[dimension] ?? 0);
              return (
                <CompareRow
                  key={dimension}
                  label={DIMENSION_LABELS[dimension]}
                  values={values}
                  highlight={best(values)}
                  format={(value) => String(Math.round(value))}
                  bar
                />
              );
            })}
            <CompareRow
              label="Budget / month"
              values={budgetCosts}
              highlight={cheapest(budgetCosts)}
              format={(value) => formatMoney(value, currency, rates)}
            />
            <CompareRow
              label="Balanced / month"
              values={balancedCosts}
              highlight={cheapest(balancedCosts)}
              format={(value) => formatMoney(value, currency, rates)}
            />
            <tr>
              <td className="px-5 py-2.5 text-slate-500">HA layout</td>
              {options.map((option) => (
                <td key={option.rank} className="px-4 py-2.5 text-slate-700">
                  {option.ha_topology}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

function CompareRow({
  label,
  values,
  highlight,
  format,
  bar = false,
}: {
  label: string;
  values: (number | null)[];
  highlight: number;
  format: (value: number) => string;
  bar?: boolean;
}) {
  return (
    <tr>
      <td className="px-5 py-2.5 text-slate-500">{label}</td>
      {values.map((value, index) => {
        const isBest = value !== null && Math.abs(value - highlight) < 1e-9;
        return (
          <td key={index} className="px-4 py-2.5">
            {value === null ? (
              <span className="text-slate-400">n/a</span>
            ) : (
              <div className="flex items-center gap-2">
                <span className={`tabular-nums ${isBest ? "font-bold text-brand-600" : "text-slate-800"}`}>{format(value)}</span>
                {bar && (
                  <span className="hidden h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/70 sm:block">
                    <span
                      className={`block h-full rounded-full ${isBest ? "bg-neon-gradient" : "bg-slate-400/60"}`}
                      style={{ width: `${Math.min(100, value)}%` }}
                    />
                  </span>
                )}
              </div>
            )}
          </td>
        );
      })}
    </tr>
  );
}

function NextSteps({ result, isExisting }: { result: AssessmentResult; isExisting: boolean }) {
  return (
    <section className="grid gap-4 md:grid-cols-3">
      {isExisting ? (
        <Link to={`/migrations/new?assessment=${result.id}`} className="card card-hover group p-5">
          <Icon name="migrate" className="h-6 w-6 text-brand-500" />
          <p className="mt-3 font-semibold text-slate-900">Plan the migration</p>
          <p className="mt-1 text-sm text-slate-600">Strategy, runbook, tools, risks and rollback for moving to the top pick.</p>
        </Link>
      ) : (
        <a href={`#${SETUP_GUIDE_ID}`} className="card card-hover group p-5">
          <Icon name="layers" className="h-6 w-6 text-brand-500" />
          <p className="mt-3 font-semibold text-slate-900">Set it up</p>
          <p className="mt-1 text-sm text-slate-600">Phased steps to stand up the chosen option and connect your application.</p>
        </a>
      )}
      <a href="#compare" className="card card-hover group p-5">
        <Icon name="compare" className="h-6 w-6 text-cyan-500" />
        <p className="mt-3 font-semibold text-slate-900">Compare side by side</p>
        <p className="mt-1 text-sm text-slate-600">Scores per dimension and cost per tier for every option in one table.</p>
      </a>
      <Link to="/assessments/new" className="card card-hover group p-5">
        <Icon name="plus" className="h-6 w-6 text-pink-500" />
        <p className="mt-3 font-semibold text-slate-900">Try other answers</p>
        <p className="mt-1 text-sm text-slate-600">Start a new assessment; this one stays in your history.</p>
      </Link>
    </section>
  );
}

function YourAnswers({
  result,
  questions,
  sliders,
}: {
  result: AssessmentResult;
  questions: Map<string, Question>;
  sliders: PrioritySlider[];
}) {
  const answered = Object.entries(result.input.answers).filter(([fieldId]) => questions.has(fieldId));
  const assumed = result.trace.assumed_fields;
  const priorities = sliders;
  return (
    <Disclosure
      title="Review your answers"
      hint={`${answered.length} answered · ${assumed.length} assumed · the inputs these recommendations are based on`}
    >
      <div className="space-y-4">
        <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {answered.map(([fieldId, value]) => (
            <div key={fieldId} className="flex justify-between gap-3 border-b border-sand-100 py-1.5">
              <span className="text-slate-500">{questions.get(fieldId)?.label}</span>
              <span className="text-right font-medium text-slate-800">{describeValue(questions.get(fieldId), value)}</span>
            </div>
          ))}
        </div>
        {priorities.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">What matters most</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {priorities.map((slider) => (
                <span key={slider.id} className="rounded-full border border-sand-200 bg-sand-50 px-2.5 py-0.5 text-xs text-slate-700">
                  {slider.label}{" "}
                  <span className="font-semibold tabular-nums">{result.input.priorities?.[slider.id] ?? slider.default}</span>
                </span>
              ))}
            </div>
          </div>
        )}
        {assumed.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Assumed ({assumed.length}): fields you left empty, filled from defaults
            </p>
            <ul className="mt-1 space-y-1 text-slate-700">
              {assumed.map((field) => (
                <li key={field.field_id}>
                  {questions.get(field.field_id)?.label ?? field.field_id}:{" "}
                  <span className="font-medium">{describeValue(questions.get(field.field_id), field.value)}</span>
                  <span className="text-xs text-slate-500"> ({field.reason})</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Disclosure>
  );
}

export default function Results() {
  const { id = "" } = useParams();
  const me = useMe();
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [questions, setQuestions] = useState<Map<string, Question>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [currency, setCurrency] = useState<Currency>("usd");
  const [sliders, setSliders] = useState<PrioritySlider[]>([]);
  const [intake, setIntake] = useState<IntakeConfig | null>(null);
  const [guideRank, setGuideRank] = useState(1);

  useEffect(() => {
    fetchAssessment(id)
      .then(setResult)
      .catch((loadError: Error) => setError(loadError.message));
    fetchQuestions("expert")
      .then((schema) => {
        const index = new Map<string, Question>();
        schema.sections.forEach((section) => section.questions.forEach((question) => index.set(question.id, question)));
        setQuestions(index);
        setSliders(schema.priority_sliders);
      })
      .catch(() => setQuestions(new Map()));
    fetchIntake()
      .then(setIntake)
      .catch(() => setIntake(null));
  }, [id]);

  const recommendedIds = useMemo(() => {
    const ids = new Set<string>();
    result?.recommendations.forEach((recommendation) => recommendation.components.forEach((component) => ids.add(component.service_id)));
    return ids;
  }, [result]);

  if (error) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <Icon name="info" className="mx-auto h-10 w-10 text-rose-500" />
        <h1 className="mt-4 text-2xl font-bold">This result could not be loaded</h1>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <Link to="/assessments/new" className="btn-primary mt-6">
          Start a new assessment
        </Link>
      </div>
    );
  }
  if (!result) {
    return (
      <PageLoader label="Loading recommendations" steps={["Fetching the assessment", "Laying out cost tiers", "Drawing score charts"]} />
    );
  }

  const isExisting = Boolean(engineOf(result.input.answers["mig.source_engine"]) ?? engineOf(result.input.answers["app.existing_db"]));
  const rates: Rates = result.pricing?.currency_rates ?? { usd: 1 };
  const isShared = me !== null && me.user_id !== result.created_by;
  const appName = result.input.answers["app.name"] as string | undefined;
  const filteredCount = new Set(result.trace.filtered_out.map((reason) => reason.service_id)).size;
  const top = result.recommendations[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-slate-500">
            <Link to="/history" className="hover:text-brand-600">
              Results
            </Link>
            <span>/</span>
            <span className={isShared ? "text-cyan-600" : "text-brand-600"}>{isShared ? "shared with you" : "your workspace"}</span>
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">{appName ? appName : "Your recommendations"}</h1>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="chip">
              <Icon name="history" className="h-3.5 w-3.5" /> {new Date(result.created_at).toLocaleString()}
            </span>
            <span className="chip">
              <Icon name="trace" className="h-3.5 w-3.5" /> {result.trace.rules_fired.length} rules fired
            </span>
            <span className="chip">
              <Icon name="filter" className="h-3.5 w-3.5" /> {filteredCount} services ruled out
            </span>
            <span className="chip">
              <Icon name="info" className="h-3.5 w-3.5" /> {result.trace.assumed_fields.length} assumptions
            </span>
            <span className="chip font-mono">engine {result.engine_version}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CurrencyPicker currency={currency} rates={rates} onChange={setCurrency} />
          <ShareButton />
          <ExportMenu assessmentId={result.id} />
        </div>
      </div>

      {(result.notices ?? []).map((notice) => (
        <div key={notice} role="alert" className="rounded-2xl border border-amber-400/50 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Check your answers</p>
          <p className="mt-1">{notice}</p>
        </div>
      ))}

      {top && <TopPick recommendation={top} currency={currency} rates={rates} />}

      <NextSteps result={result} isExisting={isExisting} />

      <YourAnswers result={result} questions={questions} sliders={sliders} />

      {(result.readiness || typeof result.input.answers["app.notes"] === "string") && (
        <div className="grid gap-4 lg:grid-cols-2">
          {result.readiness && <ReadinessPanel readiness={result.readiness} />}
          {typeof result.input.answers["app.notes"] === "string" && (
            <section className="card p-4">
              <p className="eyebrow">Notes</p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{result.input.answers["app.notes"] as string}</p>
            </section>
          )}
        </div>
      )}

      {Object.keys(result.baselines ?? {}).length > 0 && result.recommendations.length > 0 && (
        <PriceDifferenceBanner recommendations={result.recommendations} baselines={result.baselines} currency={currency} rates={rates} />
      )}

      {result.recommendations.length === 0 ? (
        <div className="rounded-2xl border border-amber-400/50 bg-amber-50 p-4 text-sm text-amber-900">
          {result.trace.combination_notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </div>
      ) : (
        <>
          <div className="flex items-end justify-between gap-3 pt-2">
            <div>
              <p className="eyebrow">All options</p>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">Ranked recommendations</h2>
            </div>
          </div>
          <div className="stagger grid items-start gap-5 lg:grid-cols-3">
            {result.recommendations.map((recommendation) => (
              <RecommendationCard
                key={`${optionTitle(recommendation)}|${recommendation.csp}`}
                recommendation={recommendation}
                currency={currency}
                rates={rates}
                onSetupGuide={() => {
                  setGuideRank(recommendation.rank);
                  document.getElementById(SETUP_GUIDE_ID)?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                planLink={
                  isExisting ? `/migrations/new?assessment=${result.id}&target=${recommendation.components[0].service_id}` : undefined
                }
              />
            ))}
          </div>
          <CompareTable recommendations={result.recommendations} currency={currency} rates={rates} />
        </>
      )}

      {!isExisting && result.recommendations.length > 0 && (
        <SetupGuide recommendations={result.recommendations} selectedRank={guideRank} onSelect={setGuideRank} />
      )}

      <AddOnsPanel result={result} intake={intake} />

      <ExplanationPanel assessmentId={result.id} />

      <WhyNotPanel filteredOut={result.trace.filtered_out} scores={result.trace.scores} recommendedIds={recommendedIds} />

      {result.pricing && (
        <p className="font-mono text-[11px] leading-relaxed text-slate-500">
          Prices as of{" "}
          {Object.entries(result.pricing.prices_as_of)
            .map(([csp, date]) => `${CSP_LABELS[csp]} ${new Date(date).toLocaleDateString()}`)
            .join(" · ") || "n/a"}
          {currency !== "usd"
            ? ` · ${currency.toUpperCase()} at ${rates[currency]} per USD (indicative, ${result.pricing.rates_as_of || "date not set"})`
            : ""}
          {" · "}
          {result.pricing.notes.join(" ")}
        </p>
      )}
    </div>
  );
}
