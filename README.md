# setup-tea-party

Scaffold a **Tea Party** ecosystem project — choose interactively between:

- **Solaire** ([solaire-core](https://github.com/FerdaKoplo/solaire-core)) — Java + **TeaVM** + **Vite** + **Tailwind CSS v4** web app
- **Ivy** — TypeScript full-stack modular monolith (**Parlor** React 19 + **Kettle** NestJS / Express + **Ledger** Zod + **Cellar** Drizzle / Prisma + **Pocket** + **Steward** CLI)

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

Or non-interactively with flags (choose backend Kettle and ORM Cellar):

```bash
# NestJS + Drizzle
npx setup-tea-party ivy my-ivy-app --kettle nest --orm drizzle --yes

# Express + Prisma
npx setup-tea-party ivy my-ivy-app --kettle express --orm prisma --yes

# Both Kettles (NestJS + Express) + Drizzle
npx setup-tea-party ivy my-ivy-app --kettle both --orm drizzle --yes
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

- `-k, --kettle <nest|express|both>`: Backend compartment (`nest`, `express`, or `both`; default: `nest`)
- `-o, --orm <drizzle|prisma>`: Cellar ORM (`drizzle` or `prisma`; default: `drizzle`)

## What it creates

### Solaire

- Gradle project (`build.gradle`, `settings.gradle`, and bundled `./gradlew` wrapper) configured with `org.teavm` `0.15.0` (`ES2015` output) and `io.github.ferdakoplo:solaire-core`
- Starter `App.java` + `Main.java` using `JReact.mount`, `AppShell`, `Ui`, and `Classnames`
- JVM unit test (`AppTest.java`) using `Renderer.RenderScope` + JUnit 5
- Vite dev/build setup (`package.json`, `vite.config.js`, `index.html`, `src/main/web/main.js`, `src/main/web/style.css`)

### Ivy

- Turborepo + pnpm monorepo (`pnpm-workspace.yaml`, `turbo.json`, `docker-compose.yml`, `.env.example`)
- `compartments/parlor`: React 19 + Vite + Tailwind CSS v4 + shadcn/ui + Zustand + TanStack Query
- `compartments/kettle-nest` and/or `compartments/kettle-express`: NestJS 11 and/or Express 5 modular monolith backend
- `belongings/ledger`: Shared Zod contracts & DTOs
- `belongings/cellar`: PostgreSQL 16 database layer using **Drizzle ORM** or **Prisma ORM**
- `belongings/pocket`: Zod-validated environment configuration
- `steward/`: Artisan-style `pnpm ivy` CLI (`about`, `doctor`, `routes`, `serve`, `make:module`, `make:ledger`, `make:cellar`, `make:parlor`, `make:store`, `cellar:*`)
