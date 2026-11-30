# Design decisions

Short records of the decisions that shape DBCompass: the context, what was chosen and why.

## D1. A deterministic engine, with the LLM only as a writer

**Context.** Recommendations must be defensible in a design review and reproducible.
**Decision.** Filtering, scoring, sizing and pricing are plain code over a YAML knowledge base. An
optional LLM turns a fact sheet built from the result into prose; every number and service name in
its answer is checked against that sheet (`app/explain/grounding.py`), and the rule-based text is
used when the check fails or no LLM is configured.
**Why.** The same answers always give the same ranking, and the trace explains each step.

## D2. Knowledge base as versioned YAML

**Decision.** Services, rules, sizing constants, pricing specs, licences, migration tools, setup
steps and sample scenarios live in `knowledge_base/` and are validated by Pydantic models plus a
cross-reference checker (`python -m app.knowledge.check`) in CI.
**Why.** Reviewable diffs, a source URL and verified date per service, and no hidden constants in code.

## D3. Prices from snapshots, not live calls

**Decision.** Price lists are fetched by a CLI into JSON snapshots that ship with the app.
**Why.** Fast, deterministic results; no credentials at runtime; the snapshot date is shown with
every price. Azure can be refreshed live behind `ADMIN_API_TOKEN`.

## D4. Anonymous browser workspaces instead of accounts (v2)

**Context.** v1 used Microsoft Entra ID sign-in, which tied it to one organisation.
**Decision.** Each browser creates a random workspace id and sends it as `X-Workspace-Id`. The server
stores only its SHA-256 digest. History is scoped to the workspace; results and plans are readable by
anyone with the (random UUID) link.
**Why.** Zero-friction public use and shareable results, with no passwords to protect and no way to
derive someone's history from a shared result.

## D5. Neutral engine catalog (v2)

**Context.** v1 limited recommendations to one organisation's supported engines.
**Decision.** `engines.yaml` marks engines as mainstream, supported or legacy. Legacy engines
(Sybase ASE, Informix, Vertica) are accepted only as migration sources because they have no current
managed cloud target.
**Why.** A general rule anyone can reason about, still editable for a team's own standards.

## D6. User-set migration deadline (v2)

**Decision.** `target_date` on the plan request replaces v1's fixed 2028 on-prem exit; without it the
deadline is 24 months after the start (`default_runway_months`).

## D7. Removed the request and approval workflow (v2)

**Decision.** The licensed-engine justification and approval workflow was organisation governance,
not database advice, so it was removed. Licence costs are still priced and compared.

## D8. Display currencies from a rates file (v2)

**Decision.** All prices are computed in USD; `currencies.yaml` holds indicative rates for eight
display and budget currencies, with the rate date shown on results.

## D9. One codebase, two deployment shapes

**Decision.** The FastAPI app is stateless apart from its database. Docker Compose runs PostgreSQL,
the API and nginx; Vercel serves the SPA statically and the API as a Python serverless function.
Tables are created on first connection so serverless cold starts need no migration step.

## D10. Theme built on CSS variables

**Decision.** Every colour scale is a CSS variable; dark mode mirrors the tint scales, so a class
like `bg-brand-50 text-brand-700` reads correctly in both themes without `dark:` variants.
**Why.** One set of class names, two themes, and charts read the same tokens through `useChartColors`.
