export function renderIvyBelongings({ orm, hasNest, hasExpress, corsOrigins }) {
  return {
    ...renderPocket({ hasNest, hasExpress, corsOrigins }),
    ...renderLedger(),
    ...renderPalette(),
    ...(orm === 'prisma' ? renderCellarPrisma() : renderCellarDrizzle()),
  };
}

function renderPalette() {
  return {
    'belongings/palette/package.json': JSON.stringify(
      {
        name: '@ivy/palette',
        version: '0.1.0',
        private: true,
        exports: {
          './theme.css': './theme.css',
        },
      },
      null,
      2,
    ) + '\n',

    'belongings/palette/theme.css': `:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.141 0.005 285.823);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.141 0.005 285.823);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.141 0.005 285.823);
  --primary: oklch(0.21 0.006 285.885);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.967 0.001 286.375);
  --secondary-foreground: oklch(0.21 0.006 285.885);
  --muted: oklch(0.967 0.001 286.375);
  --muted-foreground: oklch(0.552 0.016 285.938);
  --accent: oklch(0.967 0.001 286.375);
  --accent-foreground: oklch(0.21 0.006 285.885);
  --destructive: oklch(0.577 0.245 27.325);
  --destructive-foreground: oklch(0.985 0 0);
  --border: oklch(0.92 0.004 286.32);
  --input: oklch(0.92 0.004 286.32);
  --ring: oklch(0.705 0.015 286.067);
  --radius: 0.625rem;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground antialiased;
  }
}
`,
  };
}

function renderPocket({ hasNest, hasExpress, corsOrigins }) {
  const portFields = [
    ...(hasNest ? ['  NEST_PORT: z.coerce.number().int().positive().default(3001),'] : []),
    ...(hasExpress ? ['  EXPRESS_PORT: z.coerce.number().int().positive().default(3002),'] : []),
  ].join('\n');

  return {
    'belongings/pocket/package.json': JSON.stringify(
      {
        name: '@ivy/pocket',
        version: '0.1.0',
        private: true,
        type: 'module',
        main: './dist/index.cjs',
        module: './dist/index.js',
        types: './dist/index.d.ts',
        exports: {
          '.': {
            types: './dist/index.d.ts',
            import: './dist/index.js',
            require: './dist/index.cjs',
          },
        },
        scripts: {
          build: 'tsup src/index.ts --format cjs,esm --dts --clean',
          dev: 'tsup src/index.ts --format cjs,esm --dts --watch',
          typecheck: 'tsc --noEmit',
        },
        dependencies: {
          zod: '^3.24.2',
        },
        devDependencies: {
          '@types/node': '^22.13.10',
          tsup: '^8.4.0',
          typescript: '^5.8.2',
        },
      },
      null,
      2,
    ) + '\n',

    'belongings/pocket/tsconfig.json': JSON.stringify(
      {
        extends: '../../tsconfig.base.json',
        compilerOptions: {
          module: 'ESNext',
          moduleResolution: 'Bundler',
          noEmit: true,
        },
        include: ['src'],
      },
      null,
      2,
    ) + '\n',

    'belongings/pocket/src/index.ts': `import { z } from 'zod';

export const backendEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://ivy:ivy_password@localhost:5432/ivy_db'),
${portFields}
  CORS_ORIGIN: z
    .string()
    .default('${corsOrigins}'),
});

export type BackendEnv = z.infer<typeof backendEnvSchema>;

/**
 * Parses and validates backend environment variables using Zod.
 */
export function parseBackendEnv(
  rawEnv: Record<string, string | undefined> = process.env,
): BackendEnv {
  return backendEnvSchema.parse(rawEnv);
}
`,
  };
}

function renderLedger() {
  return {
    'belongings/ledger/package.json': JSON.stringify(
      {
        name: '@ivy/ledger',
        version: '0.1.0',
        private: true,
        type: 'module',
        main: './dist/index.cjs',
        module: './dist/index.js',
        types: './dist/index.d.ts',
        exports: {
          '.': {
            types: './dist/index.d.ts',
            import: './dist/index.js',
            require: './dist/index.cjs',
          },
        },
        scripts: {
          build: 'tsup src/index.ts --format cjs,esm --dts --clean',
          dev: 'tsup src/index.ts --format cjs,esm --dts --watch',
          typecheck: 'tsc --noEmit',
          test: 'vitest run',
        },
        dependencies: {
          zod: '^3.24.2',
        },
        devDependencies: {
          tsup: '^8.4.0',
          typescript: '^5.8.2',
          vitest: '^3.0.9',
        },
      },
      null,
      2,
    ) + '\n',

    'belongings/ledger/tsconfig.json': JSON.stringify(
      {
        extends: '../../tsconfig.base.json',
        compilerOptions: {
          module: 'ESNext',
          moduleResolution: 'Bundler',
          noEmit: true,
        },
        include: ['src'],
      },
      null,
      2,
    ) + '\n',

    'belongings/ledger/src/index.ts': `export * from './common.js';
export * from './modules/users.js';
`,

    'belongings/ledger/src/common.ts': `import { z } from 'zod';

export const apiErrorSchema = z.object({
  statusCode: z.number().int(),
  message: z.string(),
  code: z.string().optional(),
  issues: z
    .array(
      z.object({
        path: z.string(),
        message: z.string(),
      }),
    )
    .optional(),
});

export type ApiError = z.infer<typeof apiErrorSchema>;

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.string(),
  timestamp: z.string(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export function createListResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.object({
    data: z.array(itemSchema),
    meta: z.object({
      total: z.number().int().nonnegative(),
    }),
  });
}

export function createItemResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.object({
    data: itemSchema,
  });
}
`,

    'belongings/ledger/src/modules/users.ts': `import { z } from 'zod';
import {
  createItemResponseSchema,
  createListResponseSchema,
} from '../common.js';

export const userRoleSchema = z.enum(['admin', 'member']);
export type UserRole = z.infer<typeof userRoleSchema>;

export const userSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(2).max(100),
  email: z.string().email(),
  role: userRoleSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type UserDto = z.infer<typeof userSchema>;

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  email: z.string().trim().email('Please provide a valid email address'),
  role: userRoleSchema.default('member'),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = createUserSchema.partial();
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export const userListResponseSchema = createListResponseSchema(userSchema);
export type UserListResponse = z.infer<typeof userListResponseSchema>;

export const userItemResponseSchema = createItemResponseSchema(userSchema);
export type UserItemResponse = z.infer<typeof userItemResponseSchema>;
`,

    'belongings/ledger/src/contracts.test.ts': `import { describe, expect, it } from 'vitest';
import { createUserSchema, paginationQuerySchema } from './index.js';

describe('@ivy/ledger', () => {
  it('validates createUserSchema and applies default role', () => {
    const parsed = createUserSchema.parse({
      name: '  Ada Lovelace ',
      email: 'ada@example.com',
    });

    expect(parsed).toEqual({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'member',
    });
  });

  it('rejects invalid email in createUserSchema', () => {
    const result = createUserSchema.safeParse({
      name: 'Ada',
      email: 'not-an-email',
    });

    expect(result.success).toBe(false);
  });

  it('coerces pagination defaults', () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
  });
});
`,
  };
}

function renderCellarDrizzle() {
  return {
    'belongings/cellar/package.json': JSON.stringify(
      {
        name: '@ivy/cellar',
        version: '0.1.0',
        private: true,
        type: 'module',
        main: './dist/index.cjs',
        module: './dist/index.js',
        types: './dist/index.d.ts',
        exports: {
          '.': {
            types: './dist/index.d.ts',
            import: './dist/index.js',
            require: './dist/index.cjs',
          },
        },
        scripts: {
          build: 'tsup src/index.ts --format cjs,esm --dts --clean',
          dev: 'tsup src/index.ts --format cjs,esm --dts --watch',
          typecheck: 'tsc --noEmit',
          'cellar:generate': 'drizzle-kit generate',
          'cellar:migrate': 'drizzle-kit migrate',
          'cellar:push': 'drizzle-kit push',
          'cellar:studio': 'drizzle-kit studio',
        },
        dependencies: {
          'drizzle-orm': '^0.41.0',
          postgres: '^3.4.5',
        },
        devDependencies: {
          '@types/node': '^22.13.10',
          'drizzle-kit': '^0.30.6',
          tsup: '^8.4.0',
          typescript: '^5.8.2',
        },
      },
      null,
      2,
    ) + '\n',

    'belongings/cellar/tsconfig.json': JSON.stringify(
      {
        extends: '../../tsconfig.base.json',
        compilerOptions: {
          module: 'ESNext',
          moduleResolution: 'Bundler',
          noEmit: true,
        },
        include: ['src', 'drizzle.config.ts'],
      },
      null,
      2,
    ) + '\n',

    'belongings/cellar/drizzle.config.ts': `import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'drizzle-kit';

function readRootDatabaseUrl(): string | undefined {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const rootEnv = path.resolve(process.cwd(), '../../.env');
  if (!fs.existsSync(rootEnv)) return undefined;
  for (const line of fs.readFileSync(rootEnv, 'utf8').split('\\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('DATABASE_URL=')) {
      return trimmed.slice('DATABASE_URL='.length).trim();
    }
  }
  return undefined;
}

export default defineConfig({
  schema: './src/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url:
      readRootDatabaseUrl() ??
      'postgresql://ivy:ivy_password@localhost:5432/ivy_db',
  },
});
`,

    'belongings/cellar/src/index.ts': `import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema/index';

export * from './schema/index';
export { schema };
export { count, desc, eq, sql } from 'drizzle-orm';

export type IvyDatabase = PostgresJsDatabase<typeof schema>;

export interface DbConnection {
  db: IvyDatabase;
  close: () => Promise<void>;
}

/**
 * Creates a Drizzle ORM PostgreSQL connection bound to the modular schema.
 */
export function createDb(databaseUrl: string): DbConnection {
  const client = postgres(databaseUrl, {
    max: 10,
    idle_timeout: 20,
  });

  const db = drizzle(client, { schema });

  return {
    db,
    close: async () => {
      await client.end();
    },
  };
}
`,

    'belongings/cellar/src/schema/index.ts': `export * from './users';
`,

    'belongings/cellar/src/schema/users.ts': `import { pgEnum, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['admin', 'member']);

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  role: userRoleEnum('role').notNull().default('member'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export type UserRecord = typeof users.$inferSelect;
export type NewUserRecord = typeof users.$inferInsert;
`,
  };
}

function renderCellarPrisma() {
  return {
    'belongings/cellar/package.json': JSON.stringify(
      {
        name: '@ivy/cellar',
        version: '0.1.0',
        private: true,
        type: 'module',
        main: './dist/index.cjs',
        module: './dist/index.js',
        types: './dist/index.d.ts',
        exports: {
          '.': {
            types: './dist/index.d.ts',
            import: './dist/index.js',
            require: './dist/index.cjs',
          },
        },
        scripts: {
          build:
            'node scripts/prisma-cli.mjs generate && tsup src/index.ts --format cjs,esm --dts --clean',
          dev: 'tsup src/index.ts --format cjs,esm --dts --watch',
          typecheck: 'tsc --noEmit',
          'cellar:generate': 'node scripts/prisma-cli.mjs generate',
          'cellar:migrate': 'node scripts/prisma-cli.mjs migrate dev',
          'cellar:push': 'node scripts/prisma-cli.mjs db push',
          'cellar:studio': 'node scripts/prisma-cli.mjs studio',
        },
        dependencies: {
          '@prisma/client': '^6.5.0',
        },
        devDependencies: {
          '@types/node': '^22.13.10',
          prisma: '^6.5.0',
          tsup: '^8.4.0',
          typescript: '^5.8.2',
        },
      },
      null,
      2,
    ) + '\n',

    'belongings/cellar/tsconfig.json': JSON.stringify(
      {
        extends: '../../tsconfig.base.json',
        compilerOptions: {
          module: 'ESNext',
          moduleResolution: 'Bundler',
          noEmit: true,
        },
        include: ['src'],
      },
      null,
      2,
    ) + '\n',

    'belongings/cellar/scripts/prisma-cli.mjs': `import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const pkgDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rootEnv = path.resolve(pkgDir, '../../.env');

const env = { ...process.env };
if (fs.existsSync(rootEnv)) {
  for (const line of fs.readFileSync(rootEnv, 'utf8').split('\\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!(key in env)) env[key] = val;
  }
}

if (!env.DATABASE_URL) {
  env.DATABASE_URL = 'postgresql://ivy:ivy_password@localhost:5432/ivy_db';
}

const result = spawnSync('pnpm', ['exec', 'prisma', ...process.argv.slice(2)], {
  cwd: pkgDir,
  env,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

process.exit(result.status ?? 0);
`,

    'belongings/cellar/prisma/schema.prisma': `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  admin
  member
}

model User {
  id        String   @id @default(uuid()) @db.Uuid
  name      String   @db.VarChar(100)
  email     String   @unique @db.VarChar(255)
  role      UserRole @default(member)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  @@map("users")
}

// ivy:prisma-models
`,

    'belongings/cellar/src/index.ts': `import { Prisma, PrismaClient, type User } from '@prisma/client';

export { Prisma, PrismaClient };
export type UserRecord = User;
export type IvyDatabase = PrismaClient;

export interface DbConnection {
  db: IvyDatabase;
  close: () => Promise<void>;
}

/**
 * Creates a Prisma ORM PostgreSQL connection.
 */
export function createDb(databaseUrl: string): DbConnection {
  const db = new PrismaClient({
    datasources: {
      db: { url: databaseUrl },
    },
  });

  return {
    db,
    close: async () => {
      await db.$disconnect();
    },
  };
}
`,
  };
}
