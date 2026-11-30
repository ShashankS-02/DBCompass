# Common tasks. Run `make help` for the list.
.DEFAULT_GOAL := help
PYTHON ?= python3
VENV := backend/.venv
PY := $(VENV)/bin/python

.PHONY: help install dev backend frontend lint format test kb-check build docker clean

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-10s\033[0m %s\n", $$1, $$2}'

install: ## Install backend (venv) and frontend dependencies
	test -d $(VENV) || $(PYTHON) -m venv $(VENV)
	$(PY) -m pip install -r backend/requirements-dev.txt
	cd frontend && npm ci

backend: ## Run the API on :8000 with reload
	cd backend && .venv/bin/uvicorn app.main:app --reload --port 8000

frontend: ## Run the web app on :5173 (proxies /api to :8000)
	cd frontend && npm run dev

lint: ## Lint and format-check everything
	cd backend && .venv/bin/ruff check . && .venv/bin/ruff format --check .
	cd frontend && npm run lint && npm run format:check && npm run typecheck

format: ## Auto-format everything
	cd backend && .venv/bin/ruff check --fix . && .venv/bin/ruff format .
	cd frontend && npm run lint:fix && npm run format

test: ## Run backend and frontend tests
	cd backend && .venv/bin/pytest -q --cov
	cd frontend && npm test

kb-check: ## Validate the knowledge base YAML
	cd backend && .venv/bin/python -m app.knowledge.check

build: ## Production build of the frontend
	cd frontend && npm run build

docker: ## Run the production-like stack on :8080
	docker compose up --build

clean: ## Remove build output and caches
	rm -rf frontend/dist frontend/coverage backend/.pytest_cache backend/.ruff_cache backend/.coverage backend/coverage.xml
