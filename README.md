<div align="center">

<img src="frontend/public/logo.svg" width="72" alt="DBCompass logo" />

# DBCompass

**Find the right cloud database in five minutes.**

Describe your application; DBCompass filters 40 managed and self-hosted databases on AWS, Google Cloud
and Azure, scores what fits, prices it from the official price lists, explains every decision and
plans the migration.

[![CI](https://github.com/ShashankS-02/DBCompass/actions/workflows/ci.yml/badge.svg)](https://github.com/ShashankS-02/DBCompass/actions/workflows/ci.yml)
[![CodeQL](https://github.com/ShashankS-02/DBCompass/actions/workflows/codeql.yml/badge.svg)](https://github.com/ShashankS-02/DBCompass/actions/workflows/codeql.yml)
![Python](https://img.shields.io/badge/python-3.11%2B-3776AB?logo=python&logoColor=white)
![React](https://img.shields.io/badge/react-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/typescript-5-3178C6?logo=typescript&logoColor=white)
![Coverage](https://img.shields.io/badge/backend%20coverage-91%25-brightgreen)
[![License: MIT](https://img.shields.io/badge/license-MIT-8B6DFF)](LICENSE)

**[Live demo](https://db-compass-two.vercel.app)** · [API docs](https://db-compass-two.vercel.app/api/docs) · [Architecture](docs/11_TECHNICAL_REFERENCE.md) · [How it works](docs/10_HOW_RECOMMENDATIONS_WORK.md)

<img src="docs/screenshots/home.png" alt="DBCompass home page" width="900" />

</div>

## Why

Choosing a database is usually a mix of habit, vendor slides and a spreadsheet nobody trusts. DBCompass
turns it into a repeatable, explainable decision:

- **Deterministic engine, not a guess.** Hard filters remove what cannot work (data shape, SLA,
  residency, compliance, budget); six weighted dimensions score the rest. The same answers always
  produce the same ranking, and every step is in a rule trace.
- **Real prices.** Instances are sized from your load and priced in three tiers (Budget, Balanced,
  Performance) from snapshots of the AWS, Google Cloud and Azure price lists, licences included.
- **The why and the why-not.** Each option explains its score, each excluded service says which
  rule removed it, and an optional LLM writes a plain-English summary that is fact-checked against
  the result before it is shown.
- **From choice to plan.** A migration planner compares rehost, replatform and refactor over three
  years and produces a runbook, tools, risks and rollback.

## Features

| | |
|---|---|
| ⚡ **One-click samples** | E-commerce, RAG assistant, IoT telemetry, global profiles, startup MVP and an Oracle migration, each a real engine run. |
| 🧭 **Guided intake** | One topic per screen, "I don't know" everywhere, defaults from the criticality tier, drafts kept in the browser. |
| 🏆 **Ranked results** | Top-pick spotlight, radar chart per option, polyglot combinations (primary + cache / search / analytics). |
| 📊 **Compare table** | Scores per dimension and cost per tier side by side, best value highlighted. |
| 💸 **Cost tiers** | Budget, Balanced, Performance with every bill component listed; 8 display currencies. |
| 🔍 **Service explorer** | All 40 services with search, filters and limits, SLAs, compliance and official sources. |
| 🚚 **Migration planner** | 7 Rs strategy, method, tool matrix, phased runbook, risks, rollback and a target date. |
| 📄 **Design doc export** | Markdown or PDF with charts, costs, the rule trace and the migration plan. |
| 🔗 **Share by link** | No sign-up: history lives in your browser; send anyone the result link. |
| ⌘ **Command palette** | `⌘K` / `Ctrl+K` to jump anywhere, run a sample or switch theme. |
| 🌗 **Dark and light** | A CSS-variable design system ("Nebula") with both themes. |

<table>
  <tr>
    <td><img src="docs/screenshots/results.png" alt="Results page" /></td>
    <td><img src="docs/screenshots/explore.png" alt="Service explorer" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Results: top pick, cost and the reasons behind it</sub></td>
    <td align="center"><sub>Explore: the full service catalog</sub></td>
  </tr>
</table>

## Architecture

```mermaid
flowchart LR
  user([Browser]) -->|React SPA| fe[Vite + React + TypeScript]
  fe -->|"/api (JSON)"| api[FastAPI]
  subgraph engine [Deterministic engine]
    direction TB
    d[Defaults] --> f[Filters] --> s[Scoring] --> c[Combinations] --> z[Sizing] --> p[Pricing]
  end
  api --> engine
  engine --> kb[(Knowledge base<br/>YAML + price snapshots)]
  api --> db[(PostgreSQL / SQLite)]
  api -.->|optional, fact-checked| llm[LLM]
```

- **Knowledge base as code.** Services, rules, sizing constants, prices, licences, migration tools and
  setup steps live in versioned YAML with a source URL and a verified date per entry; a checker
  validates every cross-reference in CI.
- **Stateless API.** The only state is the app database (assessments, plans, explanations), so the
  backend runs as a container or as a serverless function.
- **Privacy by design.** No accounts and no code uploads. Each browser gets a random workspace id that
  the server stores only as a SHA-256 digest.

Read more in the [technical reference](docs/11_TECHNICAL_REFERENCE.md) and [design decisions](docs/DECISIONS.md).

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS (CSS-variable themes), Recharts, React Router |
| Backend | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2, ReportLab (PDF) |
| Data | PostgreSQL (SQLite locally), YAML knowledge base, JSON price snapshots |
| Quality | pytest + coverage (91%), Vitest + Testing Library, Ruff, ESLint, Prettier, pre-commit |
| Delivery | GitHub Actions (CI, CodeQL), Dependabot, Docker (non-root, health checks), nginx, Vercel |

## Quick start

You need Python 3.11+ and Node.js 20+.

```bash
git clone https://github.com/ShashankS-02/DBCompass.git
cd DBCompass
make install
```

Then run the API and the web app in two terminals:

```bash
make backend
```

```bash
make frontend
```

Open http://localhost:5173. No configuration is needed: without `DATABASE_URL` the API uses a local
SQLite file. `make help` lists every task (`lint`, `format`, `test`, `kb-check`, `docker`...).

Prefer one command? `./setup-mac.sh` (macOS) or `setup-windows.ps1` (Windows) install everything and
start the app.

### Docker (production-like)

```bash
cp .env.example .env
docker compose up --build
```

PostgreSQL, the API and nginx serving the built SPA come up at http://localhost:8080.

### Configuration

All settings are optional environment variables (see [.env.example](.env.example)):

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL URL (`postgres://`, `postgresql://` or `postgresql+psycopg://`); default SQLite |
| `LLM_API_KEY`, `LLM_MODEL`, `LLM_BASE_URL` | Any OpenAI-compatible model for written explanations and Q&A |
| `AZURE_OPENAI_*` | Azure OpenAI instead |
| `ADMIN_API_TOKEN` | Enables the live Azure price refresh endpoint |
| `CORS_ORIGINS` | Allowed origins when the SPA is served from another host |

## Deployment

The repository deploys to **Vercel** as is: `vercel.json` builds the SPA from `frontend/` and serves
the FastAPI app as a Python serverless function from `api/index.py` under `/api`. Every pull request
gets a preview deployment and every push to `main` goes to production.

For persistent history across serverless instances, set `DATABASE_URL` to a hosted PostgreSQL
database (for example a free Neon database from the Vercel Marketplace). Without it the function
falls back to SQLite in `/tmp`, which is fine for a demo but resets when the instance is recycled.

## Testing and quality

```bash
make lint      # ruff, ESLint, Prettier, tsc
make test      # pytest with coverage gate (80%), Vitest
make kb-check  # knowledge base cross-reference checker
```

CI runs all of these on every push and pull request, then builds both Docker images. Golden test
cases in `backend/tests/engine/golden/` pin the expected ranking for representative workloads, and
every sample scenario is run through the engine in the test suite.

## Project layout

```
api/              Vercel serverless entry point
backend/app/      FastAPI app: api/, engine/, pricing/, migration/, explain/, export/, knowledge/
backend/tests/    pytest suite, including golden recommendation cases
frontend/src/     React app: pages/, components/, api/, lib/, hooks/
knowledge_base/   Service catalog, rules, sizing, pricing, licences, migration tools, samples
docs/             How it works, technical reference, knowledge base, scoring, migration planner
```

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, conventions and how to
add a database service or a rule.

## License

[MIT](LICENSE)

<sub>Prices are list prices from the providers' public price lists at the snapshot date and exclude
discounts and taxes. Recommendations are a well-reasoned starting point, not a substitute for testing
with your own workload.</sub>
