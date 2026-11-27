# setup-tea-party

Scaffold a **Tea Party** ecosystem project — choose interactively between:

- **Solaire** ([solaire-core](https://github.com/FerdaKoplo/solaire-core)) — Java + **TeaVM** + **Vite** + **Tailwind CSS v4** web app
- **Ivy** — TypeScript full-stack modular monolith (**Parlor** React / Vue / Svelte + **Kettle** NestJS / Express + **Ledger** Zod + **Cellar** Drizzle / Prisma + **Palette** + **Pocket** + **Steward** CLI)

## Usage

Interactive (prompts to choose **Solaire** or **Ivy** first):

```bash
npx setup-tea-party
```

### Solaire (Java + TeaVM + Vite)

```bash
npx setup-tea-party solaire my-app
```

Or non-interactively with flags:

```bash
npx setup-tea-party solaire my-app --package com.example.myapp --theme tea --yes
```

### Ivy (TypeScript Modular Monolith)

```bash
npx setup-tea-party ivy my-ivy-app
```

Or non-interactively with flags (choose frontend Parlor, backend Kettle, and ORM Cellar):

```bash
# React + NestJS + Drizzle
npx setup-tea-party ivy my-ivy-app --parlor react --kettle nest --orm drizzle --yes

# Vue + Express + Prisma
npx setup-tea-party ivy my-ivy-app --parlor vue --kettle express --orm prisma --yes

# Svelte + NestJS + Drizzle
npx setup-tea-party ivy my-ivy-app --parlor svelte --kettle nest --orm drizzle --yes

# All Parlors (React + Vue + Svelte) + Both Kettles (NestJS + Express)
npx setup-tea-party ivy my-ivy-app --parlor all --kettle both --orm drizzle --yes
```

## Options

### General

- `-s, --starter <solaire|ivy>`: Starter to scaffold (also accepted as leading positional arg or via `--template`)
- `-y, --yes`: Accept defaults without prompting
- `-f, --force`: Scaffold into a non-empty directory
- `-h, --help`: Show usage
- `-v, --version`: Show CLI version

### Solaire options

- `-p, --package <pkg>`: Java base package (default: `com.example.<project>`)
- `-t, --theme <tea|tailwind|css>`: `Classnames` preset (`tea`, `tailwind`, or `css`)
- `--solaire-version <version>`: `solaire-core` Maven version (default: `1.4.1`)

### Ivy options

- `--parlor <react|vue|svelte|all>`: Frontend compartment (`react`, `vue`, `svelte`, or `all`; alias: `--frontend`; default: `react`)
- `-k, --kettle <nest|express|both>`: Backend compartment (`nest`, `express`, or `both`; alias: `--backend`; default: `nest`)
- `-o, --orm <drizzle|prisma>`: Cellar ORM (`drizzle` or `prisma`; alias: `--cellar`; default: `drizzle`)

## What it creates

### Solaire

- Gradle project (`build.gradle`, `settings.gradle`, and bundled `./gradlew` wrapper) configured with `org.teavm` `0.15.0` (`ES2015` output) and `io.github.ferdakoplo:solaire-core`
- Starter `App.java` + `Main.java` using `JReact.mount`, `AppShell`, `Ui`, and `Classnames`
- JVM unit test (`AppTest.java`) using `Renderer.RenderScope` + JUnit 5
- Vite dev/build setup (`package.json`, `vite.config.js`, `index.html`, `src/main/web/main.js`, `src/main/web/style.css`)

### Ivy

- Turborepo + pnpm monorepo (`pnpm-workspace.yaml`, `turbo.json`, `docker-compose.yml`, `.env.example`)
- `compartments/parlor-react` (`:5173`), `compartments/parlor-vue` (`:5174`), and/or `compartments/parlor-svelte` (`:5175`): React 19, Vue 3, or Svelte 5 with Vite + Tailwind v4 + shadcn + TanStack Query
- `compartments/kettle-nest` (`:3001`) and/or `compartments/kettle-express` (`:3002`): NestJS 11 and/or Express 5 modular monolith backend
- `belongings/ledger`: Shared Zod contracts & DTOs
- `belongings/cellar`: PostgreSQL 16 database layer using **Drizzle ORM** or **Prisma ORM**
- `belongings/palette`: Shared Tailwind CSS v4 OKLCH theme tokens (`@ivy/palette/theme.css`)
- `belongings/pocket`: Zod-validated environment configuration
- `steward/`: Artisan-style `pnpm ivy` CLI (`about`, `doctor`, `routes`, `serve`, `select`/`prune`, full-CRUD `make:module` + `*.spec.ts`, `make:ledger`, `make:cellar`, `make:parlor`, `make:store`, `cellar:*`)
