import { toAppTitle } from '../args.js';

export function renderIvyParlorSvelte({ projectName, kettle }) {
  const appTitle = toAppTitle(projectName);

  return {
    'compartments/parlor-svelte/package.json': JSON.stringify(
      {
        name: '@ivy/parlor-svelte',
        version: '0.1.0',
        private: true,
        type: 'module',
        scripts: {
          build: 'svelte-check --tsconfig ./tsconfig.json && vite build',
          dev: 'vite',
          preview: 'vite preview',
          typecheck: 'svelte-check --tsconfig ./tsconfig.json',
        },
        dependencies: {
          '@ivy/ledger': 'workspace:*',
          '@ivy/palette': 'workspace:*',
          '@lucide/svelte': '^0.483.0',
          '@tanstack/svelte-query': '^5.69.0',
          'bits-ui': '^1.3.4',
          'class-variance-authority': '^0.7.1',
          clsx: '^2.1.1',
          svelte: '^5.25.0',
          'tailwind-merge': '^3.0.2',
          zod: '^3.24.2',
        },
        devDependencies: {
          '@sveltejs/vite-plugin-svelte': '^5.0.3',
          '@tailwindcss/vite': '^4.0.15',
          '@types/node': '^22.13.10',
          'svelte-check': '^4.1.4',
          tailwindcss: '^4.0.15',
          typescript: '^5.8.2',
          vite: '^6.2.2',
        },
      },
      null,
      2,
    ) + '\n',

    'compartments/parlor-svelte/components.json': JSON.stringify(
      {
        $schema: 'https://shadcn-svelte.com/schema.json',
        style: 'new-york',
        tailwind: {
          css: 'src/index.css',
          baseColor: 'zinc',
        },
        aliases: {
          components: '@/components',
          utils: '@/lib/utils',
          ui: '@/components/ui',
          hooks: '@/hooks',
          lib: '@/lib',
        },
        typescript: true,
        registry: 'https://shadcn-svelte.com/registry',
      },
      null,
      2,
    ) + '\n',

    'compartments/parlor-svelte/index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${appTitle} — Parlor Svelte</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`,

    'compartments/parlor-svelte/svelte.config.js': `import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

export default {
  preprocess: vitePreprocess(),
};
`,

    'compartments/parlor-svelte/tsconfig.json': JSON.stringify(
      {
        extends: '../../tsconfig.base.json',
        compilerOptions: {
          target: 'ES2022',
          lib: ['ES2022', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          moduleResolution: 'Bundler',
          noEmit: true,
          allowJs: true,
          checkJs: false,
          verbatimModuleSyntax: true,
          baseUrl: '.',
          paths: {
            $lib: ['./src/lib'],
            '$lib/*': ['./src/lib/*'],
            '@/*': ['./src/*'],
          },
        },
        include: ['src/**/*.ts', 'src/**/*.d.ts', 'src/**/*.svelte'],
      },
      null,
      2,
    ) + '\n',

    'compartments/parlor-svelte/vite.config.ts': `import path from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [svelte(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      $lib: path.resolve(__dirname, './src/lib'),
    },
  },
  server: {
    port: 5175,
  },
});
`,

    'compartments/parlor-svelte/src/index.css': `@import "tailwindcss";
@import "@ivy/palette/theme.css";
`,

    'compartments/parlor-svelte/src/main.ts': `import { mount } from 'svelte';
import App from './App.svelte';
import './index.css';

mount(App, {
  target: document.getElementById('app')!,
});
`,

    'compartments/parlor-svelte/src/App.svelte': `<script lang="ts">
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import ParlorShell from './ParlorShell.svelte';

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
</script>

<QueryClientProvider client={queryClient}>
  <ParlorShell />
</QueryClientProvider>
`,

    'compartments/parlor-svelte/src/ParlorShell.svelte': renderSvelteShell({ appTitle, kettle }),
    'compartments/parlor-svelte/src/stores/app-store.ts': renderSvelteAppStore(kettle),

    'compartments/parlor-svelte/src/vite-env.d.ts': `/// <reference types="svelte" />
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_KETTLE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
`,

    'compartments/parlor-svelte/src/lib/api-client.ts': `import type { ApiError } from '@ivy/ledger';
import type { ZodSchema } from 'zod';
import { getKettleBaseUrl } from '@/stores/app-store';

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
  const baseUrl = getKettleBaseUrl();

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

    'compartments/parlor-svelte/src/lib/utils.ts': `import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
`,

    'compartments/parlor-svelte/src/features/users/api/use-users.ts': `import {
  createMutation,
  createQuery,
  useQueryClient,
} from '@tanstack/svelte-query';
import {
  healthResponseSchema,
  userItemResponseSchema,
  userListResponseSchema,
  type CreateUserInput,
} from '@ivy/ledger';
import { derived, get } from 'svelte/store';
import { apiFetch } from '@/lib/api-client';
import { kettleTarget } from '@/stores/app-store';

export function createHealthQuery() {
  return createQuery(
    derived(kettleTarget, ($target) => ({
      queryKey: ['health', $target],
      queryFn: () => apiFetch('/health', { schema: healthResponseSchema }),
    })),
  );
}

export function createUsersQuery() {
  return createQuery(
    derived(kettleTarget, ($target) => ({
      queryKey: ['users', $target],
      queryFn: () => apiFetch('/api/users', { schema: userListResponseSchema }),
    })),
  );
}

export function createCreateUserMutation() {
  const queryClient = useQueryClient();

  return createMutation({
    mutationFn: (input: CreateUserInput) =>
      apiFetch('/api/users', {
        method: 'POST',
        body: JSON.stringify(input),
        schema: userItemResponseSchema,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['users', get(kettleTarget)],
      });
    },
  });
}

export function createDeleteUserMutation() {
  const queryClient = useQueryClient();

  return createMutation({
    mutationFn: (id: string) =>
      apiFetch<void>(\`/api/users/\${id}\`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['users', get(kettleTarget)],
      });
    },
  });
}
`,

    'compartments/parlor-svelte/src/features/users/components/UsersPanel.svelte': `<script lang="ts">
  import { createUserSchema, type UserRole } from '@ivy/ledger';
  import { Trash2, UserPlus } from '@lucide/svelte';
  import Badge from '@/components/ui/Badge.svelte';
  import Button from '@/components/ui/Button.svelte';
  import Card from '@/components/ui/Card.svelte';
  import Input from '@/components/ui/Input.svelte';
  import { ApiClientError } from '@/lib/api-client';
  import {
    createCreateUserMutation,
    createDeleteUserMutation,
    createUsersQuery,
  } from '../api/use-users';

  let name = $state('');
  let email = $state('');
  let role = $state<UserRole>('member');
  let fieldErrors = $state<Record<string, string>>({});

  const usersQuery = createUsersQuery();
  const createUser = createCreateUserMutation();
  const deleteUser = createDeleteUserMutation();

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    fieldErrors = {};

    const parsed = createUserSchema.safeParse({ name, email, role });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0] ?? 'form')] = issue.message;
      }
      fieldErrors = next;
      return;
    }

    $createUser.mutate(parsed.data, {
      onSuccess: () => {
        name = '';
        email = '';
        role = 'member';
      },
    });
  }

  let serverError = $derived(
    $createUser.error instanceof ApiClientError
      ? $createUser.error.message
      : $createUser.error?.message,
  );
</script>

<div class="grid gap-6 md:grid-cols-5">
  <Card class="md:col-span-2">
    <div class="flex flex-col space-y-1.5 p-6">
      <h3 class="flex items-center gap-2 text-lg font-semibold leading-none tracking-tight">
        <UserPlus class="h-4 w-4" />
        Create User
      </h3>
      <p class="text-sm text-muted-foreground">
        Validated across Parlor Svelte & Kettle with shared @ivy/ledger Zod schemas.
      </p>
    </div>
    <div class="p-6 pt-0">
      <form onsubmit={handleSubmit} class="space-y-4">
        <div class="space-y-1.5">
          <label for="svelte-name" class="text-sm font-medium">Name</label>
          <Input id="svelte-name" bind:value={name} placeholder="Ada Lovelace" />
          {#if fieldErrors.name}
            <p class="text-xs text-destructive">{fieldErrors.name}</p>
          {/if}
        </div>

        <div class="space-y-1.5">
          <label for="svelte-email" class="text-sm font-medium">Email</label>
          <Input
            id="svelte-email"
            type="email"
            bind:value={email}
            placeholder="ada@example.com"
          />
          {#if fieldErrors.email}
            <p class="text-xs text-destructive">{fieldErrors.email}</p>
          {/if}
        </div>

        <div class="space-y-1.5">
          <label for="svelte-role" class="text-sm font-medium">Role</label>
          <select
            id="svelte-role"
            bind:value={role}
            class="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        {#if serverError}
          <p class="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
            {serverError}
          </p>
        {/if}

        <Button type="submit" class="w-full" disabled={$createUser.isPending}>
          {$createUser.isPending ? 'Saving...' : 'Create User'}
        </Button>
      </form>
    </div>
  </Card>

  <Card class="md:col-span-3">
    <div class="flex flex-col space-y-1.5 p-6">
      <h3 class="text-lg font-semibold leading-none tracking-tight">
        Users ({$usersQuery.data?.meta.total ?? 0})
      </h3>
      <p class="text-sm text-muted-foreground">
        Fetched via TanStack Svelte Query from the active Kettle compartment.
      </p>
    </div>
    <div class="p-6 pt-0">
      {#if $usersQuery.isLoading}
        <p class="text-sm text-muted-foreground">Loading users...</p>
      {:else if $usersQuery.isError}
        <div class="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Could not reach Kettle or Cellar. Make sure PostgreSQL is running (
          <code>docker compose up -d</code>) and run
          <code>pnpm cellar:push</code>.
        </div>
      {:else if $usersQuery.data?.data.length === 0}
        <p class="text-sm text-muted-foreground">
          No users yet. Create one on the left.
        </p>
      {:else}
        <ul class="divide-y">
          {#each $usersQuery.data?.data ?? [] as user (user.id)}
            <li class="flex items-center justify-between py-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-medium">{user.name}</span>
                  <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                    {user.role}
                  </Badge>
                </div>
                <p class="text-xs text-muted-foreground">{user.email}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={\`Delete \${user.name}\`}
                disabled={$deleteUser.isPending}
                onclick={() => $deleteUser.mutate(user.id)}
              >
                <Trash2 class="h-4 w-4 text-muted-foreground" />
              </Button>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </Card>
</div>
`,

    'compartments/parlor-svelte/src/components/ui/Badge.svelte': `<script lang="ts">
  import { cva, type VariantProps } from 'class-variance-authority';
  import type { Snippet } from 'svelte';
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

  type Props = VariantProps<typeof badgeVariants> & {
    class?: string;
    children?: Snippet;
  };

  let {
    variant = 'default',
    class: className = '',
    children,
  }: Props = $props();
</script>

<span class={cn(badgeVariants({ variant }), className)}>
  {@render children?.()}
</span>
`,

    'compartments/parlor-svelte/src/components/ui/Button.svelte': `<script lang="ts">
  import { cva, type VariantProps } from 'class-variance-authority';
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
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

  type Props = HTMLButtonAttributes &
    VariantProps<typeof buttonVariants> & {
      children?: Snippet;
    };

  let {
    variant = 'default',
    size = 'default',
    type = 'button',
    class: className = '',
    children,
    ...rest
  }: Props = $props();
</script>

<button
  {type}
  class={cn(buttonVariants({ variant, size }), className)}
  {...rest}
>
  {@render children?.()}
</button>
`,

    'compartments/parlor-svelte/src/components/ui/Card.svelte': `<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '@/lib/utils';

  let {
    class: className = '',
    children,
  }: { class?: string; children?: Snippet } = $props();
</script>

<div class={cn('rounded-lg border bg-card text-card-foreground shadow-xs', className)}>
  {@render children?.()}
</div>
`,

    'compartments/parlor-svelte/src/components/ui/Input.svelte': `<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import { cn } from '@/lib/utils';

  type Props = Omit<HTMLInputAttributes, 'value'> & {
    value?: string;
  };

  let {
    value = $bindable(''),
    type = 'text',
    class: className = '',
    ...rest
  }: Props = $props();
</script>

<input
  {type}
  bind:value
  class={cn(
    'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
    className,
  )}
  {...rest}
/>
`,
  };
}

function renderSvelteAppStore(kettle) {
  if (kettle === 'both') {
    return `import { derived, get, writable } from 'svelte/store';

export type KettleTarget = 'nest' | 'express';

const KETTLE_URLS: Record<KettleTarget, string> = {
  nest: import.meta.env.VITE_KETTLE_URL ?? 'http://localhost:3001',
  express: 'http://localhost:3002',
};

export const kettleTarget = writable<KettleTarget>('nest');

export const kettleBaseUrl = derived(kettleTarget, ($target) => KETTLE_URLS[$target]);

export function setKettleTarget(target: KettleTarget) {
  kettleTarget.set(target);
}

export function getKettleBaseUrl(): string {
  return KETTLE_URLS[get(kettleTarget)];
}
`;
  }

  const defaultUrl = kettle === 'nest' ? 'http://localhost:3001' : 'http://localhost:3002';
  return `import { readable } from 'svelte/store';

export type KettleTarget = '${kettle}';

const KETTLE_URL = import.meta.env.VITE_KETTLE_URL ?? '${defaultUrl}';

export const kettleTarget = readable<KettleTarget>('${kettle}');

export function getKettleBaseUrl(): string {
  return KETTLE_URL;
}
`;
}

function renderSvelteShell({ appTitle, kettle }) {
  if (kettle === 'both') {
    return `<script lang="ts">
  import Badge from '@/components/ui/Badge.svelte';
  import Button from '@/components/ui/Button.svelte';
  import { createHealthQuery } from '@/features/users/api/use-users';
  import UsersPanel from '@/features/users/components/UsersPanel.svelte';
  import { kettleTarget, setKettleTarget } from '@/stores/app-store';

  const healthQuery = createHealthQuery();
</script>

<div class="min-h-screen bg-zinc-50/60">
  <header class="border-b bg-background">
    <div
      class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4"
    >
      <div>
        <div class="flex items-center gap-2">
          <span class="text-emerald-700" aria-hidden="true">◆</span>
          <h1 class="text-xl font-semibold tracking-tight">${appTitle}</h1>
          <Badge variant="outline">Tea Party · Parlor Svelte</Badge>
        </div>
        <p class="text-xs text-muted-foreground">
          Calm, modular TypeScript starter · Svelte 5 + Svelte Query + Ledger + Cellar
        </p>
      </div>

      <div class="flex items-center gap-3">
        <div class="flex items-center rounded-md border bg-muted/40 p-1">
          <Button
            size="sm"
            variant={$kettleTarget === 'nest' ? 'default' : 'ghost'}
            onclick={() => setKettleTarget('nest')}
          >
            Kettle Nest (:3001)
          </Button>
          <Button
            size="sm"
            variant={$kettleTarget === 'express' ? 'default' : 'ghost'}
            onclick={() => setKettleTarget('express')}
          >
            Kettle Express (:3002)
          </Button>
        </div>

        {#if $healthQuery.isSuccess}
          <Badge variant="success">{$healthQuery.data.service}: ok</Badge>
        {:else}
          <Badge variant="destructive">
            {$kettleTarget === 'nest' ? 'kettle-nest' : 'kettle-express'}: offline
          </Badge>
        {/if}
      </div>
    </div>
  </header>

  <main class="mx-auto max-w-5xl px-6 py-8">
    <UsersPanel />
  </main>
</div>
`;
  }

  const label = kettle === 'nest' ? 'Kettle Nest (:3001)' : 'Kettle Express (:3002)';
  const serviceName = kettle === 'nest' ? 'kettle-nest' : 'kettle-express';

  return `<script lang="ts">
  import Badge from '@/components/ui/Badge.svelte';
  import { createHealthQuery } from '@/features/users/api/use-users';
  import UsersPanel from '@/features/users/components/UsersPanel.svelte';

  const healthQuery = createHealthQuery();
</script>

<div class="min-h-screen bg-zinc-50/60">
  <header class="border-b bg-background">
    <div
      class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4"
    >
      <div>
        <div class="flex items-center gap-2">
          <span class="text-emerald-700" aria-hidden="true">◆</span>
          <h1 class="text-xl font-semibold tracking-tight">${appTitle}</h1>
          <Badge variant="outline">Tea Party · Parlor Svelte</Badge>
        </div>
        <p class="text-xs text-muted-foreground">
          Calm, modular TypeScript starter · Svelte 5 + ${label} + Ledger + Cellar
        </p>
      </div>

      <div class="flex items-center gap-3">
        <Badge variant="secondary">${label}</Badge>
        {#if $healthQuery.isSuccess}
          <Badge variant="success">{$healthQuery.data.service}: ok</Badge>
        {:else}
          <Badge variant="destructive">${serviceName}: offline</Badge>
        {/if}
      </div>
    </div>
  </header>

  <main class="mx-auto max-w-5xl px-6 py-8">
    <UsersPanel />
  </main>
</div>
`;
}
