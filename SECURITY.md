# Security policy

## Reporting a vulnerability

Please report security issues privately through
[GitHub security advisories](https://github.com/ShashankS-02/DBCompass/security/advisories/new)
rather than in a public issue. You should get a reply within a few days.

## Design notes

- There are no accounts or passwords. Each browser has a random workspace id; the server stores only
  its SHA-256 digest, so a shared result link never exposes the owner's history.
- Results and migration plans are readable by anyone who has their link (random UUIDs). Do not put
  secrets or customer data in the free-text fields.
- DBCompass never reads application code or customer data.
- Secrets (database URL, LLM keys, `ADMIN_API_TOKEN`) come only from environment variables and are
  never committed. The only privileged endpoint (live price refresh) compares the admin token in
  constant time.
- An optional LLM sees only a fact sheet built from the result; every number and service name it
  writes is checked against that sheet before it is shown.
