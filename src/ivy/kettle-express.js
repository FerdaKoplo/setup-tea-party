export function renderIvyKettleExpress({ orm }) {
  return {
    'compartments/kettle-express/package.json': JSON.stringify(
      {
        name: '@ivy/kettle-express',
        version: '0.1.0',
        private: true,
        type: 'module',
        scripts: {
          build: 'tsc',
          dev: 'tsx watch src/index.ts',
          start: 'node dist/index.js',
          typecheck: 'tsc --noEmit',
          test: 'vitest run',
        },
        dependencies: {
          '@ivy/pocket': 'workspace:*',
          '@ivy/ledger': 'workspace:*',
          '@ivy/cellar': 'workspace:*',
          cors: '^2.8.5',
          express: '^5.0.1',
          zod: '^3.24.2',
        },
        devDependencies: {
          '@types/cors': '^2.8.17',
          '@types/express': '^5.0.0',
          '@types/node': '^22.13.10',
          '@types/supertest': '^6.0.2',
          supertest: '^7.0.0',
          tsx: '^4.19.3',
          typescript: '^5.8.2',
          vitest: '^3.0.9',
        },
      },
      null,
      2,
    ) + '\n',

    'compartments/kettle-express/tsconfig.json': JSON.stringify(
      {
        extends: '../../tsconfig.base.json',
        compilerOptions: {
          module: 'NodeNext',
          moduleResolution: 'NodeNext',
          outDir: './dist',
          rootDir: './src',
        },
        include: ['src'],
      },
      null,
      2,
    ) + '\n',

    'compartments/kettle-express/src/index.ts': `import { parseBackendEnv } from '@ivy/pocket';
import { createDb } from '@ivy/cellar';
import { createApp } from './app.js';
import { UsersService } from './modules/users/users.service.js';
// ivy:express-index-imports

const env = parseBackendEnv();
const connection = createDb(env.DATABASE_URL);
const usersService = new UsersService(connection.db);
// ivy:express-index-services

const app = createApp({
  corsOrigin: env.CORS_ORIGIN,
  usersService,
  // ivy:express-index-deps
});

const server = app.listen(env.EXPRESS_PORT, () => {
  console.log(\`kettle-express listening on http://localhost:\${env.EXPRESS_PORT}\`);
});

async function shutdown(): Promise<void> {
  server.close(async () => {
    await connection.close();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
`,

    'compartments/kettle-express/src/app.ts': `import cors from 'cors';
import express, { type Express } from 'express';
import {
  errorHandler,
  notFoundHandler,
} from './common/middleware/error-handler.js';
import { createHealthRouter } from './modules/health/health.router.js';
import { createUsersRouter } from './modules/users/users.router.js';
import type { UsersServicePort } from './modules/users/users.service.js';
// ivy:express-imports

export interface AppDependencies {
  corsOrigin: string;
  usersService: UsersServicePort;
  // ivy:express-deps
}

export function createApp(deps: AppDependencies): Express {
  const app = express();

  app.use(
    cors({
      origin: deps.corsOrigin.split(',').map((origin) => origin.trim()),
      credentials: true,
    }),
  );
  app.use(express.json());

  app.use('/health', createHealthRouter());
  app.use('/api/users', createUsersRouter(deps.usersService));
  // ivy:express-routes

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
`,

    'compartments/kettle-express/src/app.spec.ts': `import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app.js';
import type { UsersServicePort } from './modules/users/users.service.js';

describe('kettle-express', () => {
  const mockUser = {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Linus Torvalds',
    email: 'linus@example.com',
    role: 'admin' as const,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  function makeTestApp() {
    const usersService: UsersServicePort = {
      list: vi.fn().mockResolvedValue({ data: [mockUser], meta: { total: 1 } }),
      findById: vi.fn().mockResolvedValue(mockUser),
      create: vi.fn().mockResolvedValue(mockUser),
      remove: vi.fn().mockResolvedValue(undefined),
    };
    return createApp({ corsOrigin: '*', usersService });
  }

  it('responds on GET /health', async () => {
    const app = makeTestApp();
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.service).toBe('kettle-express');
  });

  it('lists users on GET /api/users', async () => {
    const app = makeTestApp();
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(1);
  });

  it('returns 400 with issues on invalid POST /api/users', async () => {
    const app = makeTestApp();
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'X', email: 'invalid' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(res.body.issues.length).toBeGreaterThan(0);
  });

  it('creates user on valid POST /api/users', async () => {
    const app = makeTestApp();
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Linus Torvalds', email: 'linus@example.com', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.data.email).toBe('linus@example.com');
  });
});
`,

    'compartments/kettle-express/src/common/errors/http-error.ts': `import type { ApiError } from '@ivy/ledger';

export class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly code?: string,
    public readonly issues?: ApiError['issues'],
  ) {
    super(message);
    this.name = 'HttpError';
  }
}
`,

    'compartments/kettle-express/src/common/middleware/error-handler.ts': `import type { NextFunction, Request, Response } from 'express';
import type { ApiError } from '@ivy/ledger';
import { HttpError } from '../errors/http-error.js';

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(new HttpError(404, 'Route not found', 'NOT_FOUND'));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof HttpError) {
    const body: ApiError = {
      statusCode: err.statusCode,
      message: err.message,
      ...(err.code ? { code: err.code } : {}),
      ...(err.issues ? { issues: err.issues } : {}),
    };
    res.status(err.statusCode).json(body);
    return;
  }

  const body: ApiError = {
    statusCode: 500,
    message: err instanceof Error ? err.message : 'Internal server error',
    code: 'INTERNAL_ERROR',
  };
  res.status(500).json(body);
}
`,

    'compartments/kettle-express/src/common/middleware/validate.ts': `import type { NextFunction, Request, Response } from 'express';
import { z, type ZodSchema } from 'zod';
import { HttpError } from '../errors/http-error.js';

const uuidSchema = z.string().uuid('Invalid UUID parameter');

/**
 * Validates \`req.body\` against a shared @ivy/ledger Zod schema.
 */
export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(
        new HttpError(
          400,
          'Validation failed',
          'VALIDATION_ERROR',
          result.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        ),
      );
      return;
    }
    req.body = result.data;
    next();
  };
}

/**
 * Validates \`req.params[paramName]\` as a UUID.
 */
export function validateUuidParam(paramName = 'id') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = uuidSchema.safeParse(req.params[paramName]);
    if (!result.success) {
      next(
        new HttpError(400, \`Invalid \${paramName} parameter\`, 'INVALID_PARAM'),
      );
      return;
    }
    next();
  };
}
`,

    'compartments/kettle-express/src/modules/health/health.router.ts': `import { Router } from 'express';
import type { HealthResponse } from '@ivy/ledger';

export function createHealthRouter(): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    const payload: HealthResponse = {
      status: 'ok',
      service: 'kettle-express',
      timestamp: new Date().toISOString(),
    };
    res.json(payload);
  });

  return router;
}
`,

    'compartments/kettle-express/src/modules/users/users.router.ts': `import { Router } from 'express';
import {
  createUserSchema,
  type CreateUserInput,
  type UserItemResponse,
  type UserListResponse,
} from '@ivy/ledger';
import {
  validateBody,
  validateUuidParam,
} from '../../common/middleware/validate.js';
import type { UsersServicePort } from './users.service.js';

export function createUsersRouter(usersService: UsersServicePort): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    const payload: UserListResponse = await usersService.list();
    res.json(payload);
  });

  router.get('/:id', validateUuidParam('id'), async (req, res) => {
    const user = await usersService.findById(String(req.params.id));
    const payload: UserItemResponse = { data: user };
    res.json(payload);
  });

  router.post('/', validateBody(createUserSchema), async (req, res) => {
    const user = await usersService.create(req.body as CreateUserInput);
    const payload: UserItemResponse = { data: user };
    res.status(201).json(payload);
  });

  router.delete('/:id', validateUuidParam('id'), async (req, res) => {
    await usersService.remove(String(req.params.id));
    res.status(204).send();
  });

  return router;
}
`,

    'compartments/kettle-express/src/modules/users/users.service.ts':
      orm === 'prisma' ? renderExpressUsersServicePrisma() : renderExpressUsersServiceDrizzle(),
  };
}

function renderExpressUsersServiceDrizzle() {
  return `import type { CreateUserInput, UserDto } from '@ivy/ledger';
import { desc, eq, users, type IvyDatabase, type UserRecord } from '@ivy/cellar';
import { HttpError } from '../../common/errors/http-error.js';

function toUserDto(record: UserRecord): UserDto {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    role: record.role,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export interface UsersServicePort {
  list(): Promise<{ data: UserDto[]; meta: { total: number } }>;
  findById(id: string): Promise<UserDto>;
  create(input: CreateUserInput): Promise<UserDto>;
  remove(id: string): Promise<void>;
}

export class UsersService implements UsersServicePort {
  constructor(private readonly db: IvyDatabase) {}

  async list(): Promise<{ data: UserDto[]; meta: { total: number } }> {
    const rows = await this.db
      .select()
      .from(users)
      .orderBy(desc(users.createdAt));

    return {
      data: rows.map(toUserDto),
      meta: { total: rows.length },
    };
  }

  async findById(id: string): Promise<UserDto> {
    const [row] = await this.db.select().from(users).where(eq(users.id, id));
    if (!row) {
      throw new HttpError(404, \`User \${id} not found\`, 'USER_NOT_FOUND');
    }
    return toUserDto(row);
  }

  async create(input: CreateUserInput): Promise<UserDto> {
    try {
      const [created] = await this.db
        .insert(users)
        .values({
          name: input.name,
          email: input.email.toLowerCase(),
          role: input.role,
        })
        .returning();

      if (!created) {
        throw new Error('Failed to insert user record');
      }

      return toUserDto(created);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code: unknown }).code === '23505'
      ) {
        throw new HttpError(
          409,
          \`User with email \${input.email} already exists\`,
          'EMAIL_CONFLICT',
        );
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const [deleted] = await this.db
      .delete(users)
      .where(eq(users.id, id))
      .returning({ id: users.id });

    if (!deleted) {
      throw new HttpError(404, \`User \${id} not found\`, 'USER_NOT_FOUND');
    }
  }
}
`;
}

function renderExpressUsersServicePrisma() {
  return `import type { CreateUserInput, UserDto } from '@ivy/ledger';
import { Prisma, type IvyDatabase, type UserRecord } from '@ivy/cellar';
import { HttpError } from '../../common/errors/http-error.js';

function toUserDto(record: UserRecord): UserDto {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    role: record.role,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export interface UsersServicePort {
  list(): Promise<{ data: UserDto[]; meta: { total: number } }>;
  findById(id: string): Promise<UserDto>;
  create(input: CreateUserInput): Promise<UserDto>;
  remove(id: string): Promise<void>;
}

export class UsersService implements UsersServicePort {
  constructor(private readonly db: IvyDatabase) {}

  async list(): Promise<{ data: UserDto[]; meta: { total: number } }> {
    const rows = await this.db.user.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return {
      data: rows.map(toUserDto),
      meta: { total: rows.length },
    };
  }

  async findById(id: string): Promise<UserDto> {
    const row = await this.db.user.findUnique({ where: { id } });
    if (!row) {
      throw new HttpError(404, \`User \${id} not found\`, 'USER_NOT_FOUND');
    }
    return toUserDto(row);
  }

  async create(input: CreateUserInput): Promise<UserDto> {
    try {
      const created = await this.db.user.create({
        data: {
          name: input.name,
          email: input.email.toLowerCase(),
          role: input.role,
        },
      });
      return toUserDto(created);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new HttpError(
          409,
          \`User with email \${input.email} already exists\`,
          'EMAIL_CONFLICT',
        );
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    try {
      await this.db.user.delete({ where: { id } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new HttpError(404, \`User \${id} not found\`, 'USER_NOT_FOUND');
      }
      throw error;
    }
  }
}
`;
}
