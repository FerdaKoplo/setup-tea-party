import { toAppTitle, toSlug } from '../args.js';

export function renderIvyRoot({ projectName, kettle, orm, hasNest, hasExpress }) {
  const slug = toSlug(projectName, 'ivy-app');
  const appTitle = toAppTitle(projectName);

  return {
    '.gitignore': renderGitignore(orm),
    '.env.example': renderEnvExample({ hasNest, hasExpress }),
    'docker-compose.yml': renderDockerCompose(slug),
    'pnpm-workspace.yaml': renderPnpmWorkspace(),
    'turbo.json': renderTurboJson(),
    'tsconfig.base.json': renderTsconfigBase(),
    'package.json': renderRootPackageJson({ slug, hasNest, hasExpress }),
    'README.md': renderReadme({ appTitle, kettle, orm, hasNest, hasExpress }),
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
coverage/${extra}`;
}

function renderEnvExample({ hasNest, hasExpress }) {
  const kettleLines = [
    ...(hasNest ? ['NEST_PORT=3001'] : []),
    ...(hasExpress ? ['EXPRESS_PORT=3002'] : []),
  ].join('\n');
  const defaultPort = hasNest ? 3001 : 3002;

  return `# Cellar (PostgreSQL)
DATABASE_URL=postgresql://ivy:ivy_password@localhost:5432/ivy_db

# Kettles (Backends)
${kettleLines}
CORS_ORIGIN=http://localhost:5173
NODE_ENV=development

# Parlor (Frontend)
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

function renderRootPackageJson({ slug, hasNest, hasExpress }) {
  const scripts = {
    ivy: 'node steward/index.mjs',
    dev: 'turbo dev',
    ...(hasNest
      ? {
          'dev:nest':
            'turbo dev --filter=@ivy/pocket --filter=@ivy/ledger --filter=@ivy/cellar --filter=@ivy/kettle-nest --filter=@ivy/parlor',
        }
      : {}),
    ...(hasExpress
      ? {
          'dev:express':
            'turbo dev --filter=@ivy/pocket --filter=@ivy/ledger --filter=@ivy/cellar --filter=@ivy/kettle-express --filter=@ivy/parlor',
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

function renderReadme({ appTitle, kettle, orm, hasNest, hasExpress }) {
  const ormLabel =
    orm === 'prisma'
      ? 'Prisma ORM + PostgreSQL 16 (`prisma/schema.prisma`)'
      : 'Drizzle ORM + PostgreSQL 16 with per-module schema files';

  const compartmentRows = [
    '| **`parlor`** | `@ivy/parlor` | `:5173` | React 19, Vite, Tailwind CSS v4, shadcn/ui, Zustand, TanStack Query, Zod |',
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

  const serveBlock =
    kettle === 'both'
      ? `\`\`\`bash
# Parlor + Kettle Nest (:3001)
pnpm ivy serve nest

# Parlor + Kettle Express (:3002)
pnpm ivy serve express

# All compartments together (switch Kettles live in the Parlor header)
pnpm ivy serve
\`\`\``
      : `\`\`\`bash
pnpm ivy serve
\`\`\``;

  const ormTool = orm === 'prisma' ? 'Prisma' : 'Drizzle Kit';

  return `# ◆ ${appTitle}

An **Ivy** modular monolith workspace scaffolded with \`setup-tea-party\`, arranged into **compartments**, **belongings**, and the **steward** CLI.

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

${serveBlock}

---

## The Steward (\`pnpm ivy\`)

| Command | Purpose |
| :------ | :------ |
| \`pnpm ivy about\` | Present compartments and belongings |
| \`pnpm ivy doctor\` | Inspect Node, pnpm, \`.env\`, built belongings, and Cellar connectivity |
| \`pnpm ivy routes\` | Print registered HTTP routes |
| \`pnpm ivy serve\` | Start Parlor with the configured Kettle(s) |
| \`pnpm ivy make:module <name>\` | Scaffold & auto-wire a full-stack domain module across all layers |
| \`pnpm ivy make:ledger <name>\` | Add a Zod contract in \`@ivy/ledger\` |
| \`pnpm ivy make:cellar <name>\` | Add a ${orm === 'prisma' ? 'Prisma model' : 'Drizzle table'} in \`@ivy/cellar\` |
| \`pnpm ivy make:parlor <name>\` | Add TanStack Query hooks in \`@ivy/parlor\` |
| \`pnpm ivy make:store <name>\` | Add a Zustand store in \`@ivy/parlor\` |
| \`pnpm ivy cellar:generate\` | Run ${ormTool} generate |
| \`pnpm ivy cellar:migrate\` | Run ${ormTool} migrate |
| \`pnpm ivy cellar:push\` | Push schemas directly to PostgreSQL |
| \`pnpm ivy cellar:studio\` | Open ${orm === 'prisma' ? 'Prisma' : 'Drizzle'} Studio |

Pass \`--dry-run\` to any \`make:*\` command to preview changes before writing files.
`;
}
