import { toAppTitle, toSlug } from '../args.js';

export function renderIvyRoot({
  projectName,
  parlor,
  kettle,
  orm,
  hasReact,
  hasVue,
  hasSvelte,
  hasNest,
  hasExpress,
  corsOrigins,
}) {
  const slug = toSlug(projectName, 'ivy-app');
  const appTitle = toAppTitle(projectName);

  return {
    '.gitignore': renderGitignore(orm),
    '.env.example': renderEnvExample({ hasNest, hasExpress, corsOrigins }),
    'docker-compose.yml': renderDockerCompose(slug),
    'pnpm-workspace.yaml': renderPnpmWorkspace(),
    'turbo.json': renderTurboJson(),
    'tsconfig.base.json': renderTsconfigBase(),
    'package.json': renderRootPackageJson({
      slug,
      hasReact,
      hasVue,
      hasSvelte,
      hasNest,
      hasExpress,
    }),
    'README.md': renderReadme({
      appTitle,
      parlor,
      kettle,
      orm,
      hasReact,
      hasVue,
      hasSvelte,
      hasNest,
      hasExpress,
    }),
  };
}

function renderGitignore(orm) {
  const extra = orm === 'prisma' ? '\n# Prisma\nprisma/*.db\n' : '';
  return `node_modules/
dist/
.turbo/
.env
.env.local
*.log
.DS_Store
coverage/
*.tsbuildinfo${extra}`;
}

function renderEnvExample({ hasNest, hasExpress, corsOrigins }) {
  const kettleLines = [
    ...(hasNest ? ['NEST_PORT=3001'] : []),
    ...(hasExpress ? ['EXPRESS_PORT=3002'] : []),
  ].join('\n');
  const defaultPort = hasNest ? 3001 : 3002;

  return `# Cellar (PostgreSQL)
DATABASE_URL=postgresql://ivy:ivy_password@localhost:5432/ivy_db

# Kettles (Backends)
${kettleLines}
CORS_ORIGIN=${corsOrigins}
NODE_ENV=development

# Parlors (Frontends)
VITE_KETTLE_URL=http://localhost:${defaultPort}
`;
}

function renderDockerCompose(slug) {
  const volumeName = `${slug.replace(/-/g, '_')}_pgdata`;
  return `services:
  postgres:
    image: postgres:16-alpine
    container_name: ${slug}-postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: ivy
      POSTGRES_PASSWORD: ivy_password
      POSTGRES_DB: ivy_db
    ports:
      - "5432:5432"
    volumes:
      - ${volumeName}:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ivy -d ivy_db"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  ${volumeName}:
`;
}

function renderPnpmWorkspace() {
  return `packages:
  - "compartments/*"
  - "belongings/*"
`;
}

function renderTurboJson() {
  return JSON.stringify(
    {
      $schema: 'https://turbo.build/schema.json',
      tasks: {
        build: {
          dependsOn: ['^build'],
          outputs: ['dist/**'],
        },
        typecheck: {
          dependsOn: ['^build'],
        },
        test: {
          dependsOn: ['^build'],
        },
        dev: {
          cache: false,
          persistent: true,
        },
      },
    },
    null,
    2,
  ) + '\n';
}

function renderTsconfigBase() {
  return JSON.stringify(
    {
      $schema: 'https://json.schemastore.org/tsconfig',
      compilerOptions: {
        target: 'ES2022',
        lib: ['ES2022'],
        strict: true,
        esModuleInterop: true,
        skipLibCheck: true,
        forceConsistentCasingInFileNames: true,
        resolveJsonModule: true,
        isolatedModules: true,
        noUncheckedIndexedAccess: true,
      },
    },
    null,
    2,
  ) + '\n';
}

function renderRootPackageJson({
  slug,
  hasReact,
  hasVue,
  hasSvelte,
  hasNest,
  hasExpress,
}) {
  const defaultParlorPkg = hasReact
    ? '@ivy/parlor-react'
    : hasVue
      ? '@ivy/parlor-vue'
      : '@ivy/parlor-svelte';
  const defaultKettlePkg = hasNest ? '@ivy/kettle-nest' : '@ivy/kettle-express';
  const baseFilter = '--filter=@ivy/pocket --filter=@ivy/ledger --filter=@ivy/cellar';

  const scripts = {
    ivy: 'node steward/index.mjs',
    dev: 'turbo dev',
    ...(hasNest
      ? {
          'dev:nest': `turbo dev ${baseFilter} --filter=@ivy/kettle-nest --filter=${defaultParlorPkg}`,
        }
      : {}),
    ...(hasExpress
      ? {
          'dev:express': `turbo dev ${baseFilter} --filter=@ivy/kettle-express --filter=${defaultParlorPkg}`,
        }
      : {}),
    ...(hasReact
      ? {
          'dev:react': `turbo dev ${baseFilter} --filter=${defaultKettlePkg} --filter=@ivy/parlor-react`,
        }
      : {}),
    ...(hasVue
      ? {
          'dev:vue': `turbo dev ${baseFilter} --filter=${defaultKettlePkg} --filter=@ivy/parlor-vue`,
        }
      : {}),
    ...(hasSvelte
      ? {
          'dev:svelte': `turbo dev ${baseFilter} --filter=${defaultKettlePkg} --filter=@ivy/parlor-svelte`,
        }
      : {}),
    build: 'turbo build',
    typecheck: 'turbo typecheck',
    test: 'turbo test && pnpm test:steward',
    'test:steward': 'node --test steward/ivy.test.mjs',
    'cellar:generate': 'pnpm --filter @ivy/cellar cellar:generate',
    'cellar:migrate': 'pnpm --filter @ivy/cellar cellar:migrate',
    'cellar:push': 'pnpm --filter @ivy/cellar cellar:push',
    'cellar:studio': 'pnpm --filter @ivy/cellar cellar:studio',
    'db:generate': 'pnpm cellar:generate',
    'db:migrate': 'pnpm cellar:migrate',
    'db:push': 'pnpm cellar:push',
    'db:studio': 'pnpm cellar:studio',
    'make:module': 'node steward/index.mjs make:module',
  };

  return JSON.stringify(
    {
      name: slug,
      private: true,
      packageManager: 'pnpm@10.28.2',
      engines: {
        node: '>=22.0.0',
      },
      bin: {
        ivy: './steward/index.mjs',
      },
      scripts,
      devDependencies: {
        turbo: '^2.5.0',
        typescript: '^5.8.2',
      },
    },
    null,
    2,
  ) + '\n';
}

function renderReadme({
  appTitle,
  parlor,
  kettle,
  orm,
  hasReact,
  hasVue,
  hasSvelte,
  hasNest,
  hasExpress,
}) {
  const ormLabel =
    orm === 'prisma'
      ? 'Prisma ORM + PostgreSQL 16 (`prisma/schema.prisma`)'
      : 'Drizzle ORM + PostgreSQL 16 with per-module schema files';

  const compartmentRows = [
    ...(hasReact
      ? [
          '| **`parlor-react`** | `@ivy/parlor-react` | `:5173` | React 19, Vite, Tailwind CSS v4, shadcn/ui, Zustand, TanStack Query, Zod |',
        ]
      : []),
    ...(hasVue
      ? [
          '| **`parlor-vue`** | `@ivy/parlor-vue` | `:5174` | Vue 3, Vite, Tailwind CSS v4, shadcn-vue (`reka-ui`), Pinia, TanStack Vue Query, Zod |',
        ]
      : []),
    ...(hasSvelte
      ? [
          '| **`parlor-svelte`** | `@ivy/parlor-svelte` | `:5175` | Svelte 5, Vite, Tailwind CSS v4, shadcn-svelte (`bits-ui`), TanStack Svelte Query, Zod |',
        ]
      : []),
    ...(hasNest
      ? [
          '| **`kettle-nest`** | `@ivy/kettle-nest` | `:3001` | NestJS 11 modular monolith — measured, structured, DI-driven |',
        ]
      : []),
    ...(hasExpress
      ? [
          '| **`kettle-express`** | `@ivy/kettle-express` | `:3002` | Express 5 modular monolith — swift, minimal, direct |',
        ]
      : []),
  ].join('\n');

  const serveExamples = [
    ...(hasReact ? ['pnpm ivy serve react     # Parlor React (:5173) + active Kettle'] : []),
    ...(hasVue ? ['pnpm ivy serve vue       # Parlor Vue (:5174) + active Kettle'] : []),
    ...(hasSvelte ? ['pnpm ivy serve svelte    # Parlor Svelte (:5175) + active Kettle'] : []),
    ...(hasNest && hasExpress
      ? ['pnpm ivy serve express   # Active Parlor + Kettle Express (:3002)']
      : []),
    'pnpm ivy serve           # Everything together',
  ].join('\n');

  const ormTool = orm === 'prisma' ? 'Prisma' : 'Drizzle Kit';

  return `# ◆ ${appTitle}

An **Ivy** modular monolith workspace scaffolded with \`setup-tea-party\`, arranged into **compartments**, **belongings**, and the **steward** CLI.

- **Parlor (Frontend)**: \`${parlor}\`
- **Kettle (Backend)**: \`${kettle}\`
- **Cellar (ORM)**: \`${orm}\`

---

## The Arrangement

### Compartments (\`compartments/\`)

| Compartment | Package | Port | Craft |
| :---------- | :------ | :--- | :---- |
${compartmentRows}

### Belongings (\`belongings/\`)

| Belonging | Package | Purpose |
| :-------- | :------ | :------ |
| **\`ledger\`** | \`@ivy/ledger\` | Shared Zod schemas, DTOs, and response envelopes |
| **\`cellar\`** | \`@ivy/cellar\` | ${ormLabel} |
| **\`pocket\`** | \`@ivy/pocket\` | Zod-validated environment configuration |
| **\`palette\`** | \`@ivy/palette\` | Shared Tailwind CSS v4 OKLCH theme tokens for all Parlors |

### Steward (\`steward/\`)

A lightweight artisan-inspired CLI (\`pnpm ivy\`) powered by plain \`.tmpl\` templates in \`steward/templates/\` and modular generators in \`steward/generators/\`.

---

## Setting the Table

\`\`\`bash
cp .env.example .env
pnpm install
docker compose up -d
pnpm build
pnpm cellar:push
pnpm ivy doctor
\`\`\`

Start development servers:

\`\`\`bash
${serveExamples}
\`\`\`

---

## The Steward (\`pnpm ivy\`)

| Command | Purpose |
| :------ | :------ |
| \`pnpm ivy about\` | Present active compartments and belongings |
| \`pnpm ivy doctor\` | Inspect Node, pnpm, \`.env\`, belongings, and Cellar connectivity |
| \`pnpm ivy routes [nest\\|express]\` | Print registered HTTP routes across Kettles |
| \`pnpm ivy serve [target]\` | Start Parlor and Kettle dev servers |
| \`pnpm ivy select <react\\|vue\\|svelte> <nest\\|express>\` | Keep one Parlor + one Kettle and prune unused compartments *(alias: \`prune\`)* |
| \`pnpm ivy make:module <name>\` | Scaffold & auto-wire a full-CRUD domain module + \`*.spec.ts\` tests *(alias: \`make:resource\`)* |
| \`pnpm ivy make:ledger <name>\` | Add a Zod contract in \`@ivy/ledger\` |
| \`pnpm ivy make:cellar <name>\` | Add a ${orm === 'prisma' ? 'Prisma model' : 'Drizzle table'} in \`@ivy/cellar\` |
| \`pnpm ivy make:parlor <name>\` | Add TanStack Query CRUD hooks in active Parlor(s) |
| \`pnpm ivy make:store <name>\` | Add a store (Zustand / Pinia / Svelte) in active Parlor(s) |
| \`pnpm ivy cellar:generate \\| migrate \\| push \\| studio\` | ${ormTool} database workflows *(aliases: \`db:*\`)* |

Options:
- \`--dry-run\` — preview changes before writing or pruning files.
- \`--parlor <react|vue|svelte|all>\` — scope \`make:module\`, \`make:parlor\`, or \`make:store\` to a single Parlor.
`;
}
