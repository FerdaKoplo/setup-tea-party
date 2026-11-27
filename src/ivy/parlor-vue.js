import { toAppTitle } from '../args.js';

export function renderIvyParlorVue({ projectName, kettle }) {
  const appTitle = toAppTitle(projectName);

  return {
    'compartments/parlor-vue/package.json': JSON.stringify(
      {
        name: '@ivy/parlor-vue',
        version: '0.1.0',
        private: true,
        type: 'module',
        scripts: {
          build: 'vue-tsc --noEmit && vite build',
          dev: 'vite',
          preview: 'vite preview',
          typecheck: 'vue-tsc --noEmit',
        },
        dependencies: {
          '@ivy/ledger': 'workspace:*',
          '@ivy/palette': 'workspace:*',
          '@tanstack/vue-query': '^5.69.0',
          'class-variance-authority': '^0.7.1',
          clsx: '^2.1.1',
          'lucide-vue-next': '^0.483.0',
          pinia: '^3.0.1',
          'reka-ui': '^2.2.0',
          'tailwind-merge': '^3.0.2',
          vue: '^3.5.13',
          zod: '^3.24.2',
        },
        devDependencies: {
          '@tailwindcss/vite': '^4.0.15',
          '@types/node': '^22.13.10',
          '@vitejs/plugin-vue': '^5.2.1',
          tailwindcss: '^4.0.15',
          typescript: '^5.8.2',
          vite: '^6.2.2',
          'vue-tsc': '^2.2.8',
        },
      },
      null,
      2,
    ) + '\n',

    'compartments/parlor-vue/components.json': JSON.stringify(
      {
        $schema: 'https://shadcn-vue.com/schema.json',
        style: 'new-york',
        typescript: true,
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
        },
        iconLibrary: 'lucide',
      },
      null,
      2,
    ) + '\n',

    'compartments/parlor-vue/index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${appTitle} — Parlor Vue</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`,

    'compartments/parlor-vue/tsconfig.json': JSON.stringify(
      {
        extends: '../../tsconfig.base.json',
        compilerOptions: {
          target: 'ES2022',
          lib: ['ES2022', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          moduleResolution: 'Bundler',
          jsx: 'preserve',
          noEmit: true,
          baseUrl: '.',
          paths: {
            '@/*': ['./src/*'],
          },
        },
        include: ['src/**/*.ts', 'src/**/*.d.ts', 'src/**/*.vue'],
      },
      null,
      2,
    ) + '\n',

    'compartments/parlor-vue/vite.config.ts': `import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5174,
  },
});
`,

    'compartments/parlor-vue/src/index.css': `@import "tailwindcss";
@import "@ivy/palette/theme.css";
`,

    'compartments/parlor-vue/src/main.ts': `import { VueQueryPlugin } from '@tanstack/vue-query';
import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import './index.css';

const app = createApp(App);
app.use(createPinia());
app.use(VueQueryPlugin, {
  queryClientConfig: {
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  },
});

app.mount('#app');
`,

    'compartments/parlor-vue/src/App.vue': renderVueApp({ appTitle, kettle }),
    'compartments/parlor-vue/src/stores/app-store.ts': renderVueAppStore(kettle),

    'compartments/parlor-vue/src/vite-env.d.ts': `/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_KETTLE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
`,

    'compartments/parlor-vue/src/lib/api-client.ts': `import type { ApiError } from '@ivy/ledger';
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
  const appStore = useAppStore();

  const response = await fetch(\`\${appStore.kettleBaseUrl}\${path}\`, {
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

    'compartments/parlor-vue/src/lib/utils.ts': `import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
`,

    'compartments/parlor-vue/src/features/users/api/use-users.ts': `import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  healthResponseSchema,
  userItemResponseSchema,
  userListResponseSchema,
  type CreateUserInput,
} from '@ivy/ledger';
import { storeToRefs } from 'pinia';
import { apiFetch } from '@/lib/api-client';
import { useAppStore } from '@/stores/app-store';

export function useHealth() {
  const { kettleTarget } = storeToRefs(useAppStore());

  return useQuery({
    queryKey: ['health', kettleTarget],
    queryFn: () => apiFetch('/health', { schema: healthResponseSchema }),
  });
}

export function useUsers() {
  const { kettleTarget } = storeToRefs(useAppStore());

  return useQuery({
    queryKey: ['users', kettleTarget],
    queryFn: () => apiFetch('/api/users', { schema: userListResponseSchema }),
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  const { kettleTarget } = storeToRefs(useAppStore());

  return useMutation({
    mutationFn: (input: CreateUserInput) =>
      apiFetch('/api/users', {
        method: 'POST',
        body: JSON.stringify(input),
        schema: userItemResponseSchema,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['users', kettleTarget.value],
      });
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  const { kettleTarget } = storeToRefs(useAppStore());

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<void>(\`/api/users/\${id}\`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['users', kettleTarget.value],
      });
    },
  });
}
`,

    'compartments/parlor-vue/src/features/users/components/UsersPanel.vue': `<script setup lang="ts">
import { createUserSchema, type UserRole } from '@ivy/ledger';
import { Trash2, UserPlus } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import Badge from '@/components/ui/Badge.vue';
import Button from '@/components/ui/Button.vue';
import Card from '@/components/ui/Card.vue';
import Input from '@/components/ui/Input.vue';
import { ApiClientError } from '@/lib/api-client';
import { useCreateUser, useDeleteUser, useUsers } from '../api/use-users';

const name = ref('');
const email = ref('');
const role = ref<UserRole>('member');
const fieldErrors = ref<Record<string, string>>({});

const usersQuery = useUsers();
const createUser = useCreateUser();
const deleteUser = useDeleteUser();

const serverError = computed(() => {
  const err = createUser.error.value;
  if (!err) return null;
  return err instanceof ApiClientError ? err.message : err.message;
});

function handleSubmit() {
  fieldErrors.value = {};
  const parsed = createUserSchema.safeParse({
    name: name.value,
    email: email.value,
    role: role.value,
  });

  if (!parsed.success) {
    const next: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      next[String(issue.path[0] ?? 'form')] = issue.message;
    }
    fieldErrors.value = next;
    return;
  }

  createUser.mutate(parsed.data, {
    onSuccess: () => {
      name.value = '';
      email.value = '';
      role.value = 'member';
    },
  });
}
</script>

<template>
  <div class="grid gap-6 md:grid-cols-5">
    <Card class="md:col-span-2">
      <div class="flex flex-col space-y-1.5 p-6">
        <h3 class="flex items-center gap-2 text-lg font-semibold leading-none tracking-tight">
          <UserPlus class="h-4 w-4" />
          Create User
        </h3>
        <p class="text-sm text-muted-foreground">
          Validated across Parlor Vue & Kettle with shared @ivy/ledger Zod schemas.
        </p>
      </div>
      <div class="p-6 pt-0">
        <form class="space-y-4" @submit.prevent="handleSubmit">
          <div class="space-y-1.5">
            <label for="vue-name" class="text-sm font-medium">Name</label>
            <Input id="vue-name" v-model="name" placeholder="Ada Lovelace" />
            <p v-if="fieldErrors.name" class="text-xs text-destructive">
              {{ fieldErrors.name }}
            </p>
          </div>

          <div class="space-y-1.5">
            <label for="vue-email" class="text-sm font-medium">Email</label>
            <Input
              id="vue-email"
              v-model="email"
              type="email"
              placeholder="ada@example.com"
            />
            <p v-if="fieldErrors.email" class="text-xs text-destructive">
              {{ fieldErrors.email }}
            </p>
          </div>

          <div class="space-y-1.5">
            <label for="vue-role" class="text-sm font-medium">Role</label>
            <select
              id="vue-role"
              v-model="role"
              class="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <p
            v-if="serverError"
            class="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {{ serverError }}
          </p>

          <Button
            type="submit"
            class="w-full"
            :disabled="createUser.isPending.value"
          >
            {{ createUser.isPending.value ? 'Saving...' : 'Create User' }}
          </Button>
        </form>
      </div>
    </Card>

    <Card class="md:col-span-3">
      <div class="flex flex-col space-y-1.5 p-6">
        <h3 class="text-lg font-semibold leading-none tracking-tight">
          Users ({{ usersQuery.data.value?.meta.total ?? 0 }})
        </h3>
        <p class="text-sm text-muted-foreground">
          Fetched via TanStack Vue Query from the active Kettle compartment.
        </p>
      </div>
      <div class="p-6 pt-0">
        <p v-if="usersQuery.isLoading.value" class="text-sm text-muted-foreground">
          Loading users...
        </p>
        <div
          v-else-if="usersQuery.isError.value"
          class="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          Could not reach Kettle or Cellar. Make sure PostgreSQL is running (
          <code>docker compose up -d</code>) and run
          <code>pnpm cellar:push</code>.
        </div>
        <p
          v-else-if="usersQuery.data.value?.data.length === 0"
          class="text-sm text-muted-foreground"
        >
          No users yet. Create one on the left.
        </p>
        <ul v-else class="divide-y">
          <li
            v-for="user in usersQuery.data.value?.data"
            :key="user.id"
            class="flex items-center justify-between py-3"
          >
            <div>
              <div class="flex items-center gap-2">
                <span class="font-medium">{{ user.name }}</span>
                <Badge :variant="user.role === 'admin' ? 'default' : 'secondary'">
                  {{ user.role }}
                </Badge>
              </div>
              <p class="text-xs text-muted-foreground">{{ user.email }}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              :disabled="deleteUser.isPending.value"
              @click="deleteUser.mutate(user.id)"
            >
              <Trash2 class="h-4 w-4 text-muted-foreground" />
            </Button>
          </li>
        </ul>
      </div>
    </Card>
  </div>
</template>
`,

    'compartments/parlor-vue/src/components/ui/Badge.vue': `<script setup lang="ts">
import { cva, type VariantProps } from 'class-variance-authority';
import { computed } from 'vue';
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

type BadgeVariants = VariantProps<typeof badgeVariants>;

const props = withDefaults(
  defineProps<{
    variant?: BadgeVariants['variant'];
    class?: string;
  }>(),
  {
    variant: 'default',
    class: '',
  },
);

const classes = computed(() =>
  cn(badgeVariants({ variant: props.variant }), props.class),
);
</script>

<template>
  <span :class="classes"><slot /></span>
</template>
`,

    'compartments/parlor-vue/src/components/ui/Button.vue': `<script setup lang="ts">
import { cva, type VariantProps } from 'class-variance-authority';
import { computed } from 'vue';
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

type ButtonVariants = VariantProps<typeof buttonVariants>;

const props = withDefaults(
  defineProps<{
    variant?: ButtonVariants['variant'];
    size?: ButtonVariants['size'];
    type?: 'button' | 'submit' | 'reset';
    disabled?: boolean;
    class?: string;
  }>(),
  {
    variant: 'default',
    size: 'default',
    type: 'button',
    disabled: false,
    class: '',
  },
);

const classes = computed(() =>
  cn(buttonVariants({ variant: props.variant, size: props.size }), props.class),
);
</script>

<template>
  <button :type="type" :disabled="disabled" :class="classes">
    <slot />
  </button>
</template>
`,

    'compartments/parlor-vue/src/components/ui/Card.vue': `<script setup lang="ts">
import { cn } from '@/lib/utils';

const props = defineProps<{ class?: string }>();
</script>

<template>
  <div :class="cn('rounded-lg border bg-card text-card-foreground shadow-xs', props.class)">
    <slot />
  </div>
</template>
`,

    'compartments/parlor-vue/src/components/ui/Input.vue': `<script setup lang="ts">
import { cn } from '@/lib/utils';

const model = defineModel<string>({ default: '' });

const props = withDefaults(
  defineProps<{
    id?: string;
    type?: string;
    placeholder?: string;
    class?: string;
  }>(),
  {
    type: 'text',
    class: '',
  },
);
</script>

<template>
  <input
    :id="props.id"
    v-model="model"
    :type="props.type"
    :placeholder="props.placeholder"
    :class="
      cn(
        'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
        props.class,
      )
    "
  />
</template>
`,
  };
}

function renderVueAppStore(kettle) {
  if (kettle === 'both') {
    return `import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

export type KettleTarget = 'nest' | 'express';

const KETTLE_URLS: Record<KettleTarget, string> = {
  nest: import.meta.env.VITE_KETTLE_URL ?? 'http://localhost:3001',
  express: 'http://localhost:3002',
};

export const useAppStore = defineStore('app', () => {
  const kettleTarget = ref<KettleTarget>('nest');

  const kettleBaseUrl = computed(() => KETTLE_URLS[kettleTarget.value]);

  function setKettleTarget(target: KettleTarget) {
    kettleTarget.value = target;
  }

  return { kettleTarget, kettleBaseUrl, setKettleTarget };
});
`;
  }

  const defaultUrl = kettle === 'nest' ? 'http://localhost:3001' : 'http://localhost:3002';
  return `import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

export type KettleTarget = '${kettle}';

const KETTLE_URL = import.meta.env.VITE_KETTLE_URL ?? '${defaultUrl}';

export const useAppStore = defineStore('app', () => {
  const kettleTarget = ref<KettleTarget>('${kettle}');
  const kettleBaseUrl = computed(() => KETTLE_URL);

  return { kettleTarget, kettleBaseUrl };
});
`;
}

function renderVueApp({ appTitle, kettle }) {
  if (kettle === 'both') {
    return `<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import Button from '@/components/ui/Button.vue';
import { useHealth } from '@/features/users/api/use-users';
import UsersPanel from '@/features/users/components/UsersPanel.vue';
import { useAppStore } from '@/stores/app-store';

const appStore = useAppStore();
const healthQuery = useHealth();
</script>

<template>
  <div class="min-h-screen bg-zinc-50/60">
    <header class="border-b bg-background">
      <div
        class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4"
      >
        <div>
          <div class="flex items-center gap-2">
            <span class="text-emerald-700" aria-hidden="true">◆</span>
            <h1 class="text-xl font-semibold tracking-tight">${appTitle}</h1>
            <Badge variant="outline">Tea Party · Parlor Vue</Badge>
          </div>
          <p class="text-xs text-muted-foreground">
            Calm, modular TypeScript starter · Vue 3 + Pinia + Vue Query + Ledger + Cellar
          </p>
        </div>

        <div class="flex items-center gap-3">
          <div class="flex items-center rounded-md border bg-muted/40 p-1">
            <Button
              size="sm"
              :variant="appStore.kettleTarget === 'nest' ? 'default' : 'ghost'"
              @click="appStore.setKettleTarget('nest')"
            >
              Kettle Nest (:3001)
            </Button>
            <Button
              size="sm"
              :variant="appStore.kettleTarget === 'express' ? 'default' : 'ghost'"
              @click="appStore.setKettleTarget('express')"
            >
              Kettle Express (:3002)
            </Button>
          </div>

          <Badge v-if="healthQuery.isSuccess.value" variant="success">
            {{ healthQuery.data.value?.service }}: ok
          </Badge>
          <Badge v-else variant="destructive">
            {{ appStore.kettleTarget === 'nest' ? 'kettle-nest' : 'kettle-express' }}: offline
          </Badge>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-5xl px-6 py-8">
      <UsersPanel />
    </main>
  </div>
</template>
`;
  }

  const label = kettle === 'nest' ? 'Kettle Nest (:3001)' : 'Kettle Express (:3002)';
  const serviceName = kettle === 'nest' ? 'kettle-nest' : 'kettle-express';

  return `<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import { useHealth } from '@/features/users/api/use-users';
import UsersPanel from '@/features/users/components/UsersPanel.vue';

const healthQuery = useHealth();
</script>

<template>
  <div class="min-h-screen bg-zinc-50/60">
    <header class="border-b bg-background">
      <div
        class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4"
      >
        <div>
          <div class="flex items-center gap-2">
            <span class="text-emerald-700" aria-hidden="true">◆</span>
            <h1 class="text-xl font-semibold tracking-tight">${appTitle}</h1>
            <Badge variant="outline">Tea Party · Parlor Vue</Badge>
          </div>
          <p class="text-xs text-muted-foreground">
            Calm, modular TypeScript starter · Vue 3 + ${label} + Ledger + Cellar
          </p>
        </div>

        <div class="flex items-center gap-3">
          <Badge variant="secondary">${label}</Badge>
          <Badge v-if="healthQuery.isSuccess.value" variant="success">
            {{ healthQuery.data.value?.service }}: ok
          </Badge>
          <Badge v-else variant="destructive">
            ${serviceName}: offline
          </Badge>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-5xl px-6 py-8">
      <UsersPanel />
    </main>
  </div>
</template>
`;
}
