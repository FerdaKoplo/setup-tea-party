import { toAppTitle } from '../args.js';

export function renderIvyParlor({ projectName, kettle }) {
  const appTitle = toAppTitle(projectName);

  return {
    'compartments/parlor/package.json': JSON.stringify(
      {
        name: '@ivy/parlor',
        version: '0.1.0',
        private: true,
        type: 'module',
        scripts: {
          build: 'tsc -b && vite build',
          dev: 'vite',
          preview: 'vite preview',
          typecheck: 'tsc -b --noEmit',
        },
        dependencies: {
          '@ivy/ledger': 'workspace:*',
          '@radix-ui/react-slot': '^1.1.2',
          '@tanstack/react-query': '^5.69.0',
          'class-variance-authority': '^0.7.1',
          clsx: '^2.1.1',
          'lucide-react': '^0.483.0',
          react: '^19.0.0',
          'react-dom': '^19.0.0',
          'tailwind-merge': '^3.0.2',
          zod: '^3.24.2',
          zustand: '^5.0.3',
        },
        devDependencies: {
          '@tailwindcss/vite': '^4.0.15',
          '@types/node': '^22.13.10',
          '@types/react': '^19.0.10',
          '@types/react-dom': '^19.0.4',
          '@vitejs/plugin-react': '^4.3.4',
          tailwindcss: '^4.0.15',
          typescript: '^5.8.2',
          vite: '^6.2.2',
        },
      },
      null,
      2,
    ) + '\n',

    'compartments/parlor/components.json': JSON.stringify(
      {
        $schema: 'https://ui.shadcn.com/schema.json',
        style: 'new-york',
        rsc: false,
        tsx: true,
        tailwind: {
          config: '',
          css: 'src/index.css',
          baseColor: 'zinc',
          cssVariables: true,
          prefix: '',
        },
        aliases: {
          components: '@/components',
          utils: '@/lib/utils',
          ui: '@/components/ui',
          lib: '@/lib',
          hooks: '@/hooks',
        },
        iconLibrary: 'lucide',
      },
      null,
      2,
    ) + '\n',

    'compartments/parlor/index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${appTitle} — Ivy</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,

    'compartments/parlor/tsconfig.json': JSON.stringify(
      {
        files: [],
        references: [{ path: './tsconfig.app.json' }],
      },
      null,
      2,
    ) + '\n',

    'compartments/parlor/tsconfig.app.json': JSON.stringify(
      {
        extends: '../../tsconfig.base.json',
        compilerOptions: {
          target: 'ES2022',
          lib: ['ES2022', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          moduleResolution: 'Bundler',
          jsx: 'react-jsx',
          noEmit: true,
          composite: true,
          baseUrl: '.',
          paths: {
            '@/*': ['./src/*'],
          },
        },
        include: ['src'],
      },
      null,
      2,
    ) + '\n',

    'compartments/parlor/vite.config.ts': `import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
  },
});
`,

    'compartments/parlor/src/main.tsx': `import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { queryClient } from './lib/query-client';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
`,

    'compartments/parlor/src/App.tsx': renderAppTsx({ appTitle, kettle }),
    'compartments/parlor/src/stores/app-store.ts': renderAppStore(kettle),

    'compartments/parlor/src/index.css': `@import "tailwindcss";

:root {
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

    'compartments/parlor/src/vite-env.d.ts': `/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_KETTLE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
`,

    'compartments/parlor/src/lib/api-client.ts': `import type { ApiError } from '@ivy/ledger';
import type { ZodSchema } from 'zod';
import { useAppStore } from '@/stores/app-store';

export class ApiClientError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly issues?: ApiError['issues'],
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { schema?: ZodSchema<T> } = {},
): Promise<T> {
  const { schema, headers, ...init } = options;
  const baseUrl = useAppStore.getState().getKettleBaseUrl();

  const response = await fetch(\`\${baseUrl}\${path}\`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const json: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const err = json as Partial<ApiError> | null;
    throw new ApiClientError(
      err?.statusCode ?? response.status,
      err?.message ?? response.statusText,
      err?.issues,
    );
  }

  return schema ? schema.parse(json) : (json as T);
}
`,

    'compartments/parlor/src/lib/query-client.ts': `import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
`,

    'compartments/parlor/src/lib/utils.ts': `import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
`,

    'compartments/parlor/src/features/users/api/use-users.ts': `import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  healthResponseSchema,
  userItemResponseSchema,
  userListResponseSchema,
  type CreateUserInput,
} from '@ivy/ledger';
import { apiFetch } from '@/lib/api-client';
import { useAppStore } from '@/stores/app-store';

export function useHealth() {
  const kettleTarget = useAppStore((state) => state.kettleTarget);

  return useQuery({
    queryKey: ['health', kettleTarget],
    queryFn: () => apiFetch('/health', { schema: healthResponseSchema }),
  });
}

export function useUsers() {
  const kettleTarget = useAppStore((state) => state.kettleTarget);

  return useQuery({
    queryKey: ['users', kettleTarget],
    queryFn: () => apiFetch('/api/users', { schema: userListResponseSchema }),
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  const kettleTarget = useAppStore((state) => state.kettleTarget);

  return useMutation({
    mutationFn: (input: CreateUserInput) =>
      apiFetch('/api/users', {
        method: 'POST',
        body: JSON.stringify(input),
        schema: userItemResponseSchema,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users', kettleTarget] });
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  const kettleTarget = useAppStore((state) => state.kettleTarget);

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<void>(\`/api/users/\${id}\`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users', kettleTarget] });
    },
  });
}
`,

    'compartments/parlor/src/features/users/components/users-panel.tsx': `import { useState, type FormEvent } from 'react';
import { createUserSchema, type UserRole } from '@ivy/ledger';
import { Trash2, UserPlus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ApiClientError } from '@/lib/api-client';
import { useCreateUser, useDeleteUser, useUsers } from '../api/use-users';

export function UsersPanel() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('member');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const usersQuery = useUsers();
  const createUser = useCreateUser();
  const deleteUser = useDeleteUser();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});

    const parsed = createUserSchema.safeParse({ name, email, role });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    createUser.mutate(parsed.data, {
      onSuccess: () => {
        setName('');
        setEmail('');
        setRole('member');
      },
    });
  };

  const serverError =
    createUser.error instanceof ApiClientError
      ? createUser.error.message
      : createUser.error?.message;

  return (
    <div className="grid gap-6 md:grid-cols-5">
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-4 w-4" />
            Create User
          </CardTitle>
          <CardDescription>
            Validated across Parlor & Kettle with shared @ivy/ledger Zod schemas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="name" className="text-sm font-medium">
                Name
              </label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ada Lovelace"
              />
              {fieldErrors.name && (
                <p className="text-xs text-destructive">{fieldErrors.name}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium">
                Email
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ada@example.com"
              />
              {fieldErrors.email && (
                <p className="text-xs text-destructive">{fieldErrors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="role" className="text-sm font-medium">
                Role
              </label>
              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            {serverError && (
              <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
                {serverError}
              </p>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={createUser.isPending}
            >
              {createUser.isPending ? 'Saving...' : 'Create User'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="md:col-span-3">
        <CardHeader>
          <CardTitle>Users ({usersQuery.data?.meta.total ?? 0})</CardTitle>
          <CardDescription>
            Fetched via TanStack Query from the active Kettle compartment.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {usersQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading users...</p>
          ) : usersQuery.isError ? (
            <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Could not reach Kettle or Cellar. Make sure PostgreSQL is running (
              <code>docker compose up -d</code>) and run{' '}
              <code>pnpm cellar:push</code>.
            </div>
          ) : usersQuery.data?.data.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No users yet. Create one on the left.
            </p>
          ) : (
            <ul className="divide-y">
              {usersQuery.data?.data.map((user) => (
                <li
                  key={user.id}
                  className="flex items-center justify-between py-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{user.name}</span>
                      <Badge
                        variant={
                          user.role === 'admin' ? 'default' : 'secondary'
                        }
                      >
                        {user.role}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={\`Delete \${user.name}\`}
                    disabled={deleteUser.isPending}
                    onClick={() => deleteUser.mutate(user.id)}
                  >
                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
`,

    'compartments/parlor/src/components/ui/badge.tsx': `import { cva, type VariantProps } from 'class-variance-authority';
import type * as React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        outline: 'text-foreground',
        success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        destructive: 'border-red-200 bg-red-50 text-red-700',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
`,

    'compartments/parlor/src/components/ui/button.tsx': `import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        destructive:
          'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        outline:
          'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-10 rounded-md px-6',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';
`,

    'compartments/parlor/src/components/ui/card.tsx': `import * as React from 'react';
import { cn } from '@/lib/utils';

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-lg border bg-card text-card-foreground shadow-xs',
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-col space-y-1.5 p-6', className)}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn('text-lg font-semibold leading-none tracking-tight', className)}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-6 pt-0', className)} {...props} />;
}
`,

    'compartments/parlor/src/components/ui/input.tsx': `import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';
`,
  };
}

function renderAppStore(kettle) {
  if (kettle === 'both') {
    return `import { create } from 'zustand';

export type KettleTarget = 'nest' | 'express';

const KETTLE_URLS: Record<KettleTarget, string> = {
  nest: import.meta.env.VITE_KETTLE_URL ?? 'http://localhost:3001',
  express: 'http://localhost:3002',
};

interface AppState {
  kettleTarget: KettleTarget;
  setKettleTarget: (target: KettleTarget) => void;
  getKettleBaseUrl: () => string;
}

export const useAppStore = create<AppState>((set, get) => ({
  kettleTarget: 'nest',
  setKettleTarget: (kettleTarget) => set({ kettleTarget }),
  getKettleBaseUrl: () => KETTLE_URLS[get().kettleTarget],
}));
`;
  }

  const defaultUrl = kettle === 'nest' ? 'http://localhost:3001' : 'http://localhost:3002';
  return `import { create } from 'zustand';

export type KettleTarget = '${kettle}';

const KETTLE_URL = import.meta.env.VITE_KETTLE_URL ?? '${defaultUrl}';

interface AppState {
  kettleTarget: KettleTarget;
  getKettleBaseUrl: () => string;
}

export const useAppStore = create<AppState>(() => ({
  kettleTarget: '${kettle}',
  getKettleBaseUrl: () => KETTLE_URL,
}));
`;
}

function renderAppTsx({ appTitle, kettle }) {
  if (kettle === 'both') {
    return `import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useHealth } from '@/features/users/api/use-users';
import { UsersPanel } from '@/features/users/components/users-panel';
import { useAppStore } from '@/stores/app-store';

export function App() {
  const kettleTarget = useAppStore((state) => state.kettleTarget);
  const setKettleTarget = useAppStore((state) => state.setKettleTarget);
  const healthQuery = useHealth();

  return (
    <div className="min-h-screen bg-zinc-50/60">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-emerald-700" aria-hidden="true">◆</span>
              <h1 className="text-xl font-semibold tracking-tight">${appTitle}</h1>
              <Badge variant="outline">Tea Party · Parlor</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Calm, modular TypeScript starter · Parlor + Kettles + Ledger + Cellar
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-md border bg-muted/40 p-1">
              <Button
                size="sm"
                variant={kettleTarget === 'nest' ? 'default' : 'ghost'}
                onClick={() => setKettleTarget('nest')}
              >
                Kettle Nest (:3001)
              </Button>
              <Button
                size="sm"
                variant={kettleTarget === 'express' ? 'default' : 'ghost'}
                onClick={() => setKettleTarget('express')}
              >
                Kettle Express (:3002)
              </Button>
            </div>

            {healthQuery.isSuccess ? (
              <Badge variant="success">{healthQuery.data.service}: ok</Badge>
            ) : (
              <Badge variant="destructive">
                {kettleTarget === 'nest' ? 'kettle-nest' : 'kettle-express'}: offline
              </Badge>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <UsersPanel />
      </main>
    </div>
  );
}
`;
  }

  const label = kettle === 'nest' ? 'Kettle Nest (:3001)' : 'Kettle Express (:3002)';
  const serviceName = kettle === 'nest' ? 'kettle-nest' : 'kettle-express';

  return `import { Badge } from '@/components/ui/badge';
import { useHealth } from '@/features/users/api/use-users';
import { UsersPanel } from '@/features/users/components/users-panel';

export function App() {
  const healthQuery = useHealth();

  return (
    <div className="min-h-screen bg-zinc-50/60">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-emerald-700" aria-hidden="true">◆</span>
              <h1 className="text-xl font-semibold tracking-tight">${appTitle}</h1>
              <Badge variant="outline">Tea Party · Parlor</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Calm, modular TypeScript starter · Parlor + ${label} + Ledger + Cellar
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="secondary">${label}</Badge>
            {healthQuery.isSuccess ? (
              <Badge variant="success">{healthQuery.data.service}: ok</Badge>
            ) : (
              <Badge variant="destructive">${serviceName}: offline</Badge>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <UsersPanel />
      </main>
    </div>
  );
}
`;
}
