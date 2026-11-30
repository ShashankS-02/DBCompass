# Changelog

All notable changes are listed here. The project follows [Semantic Versioning](https://semver.org/).

## [2.0.0] - 2026-11-30

A redesign from an internal portal into a public, open-source tool.

### Added
- One-click sample scenarios (e-commerce, RAG assistant, IoT, global profiles, startup MVP, Oracle migration).
- Explore page: the full service catalog with search, filters, sorting and a detail drawer (`GET /api/catalog`).
- Results: top-pick spotlight with a score gauge, side-by-side compare table, share-by-link button.
- Command palette (⌘K / Ctrl+K) for navigation, samples and theme.
- Dark and light themes ("Nebula" design system built on CSS variables).
- Eight display and budget currencies (USD, EUR, GBP, INR, JPY, AUD, CAD, SGD).
- Migration plans take a target completion date (default: 24 months after the start).
- Any OpenAI-compatible LLM can write explanations (OpenAI, OpenRouter, Groq, Ollama...), alongside Azure OpenAI.
- Engineering: Ruff, ESLint, Prettier, Vitest, coverage gates, GitHub Actions CI, CodeQL, Dependabot,
  pre-commit hooks, Makefile, production Dockerfiles (non-root, health checks, nginx) and Vercel deployment.

### Changed
- Sign-in replaced by anonymous browser workspaces (no accounts); results are shareable by link.
- The organisation's supported-engine list became a neutral engine catalog (mainstream, supported, legacy).
- OpenAPI docs moved to `/api/docs`.

### Removed
- Microsoft Entra ID sign-in and roles.
- The organisation-specific database request and approval workflow.
- The fixed 2028 on-prem exit deadline.

## [1.0.0] - 2026-11-14

Internal release: guided intake, deterministic recommendation engine, pricing from official price
lists, licence costs, migration planner, explanations and design-document export.
