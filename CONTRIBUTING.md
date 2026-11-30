# Contributing to DBCompass

Thanks for helping. This guide covers setup, the conventions the codebase follows and how to extend
the knowledge base.

## Setup

```bash
make install     # backend venv + frontend packages
make backend     # API on :8000
make frontend    # web app on :5173
```

Optional: `pip install pre-commit && pre-commit install` runs Ruff, ESLint and Prettier on commit.

## Workflow

1. Branch from `main` (`feat/...`, `fix/...`, `docs/...`).
2. Keep changes focused; write or update tests.
3. Run `make lint test kb-check` before pushing.
4. Open a pull request using the template. CI must be green, and Vercel posts a preview link.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`,
`docs:`, `refactor:`, `test:`, `chore:`).

## Principles

1. **The recommendation engine is deterministic.** The same inputs give the same ranking. An LLM is
   only used to write explanations from the engine's own facts, and its output is fact-checked.
2. **Every number has a source.** Prices, SLAs, limits and service names come from `knowledge_base/`
   and the price snapshots, never from a model. Each service entry has `source_url` and
   `last_verified`.
3. **Every result is explainable.** Recommendations carry a trace: rules fired, filters that removed
   candidates and scores per dimension.
4. **Unknown inputs get defaults** from the application's criticality tier and are marked "assumed".
5. **No application code or customer data**, ever. Discovery queries return metadata only.
6. **Scope:** AWS, Google Cloud and Azure. On-prem appears only as a migration source or "retain".

## Python conventions

- Python 3.11+, type hints everywhere, a docstring on every public function.
- Readable over clever: explicit `for` loops when logic is non-trivial, descriptive names
  (`monthly_compute_cost`, not `mcc`), small single-purpose functions.
- Pydantic models for every request, response and knowledge base file.
- No bare `except`; log with `logging`, never `print`.
- Configuration only through environment variables in `app/config.py`.
- Ruff handles linting and formatting (`make format`).

## TypeScript conventions

- Strict TypeScript; no `any` unless a third-party type forces it.
- Use the theme tokens (`brand`, `cyan`, `pink`, `slate`, `surface`, `canvas`...) rather than raw
  colours so both themes keep working.
- ESLint and Prettier (with Tailwind class sorting) are enforced in CI.
- Tests live next to the code as `*.test.ts(x)` (Vitest + Testing Library).

## Extending the knowledge base

- **Add a service:** `knowledge_base/databases/<csp>_<name>.yaml` with `source_url` and
  `last_verified`, then its pricing in `pricing.yaml`; rebuild the snapshot and run `make kb-check`.
- **Add a rule:** add it to `rules.yaml` and a golden case in `backend/tests/engine/golden/` if it
  changes rankings.
- **Add a sample scenario:** add it to `samples.yaml`; the test suite runs every sample.
- **Change engine statuses:** edit `engines.yaml` (mainstream, supported, legacy).

Rebuild price snapshots from the official price lists:

```bash
cd backend
.venv/bin/python -m app.pricing.snapshot azure   # Retail Prices API
.venv/bin/python -m app.pricing.snapshot aws     # public bulk price files (large)
.venv/bin/python -m app.pricing.snapshot gcp     # Cloud Billing Catalog API, needs GCP_BILLING_API_KEY
```

## Definition of done

- Tests added or updated and passing; coverage gate holds.
- Lint, format and type checks pass.
- Knowledge base entries include `last_verified` and `source_url`.
- API changes are reflected in `docs/11_TECHNICAL_REFERENCE.md`.
- No secrets committed.
