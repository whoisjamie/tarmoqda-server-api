# Tarmoqda API

HTTP API for Tarmoqda candidates and employers. It handles authentication, job listings, resumes, company operations, and uploads. The service uses Bun, TypeScript, Express, and MongoDB.

## Local development

Install Bun, start a development MongoDB instance, and run:

```sh
bun install --frozen-lockfile
bun run dev
```

Development defaults are in `config.ts`. Configure local authentication and cache settings before exercising protected routes. Set `PORT` to select a development port.

Route handlers live in `routes/`, data models in `models/`, and supporting logic in `services/`. Start with the [API route index](docs/complete.route.md) and [authentication guide](docs/auth.md).
