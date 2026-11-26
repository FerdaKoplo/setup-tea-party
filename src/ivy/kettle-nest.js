export function renderIvyKettleNest({ orm }) {
  return {
    'compartments/kettle-nest/package.json': JSON.stringify(
      {
        name: '@ivy/kettle-nest',
        version: '0.1.0',
        private: true,
        scripts: {
          build: 'nest build',
          dev: 'nest start --watch',
          start: 'node dist/main.js',
          typecheck: 'tsc --noEmit',
          test: 'vitest run',
        },
        dependencies: {
          '@ivy/pocket': 'workspace:*',
          '@ivy/ledger': 'workspace:*',
          '@ivy/cellar': 'workspace:*',
          '@nestjs/common': '^11.0.0',
          '@nestjs/core': '^11.0.0',
          '@nestjs/platform-express': '^11.0.0',
          'reflect-metadata': '^0.2.2',
          rxjs: '^7.8.1',
          zod: '^3.24.2',
        },
        devDependencies: {
          '@nestjs/cli': '^11.0.0',
          '@types/node': '^22.13.10',
          typescript: '^5.8.2',
          vitest: '^3.0.9',
        },
      },
      null,
      2,
    ) + '\n',

    'compartments/kettle-nest/tsconfig.json': JSON.stringify(
      {
        extends: '../../tsconfig.base.json',
        compilerOptions: {
          module: 'CommonJS',
          moduleResolution: 'node',
          declaration: true,
          removeComments: true,
          emitDecoratorMetadata: true,
          experimentalDecorators: true,
          allowSyntheticDefaultImports: true,
          sourceMap: true,
          outDir: './dist',
          baseUrl: './',
          incremental: true,
          strictPropertyInitialization: false,
        },
        include: ['src'],
      },
      null,
      2,
    ) + '\n',

    'compartments/kettle-nest/nest-cli.json': JSON.stringify(
      {
        $schema: 'https://json.schemastore.org/nest-cli',
        collection: '@nestjs/schematics',
        sourceRoot: 'src',
        compilerOptions: {
          deleteOutDir: true,
        },
      },
      null,
      2,
    ) + '\n',

    'compartments/kettle-nest/src/main.ts': `import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { parseBackendEnv } from '@ivy/pocket';
import { AppModule } from './app.module';
import { ApiExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap(): Promise<void> {
  const env = parseBackendEnv();
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    credentials: true,
  });

  app.useGlobalFilters(new ApiExceptionFilter());

  await app.listen(env.NEST_PORT);
  console.log(\`kettle-nest listening on http://localhost:\${env.NEST_PORT}\`);
}

void bootstrap();
`,

    'compartments/kettle-nest/src/app.module.ts': `import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './modules/health/health.module';
import { UsersModule } from './modules/users/users.module';
// ivy:nest-imports

@Module({
  imports: [
    DatabaseModule,
    HealthModule,
    UsersModule,
    // ivy:nest-modules
  ],
})
export class AppModule {}
`,

    'compartments/kettle-nest/src/app.spec.ts': `import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { createUserSchema } from '@ivy/ledger';
import { ZodValidationPipe } from './common/pipes/zod-validation.pipe';
import { UsersController } from './modules/users/users.controller';
import type { UsersService } from './modules/users/users.service';

describe('kettle-nest', () => {
  it('validates body via ZodValidationPipe', () => {
    const pipe = new ZodValidationPipe(createUserSchema);
    expect(
      pipe.transform(
        { name: 'Grace Hopper', email: 'grace@example.com' },
        { type: 'body' },
      ),
    ).toEqual({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      role: 'member',
    });

    expect(() =>
      pipe.transform({ name: 'A', email: 'bad' }, { type: 'body' }),
    ).toThrow(BadRequestException);
  });

  it('delegates list and create in UsersController', async () => {
    const mockUser = {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Grace Hopper',
      email: 'grace@example.com',
      role: 'admin' as const,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };

    const mockService = {
      list: vi.fn().mockResolvedValue({ data: [mockUser], meta: { total: 1 } }),
      create: vi.fn().mockResolvedValue(mockUser),
    } as unknown as UsersService;

    const controller = new UsersController(mockService);
    const listResult = await controller.list();
    expect(listResult.meta.total).toBe(1);

    const createResult = await controller.create({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      role: 'admin',
    });
    expect(createResult.data.email).toBe('grace@example.com');
  });
});
`,

    'compartments/kettle-nest/src/database/database.module.ts': renderNestDatabaseModule(orm),

    'compartments/kettle-nest/src/common/filters/http-exception.filter.ts': `import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { ApiError } from '@ivy/ledger';

interface HttpJsonResponse {
  status(code: number): {
    json(body: unknown): void;
  };
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<HttpJsonResponse>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();

      if (typeof raw === 'object' && raw !== null && 'issues' in raw) {
        response.status(status).json(raw);
        return;
      }

      const message =
        typeof raw === 'string'
          ? raw
          : typeof raw === 'object' && raw !== null && 'message' in raw
            ? String((raw as { message: unknown }).message)
            : exception.message;

      const body: ApiError = {
        statusCode: status,
        message,
      };
      response.status(status).json(body);
      return;
    }

    const body: ApiError = {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message:
        exception instanceof Error ? exception.message : 'Internal server error',
      code: 'INTERNAL_ERROR',
    };
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(body);
  }
}
`,

    'compartments/kettle-nest/src/common/pipes/zod-validation.pipe.ts': `import {
  BadRequestException,
  type ArgumentMetadata,
  type PipeTransform,
} from '@nestjs/common';
import type { ZodSchema } from 'zod';

/**
 * Validates incoming payloads against a shared @ivy/ledger Zod schema.
 */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodSchema<T>) {}

  transform(value: unknown, _metadata: ArgumentMetadata): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        issues: result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }
    return result.data;
  }
}
`,

    'compartments/kettle-nest/src/modules/health/health.controller.ts': `import { Controller, Get } from '@nestjs/common';
import type { HealthResponse } from '@ivy/ledger';

@Controller('health')
export class HealthController {
  @Get()
  check(): HealthResponse {
    return {
      status: 'ok',
      service: 'kettle-nest',
      timestamp: new Date().toISOString(),
    };
  }
}
`,

    'compartments/kettle-nest/src/modules/health/health.module.ts': `import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';

@Module({
  controllers: [HealthController],
})
export class HealthModule {}
`,

    'compartments/kettle-nest/src/modules/users/users.controller.ts': `import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  createUserSchema,
  type CreateUserInput,
  type UserItemResponse,
  type UserListResponse,
} from '@ivy/ledger';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { UsersService } from './users.service';

@Controller('api/users')
export class UsersController {
  constructor(
    @Inject(UsersService) private readonly usersService: UsersService,
  ) {}

  @Get()
  async list(): Promise<UserListResponse> {
    return this.usersService.list();
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UserItemResponse> {
    const user = await this.usersService.findById(id);
    return { data: user };
  }

  @Post()
  async create(
    @Body(new ZodValidationPipe(createUserSchema)) input: CreateUserInput,
  ): Promise<UserItemResponse> {
    const user = await this.usersService.create(input);
    return { data: user };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.usersService.remove(id);
  }
}
`,

    'compartments/kettle-nest/src/modules/users/users.module.ts': `import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
`,

    'compartments/kettle-nest/src/modules/users/users.service.ts':
      orm === 'prisma' ? renderNestUsersServicePrisma() : renderNestUsersServiceDrizzle(),
  };
}

function renderNestDatabaseModule(orm) {
  const token = orm === 'prisma' ? 'PRISMA_DB' : 'DRIZZLE_DB';
  return `import { Global, Inject, Module, type OnModuleDestroy } from '@nestjs/common';
import { parseBackendEnv } from '@ivy/pocket';
import { createDb, type DbConnection, type IvyDatabase } from '@ivy/cellar';

export const DB_CONNECTION = Symbol('DB_CONNECTION');
export const ${token} = Symbol('${token}');

@Global()
@Module({
  providers: [
    {
      provide: DB_CONNECTION,
      useFactory: (): DbConnection => {
        const env = parseBackendEnv();
        return createDb(env.DATABASE_URL);
      },
    },
    {
      provide: ${token},
      inject: [DB_CONNECTION],
      useFactory: (connection: DbConnection): IvyDatabase => connection.db,
    },
  ],
  exports: [${token}],
})
export class DatabaseModule implements OnModuleDestroy {
  constructor(
    @Inject(DB_CONNECTION) private readonly connection: DbConnection,
  ) {}

  async onModuleDestroy(): Promise<void> {
    await this.connection.close();
  }
}
`;
}

function renderNestUsersServiceDrizzle() {
  return `import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreateUserInput, UserDto } from '@ivy/ledger';
import { desc, eq, users, type IvyDatabase, type UserRecord } from '@ivy/cellar';
import { DRIZZLE_DB } from '../../database/database.module';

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

@Injectable()
export class UsersService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: IvyDatabase) {}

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
      throw new NotFoundException(\`User \${id} not found\`);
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
        throw new ConflictException(
          \`User with email \${input.email} already exists\`,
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
      throw new NotFoundException(\`User \${id} not found\`);
    }
  }
}
`;
}

function renderNestUsersServicePrisma() {
  return `import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreateUserInput, UserDto } from '@ivy/ledger';
import { Prisma, type IvyDatabase, type UserRecord } from '@ivy/cellar';
import { PRISMA_DB } from '../../database/database.module';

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

@Injectable()
export class UsersService {
  constructor(@Inject(PRISMA_DB) private readonly db: IvyDatabase) {}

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
      throw new NotFoundException(\`User \${id} not found\`);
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
        throw new ConflictException(
          \`User with email \${input.email} already exists\`,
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
        throw new NotFoundException(\`User \${id} not found\`);
      }
      throw error;
    }
  }
}
`;
}
