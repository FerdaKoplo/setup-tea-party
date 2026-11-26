export function renderIvySteward({ kettle, orm, hasNest, hasExpress }) {
  return {
    'steward/index.mjs': renderStewardIndex(),
    'steward/registry.mjs': renderStewardRegistry({ kettle, orm, hasNest, hasExpress }),
    'steward/lib/fs-utils.mjs': renderFsUtils(),
    'steward/lib/template.mjs': renderTemplateLib(),
    'steward/lib/ui.mjs': renderUiLib(),
    'steward/commands/about.mjs': renderAbout({ orm, hasNest, hasExpress }),
    'steward/commands/doctor.mjs': renderDoctor(),
    'steward/commands/routes.mjs': renderRoutes({ hasNest, hasExpress }),
    'steward/commands/serve.mjs': renderServe({ kettle, hasNest, hasExpress }),
    'steward/generators/ledger.mjs': renderLedgerGen(),
    'steward/generators/cellar.mjs':
      orm === 'prisma' ? renderCellarGenPrisma() : renderCellarGenDrizzle(),
    'steward/generators/parlor.mjs': renderParlorGen(),
    ...(hasNest ? { 'steward/generators/kettle-nest.mjs': renderNestGen() } : {}),
    ...(hasExpress ? { 'steward/generators/kettle-express.mjs': renderExpressGen() } : {}),
    'steward/generators/module.mjs': renderModuleGen({ hasNest, hasExpress }),
    'steward/templates/ledger.ts.tmpl': renderLedgerTmpl(),
    'steward/templates/parlor-hooks.ts.tmpl': renderParlorHooksTmpl(),
    'steward/templates/parlor-store.ts.tmpl': renderParlorStoreTmpl(),
    ...(orm === 'prisma'
      ? { 'steward/templates/cellar.prisma.tmpl': renderCellarPrismaTmpl() }
      : { 'steward/templates/cellar.ts.tmpl': renderCellarDrizzleTmpl() }),
    ...(hasNest
      ? {
          'steward/templates/nest-controller.ts.tmpl': renderNestControllerTmpl(),
          'steward/templates/nest-module.ts.tmpl': renderNestModuleTmpl(),
          'steward/templates/nest-service.ts.tmpl':
            orm === 'prisma' ? renderNestServicePrismaTmpl() : renderNestServiceDrizzleTmpl(),
        }
      : {}),
    ...(hasExpress
      ? {
          'steward/templates/express-router.ts.tmpl': renderExpressRouterTmpl(),
          'steward/templates/express-service.ts.tmpl':
            orm === 'prisma'
              ? renderExpressServicePrismaTmpl()
              : renderExpressServiceDrizzleTmpl(),
        }
      : {}),
    'steward/ivy.test.mjs': renderStewardTest({ orm, hasNest, hasExpress }),
  };
}

function renderStewardIndex() {
  return `#!/usr/bin/env node
import process from 'node:process';
import { fail, header, say, table, tone } from './lib/ui.mjs';
import { commands, findCommand } from './registry.mjs';

const root = process.cwd();
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const [commandName, arg1] = args.filter((arg) => !arg.startsWith('--'));

function printList() {
  say('Available commands (run via "pnpm ivy <command>"):');
  console.log('');
  table(
    ['COMMAND', 'DESCRIPTION'],
    commands.map((cmd) => [tone.sage(cmd.usage), cmd.description]),
  );
  console.log('');
  say('Options: --dry-run (preview file changes on make:* commands)');
}

async function main() {
  header();

  if (
    !commandName ||
    commandName === 'list' ||
    args.includes('--help') ||
    args.includes('-h')
  ) {
    printList();
    return;
  }

  const command = findCommand(commandName);
  if (!command) {
    fail(\`Unknown command "\${commandName}"\`);
    console.log('');
    printList();
    process.exit(1);
  }

  await command.run({ root, arg1, dryRun });
}

main().catch((error) => {
  fail(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
`;
}

function renderStewardRegistry({ kettle, orm, hasNest, hasExpress }) {
  const routesUsage = kettle === 'both' ? 'routes [nest|express]' : 'routes';
  const serveUsage = kettle === 'both' ? 'serve [nest|express|all]' : 'serve';
  const defaultFilter = kettle === 'both' ? 'all' : kettle;
  const cellarDesc =
    orm === 'prisma'
      ? 'Add Prisma model in @ivy/cellar'
      : 'Create Drizzle table in @ivy/cellar';
  const ormTool = orm === 'prisma' ? 'Prisma' : 'Drizzle Kit';

  return `import { runAbout } from './commands/about.mjs';
import { runDoctor } from './commands/doctor.mjs';
import { runRoutes } from './commands/routes.mjs';
import { runScript, runServe } from './commands/serve.mjs';
import { makeCellar } from './generators/cellar.mjs';
import { makeLedger } from './generators/ledger.mjs';
import { makeModule } from './generators/module.mjs';
import { makeParlorFeature, makeStore } from './generators/parlor.mjs';

export const commands = [
  {
    name: 'about',
    usage: 'about',
    description: 'Display Ivy compartments & belongings',
    run: ({ root }) => runAbout(root),
  },
  {
    name: 'doctor',
    usage: 'doctor',
    description: 'Check Node, pnpm, .env, belongings, and Cellar DB',
    run: ({ root }) => runDoctor(root),
  },
  {
    name: 'routes',
    usage: '${routesUsage}',
    description: 'List registered HTTP routes${hasNest && hasExpress ? ' across Kettles' : ''}',
    run: ({ root, arg1 }) => runRoutes(root, arg1 ?? '${defaultFilter}'),
  },
  {
    name: 'serve',
    usage: '${serveUsage}',
    description: 'Start Parlor + ${hasNest && hasExpress ? 'chosen Kettle(s)' : hasNest ? 'Kettle Nest' : 'Kettle Express'}',
    run: ({ root, arg1 }) => runServe(root, arg1 ?? '${defaultFilter}'),
  },
  {
    name: 'make:module',
    usage: 'make:module <name>',
    description: 'Scaffold & wire full-stack module (--dry-run)',
    run: ({ root, arg1, dryRun }) => makeModule(root, arg1, { dryRun }),
  },
  {
    name: 'make:ledger',
    aliases: ['make:contract'],
    usage: 'make:ledger <name>',
    description: 'Create Zod schema in @ivy/ledger',
    run: ({ root, arg1, dryRun }) => makeLedger(root, arg1, { dryRun }),
  },
  {
    name: 'make:cellar',
    aliases: ['make:schema'],
    usage: 'make:cellar <name>',
    description: '${cellarDesc}',
    run: ({ root, arg1, dryRun }) => makeCellar(root, arg1, { dryRun }),
  },
  {
    name: 'make:parlor',
    aliases: ['make:feature'],
    usage: 'make:parlor <name>',
    description: 'Create Parlor TanStack Query hooks',
    run: ({ root, arg1, dryRun }) => makeParlorFeature(root, arg1, { dryRun }),
  },
  {
    name: 'make:store',
    usage: 'make:store <name>',
    description: 'Create Zustand store in @ivy/parlor',
    run: ({ root, arg1, dryRun }) => makeStore(root, arg1, { dryRun }),
  },
  ...['generate', 'migrate', 'push', 'studio'].map((action) => ({
    name: \`cellar:\${action}\`,
    aliases: [\`db:\${action}\`],
    usage: \`cellar:\${action}\`,
    description: \`Run ${ormTool} "\${action}" against @ivy/cellar\`,
    run: ({ root }) => runScript(root, \`cellar:\${action}\`),
  })),
];

export function findCommand(name) {
  return commands.find(
    (cmd) => cmd.name === name || cmd.aliases?.includes(name),
  );
}
`;
}

function renderFsUtils() {
  return `import fs from 'node:fs';
import path from 'node:path';
import { ok, warn } from './ui.mjs';

export function toNames(rawName) {
  if (!rawName || !/^[a-z][a-z0-9-]*$/.test(rawName)) {
    throw new Error(
      \`Invalid name "\${rawName ?? ''}". Use kebab-case starting with a letter (e.g. "billing" or "tea-orders").\`,
    );
  }

  const pascal = rawName
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  const camel = pascal.charAt(0).toLowerCase() + pascal.slice(1);
  const snake = rawName.replace(/-/g, '_');

  return { kebab: rawName, pascal, camel, snake };
}

export function writeOnce(root, relPath, content, { dryRun = false } = {}) {
  const fullPath = path.join(root, relPath);
  if (fs.existsSync(fullPath)) {
    warn('skip', \`\${relPath} (already exists)\`);
    return false;
  }

  if (dryRun) {
    ok('would create', relPath);
    return true;
  }

  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
  ok('create', relPath);
  return true;
}

export function appendLineIfMissing(
  root,
  relPath,
  line,
  { dryRun = false } = {},
) {
  const fullPath = path.join(root, relPath);
  if (!fs.existsSync(fullPath)) {
    warn('skip', \`\${relPath} (file not found)\`);
    return false;
  }

  const current = fs.readFileSync(fullPath, 'utf8');
  if (current.includes(line)) {
    return false;
  }

  if (dryRun) {
    ok('would update', \`\${relPath} (+ \${line})\`);
    return true;
  }

  fs.writeFileSync(fullPath, \`\${current.trimEnd()}\\n\${line}\\n\`, 'utf8');
  ok('update', relPath);
  return true;
}

export function insertBeforeMarker(
  root,
  relPath,
  insertions,
  { dryRun = false } = {},
) {
  const fullPath = path.join(root, relPath);
  if (!fs.existsSync(fullPath)) {
    warn('skip', \`\${relPath} (file not found)\`);
    return false;
  }

  let content = fs.readFileSync(fullPath, 'utf8');
  let changed = false;

  for (const { marker, snippet } of insertions) {
    if (content.includes(snippet.trim())) continue;
    const idx = content.indexOf(marker);
    if (idx === -1) {
      warn('skip marker', \`\${marker} missing in \${relPath}\`);
      continue;
    }

    const lineStart = content.lastIndexOf('\\n', idx) + 1;
    const indent = content.slice(lineStart, idx);
    const formatted = snippet
      .split('\\n')
      .map((l) => (l ? \`\${indent}\${l}\` : l))
      .join('\\n');

    content =
      content.slice(0, lineStart) + formatted + '\\n' + content.slice(lineStart);
    changed = true;
  }

  if (!changed) return false;

  if (dryRun) {
    ok('would wire', relPath);
    return true;
  }

  fs.writeFileSync(fullPath, content, 'utf8');
  ok('wire', relPath);
  return true;
}
`;
}

function renderTemplateLib() {
  return `import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const TEMPLATES_DIR = new URL('../templates/', import.meta.url);

/**
 * Renders a template file from steward/templates/ by replacing {{token}} placeholders.
 */
export function renderTemplate(fileName, vars) {
  const filePath = fileURLToPath(new URL(fileName, TEMPLATES_DIR));
  const raw = fs.readFileSync(filePath, 'utf8');

  return raw.replace(/\\{\\{(\\w+)\\}\\}/g, (match, key) =>
    key in vars ? String(vars[key]) : match,
  );
}
`;
}

function renderUiLib() {
  return `const isColor = process.stdout.isTTY && !process.env.NO_COLOR;

const code = (open, close = 0) =>
  isColor ? (text) => \`\\x1b[\${open}m\${text}\\x1b[\${close}m\` : (text) => text;

export const tone = {
  sage: code(32, 39),
  muted: code(90, 39),
  cream: code(37, 39),
  amber: code(33, 39),
  rose: code(31, 39),
  cyan: code(36, 39),
  bold: code(1, 22),
};

export function header(subtitle = 'Tea Party Workspace Steward') {
  console.log('');
  console.log(
    \`  \${tone.sage('◆')} \${tone.bold('Ivy')} \${tone.muted(\`— \${subtitle}\`)}\`,
  );
  console.log('');
}

export function say(message) {
  console.log(\`  \${tone.muted('·')} \${message}\`);
}

export function ok(label, detail = '') {
  const suffix = detail ? \` \${tone.muted(detail)}\` : '';
  console.log(\`  \${tone.sage('✓')} \${label}\${suffix}\`);
}

export function warn(label, detail = '') {
  const suffix = detail ? \` \${tone.muted(detail)}\` : '';
  console.log(\`  \${tone.amber('!')} \${label}\${suffix}\`);
}

export function fail(label, detail = '') {
  const suffix = detail ? \` \${tone.muted(detail)}\` : '';
  console.error(\`  \${tone.rose('✗')} \${label}\${suffix}\`);
}

const ANSI_RE = /\\x1b\\[[0-9;]*m/g;
const visibleLen = (str) => String(str ?? '').replace(ANSI_RE, '').length;
const padVisible = (str, width) =>
  String(str ?? '') + ' '.repeat(Math.max(0, width - visibleLen(str)));

export function table(headers, rows) {
  const widths = headers.map((h, col) =>
    Math.max(visibleLen(h), ...rows.map((r) => visibleLen(r[col]))),
  );

  const line = (cols, formatter = (v) => v) =>
    \`  \${cols
      .map((val, i) => formatter(padVisible(val, widths[i])))
      .join('   ')}\`;

  console.log(line(headers, (v) => tone.bold(tone.muted(v))));
  console.log(
    \`  \${widths.map((w) => tone.muted('─'.repeat(w))).join('   ')}\`,
  );
  for (const row of rows) {
    console.log(line(row));
  }
}
`;
}

function renderAbout({ orm, hasNest, hasExpress }) {
  const cellarRole =
    orm === 'prisma'
      ? 'Prisma ORM + PostgreSQL 16 schemas'
      : 'Drizzle ORM + PostgreSQL 16 schemas';

  const kettleRows = [
    ...(hasNest
      ? [
          `      [
        'Compartment',
        '@ivy/kettle-nest',
        'NestJS 11 Modular Monolith + Zod Pipes',
        'compartments/kettle-nest (:3001)',
      ],`,
        ]
      : []),
    ...(hasExpress
      ? [
          `      [
        'Compartment',
        '@ivy/kettle-express',
        'Express 5 Modular Monolith + Zod Middleware',
        'compartments/kettle-express (:3002)',
      ],`,
        ]
      : []),
  ].join('\n');

  return `import fs from 'node:fs';
import path from 'node:path';
import { say, table, tone } from '../lib/ui.mjs';

export const runAbout = (root) => {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(root, 'package.json'), 'utf8'),
  );

  table(
    ['KIND', 'NAME', 'ROLE', 'LOCATION'],
    [
      ['Ecosystem', 'Tea Party · Ivy', 'Workspace root', tone.muted(pkg.name)],
      [
        'Compartment',
        '@ivy/parlor',
        'React 19 + Vite + Zustand + TanStack Query + shadcn/ui',
        'compartments/parlor (:5173)',
      ],
${kettleRows}
      [
        'Belonging',
        '@ivy/ledger',
        'Shared Zod schemas & API DTOs',
        'belongings/ledger',
      ],
      [
        'Belonging',
        '@ivy/cellar',
        '${cellarRole}',
        'belongings/cellar',
      ],
      [
        'Belonging',
        '@ivy/pocket',
        'Zod-validated environment settings',
        'belongings/pocket',
      ],
      ['Steward', 'ivy', 'Artisan-style generators & checks', 'steward/'],
    ],
  );

  console.log('');
  say('Calm, expressionless, and strictly typed.');
};
`;
}

function renderDoctor() {
  return `import { execSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fail, ok, say, warn } from '../lib/ui.mjs';

function readEnvFile(root) {
  const envPath = path.join(root, '.env');
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  for (const line of fs.readFileSync(envPath, 'utf8').split('\\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    out[trimmed.slice(0, eqIdx).trim()] = trimmed.slice(eqIdx + 1).trim();
  }
  return out;
}

function checkTcp(host, port, timeoutMs = 800) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    const finish = (connected) => {
      socket.destroy();
      resolve(connected);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(port, host);
  });
}

export async function runDoctor(root) {
  let issues = 0;

  const major = Number(process.versions.node.split('.')[0]);
  if (major >= 22) {
    ok('Node.js', \`v\${process.versions.node}\`);
  } else {
    fail('Node.js', \`v\${process.versions.node} (requires >= 22)\`);
    issues++;
  }

  try {
    const pnpmVer = execSync('pnpm -v', { encoding: 'utf8' }).trim();
    ok('pnpm', \`v\${pnpmVer}\`);
  } catch {
    fail('pnpm', 'not found in PATH');
    issues++;
  }

  const hasEnv = fs.existsSync(path.join(root, '.env'));
  if (hasEnv) {
    ok('.env', 'present');
  } else {
    warn('.env', 'missing (copy from .env.example: cp .env.example .env)');
  }

  const belongings = ['pocket', 'ledger', 'cellar'];
  for (const item of belongings) {
    const built = fs.existsSync(
      path.join(root, \`belongings/\${item}/dist/index.js\`),
    );
    if (built) {
      ok(\`@ivy/\${item}\`, 'in order');
    } else {
      warn(\`@ivy/\${item}\`, 'not built yet (run pnpm build)');
    }
  }

  const fileEnv = readEnvFile(root);
  const dbUrl =
    process.env.DATABASE_URL ??
    fileEnv.DATABASE_URL ??
    'postgresql://ivy:ivy_password@localhost:5432/ivy_db';

  try {
    const parsed = new URL(dbUrl);
    const host = parsed.hostname || 'localhost';
    const port = Number(parsed.port || 5432);
    const reachable = await checkTcp(host, port);
    if (reachable) {
      ok('Cellar (PostgreSQL)', \`reachable at \${host}:\${port}\`);
    } else {
      warn(
        'Cellar (PostgreSQL)',
        \`not reachable at \${host}:\${port} (run docker compose up -d)\`,
      );
    }
  } catch {
    fail('DATABASE_URL', 'invalid connection string');
    issues++;
  }

  console.log('');
  say(
    issues === 0
      ? 'Everything is calm and ready to pour.'
      : \`\${issues} issue(s) need attention before pouring.\`,
  );
}
`;
}

function renderRoutes({ hasNest, hasExpress }) {
  const defaultFilter = hasNest && hasExpress ? 'all' : hasNest ? 'nest' : 'express';
  return `import fs from 'node:fs';
import path from 'node:path';
import { say, table, tone } from '../lib/ui.mjs';

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(full));
    } else {
      files.push(full);
    }
  }
  return files;
}

function joinRoute(prefix, subPath) {
  const cleanPrefix = prefix.replace(/^\\/+|\\/+$/g, '');
  const cleanSub = subPath.replace(/^\\/+|\\/+$/g, '');
  const parts = [cleanPrefix, cleanSub].filter(Boolean);
  return \`/\${parts.join('/')}\`;
}

export function collectNestRoutes(root) {
  const controllers = walkFiles(
    path.join(root, 'compartments/kettle-nest/src/modules'),
  ).filter((file) => file.endsWith('.controller.ts'));
  const routes = [];

  for (const file of controllers) {
    const src = fs.readFileSync(file, 'utf8');
    const ctrlMatch = src.match(/@Controller\\(['"]([^'"]*)['"]\\)/);
    const prefix = ctrlMatch ? ctrlMatch[1] : '';
    const rel = path.relative(root, file);

    const methodRegex =
      /@(Get|Post|Put|Patch|Delete)\\((?:['"]([^'"]*)['"])?\\)\\s*(?:@[^\\n]+\\s*)*(?:async\\s+)?([a-zA-Z0-9_]+)\\s*\\(/g;

    for (const match of src.matchAll(methodRegex)) {
      routes.push({
        compartment: 'kettle-nest',
        method: match[1].toUpperCase(),
        path: joinRoute(prefix, match[2] ?? ''),
        handler: \`\${rel}#\${match[3]}\`,
      });
    }
  }

  return routes;
}

export function collectExpressRoutes(root) {
  const appPath = path.join(root, 'compartments/kettle-express/src/app.ts');
  if (!fs.existsSync(appPath)) return [];

  const appSrc = fs.readFileSync(appPath, 'utf8');
  const mountMap = new Map();

  for (const match of appSrc.matchAll(
    /app\\.use\\(\\s*['"]([^'"]+)['"]\\s*,\\s*(create[A-Za-z0-9_]+Router)\\(/g,
  )) {
    mountMap.set(match[2], match[1]);
  }

  const routers = walkFiles(
    path.join(root, 'compartments/kettle-express/src/modules'),
  ).filter((file) => file.endsWith('.router.ts'));

  const routes = [];
  for (const file of routers) {
    const src = fs.readFileSync(file, 'utf8');
    const fnMatch = src.match(/export function (create[A-Za-z0-9_]+Router)/);
    const prefix = (fnMatch && mountMap.get(fnMatch[1])) ?? '';
    const rel = path.relative(root, file);

    for (const match of src.matchAll(
      /router\\.(get|post|put|patch|delete)\\(\\s*['"]([^'"]*)['"]/g,
    )) {
      routes.push({
        compartment: 'kettle-express',
        method: match[1].toUpperCase(),
        path: joinRoute(prefix, match[2]),
        handler: rel,
      });
    }
  }

  return routes;
}

export function runRoutes(root, filter = '${defaultFilter}') {
  const wantNest = filter === 'all' || filter === 'nest';
  const wantExpress = filter === 'all' || filter === 'express';

  const rows = [
    ...(wantNest ? collectNestRoutes(root) : []),
    ...(wantExpress ? collectExpressRoutes(root) : []),
  ];

  if (rows.length === 0) {
    say('No routes found.');
    return;
  }

  table(
    ['COMPARTMENT', 'METHOD', 'PATH', 'HANDLER'],
    rows.map((r) => [
      r.compartment,
      tone.sage(r.method),
      r.path,
      tone.muted(r.handler),
    ]),
  );
  console.log('');
  say(\`\${rows.length} route(s) registered.\`);
}
`;
}

function renderServe({ kettle, hasNest, hasExpress }) {
  const mapEntries = [
    ...(kettle === 'both' ? ["    all: 'dev',"] : []),
    ...(hasNest ? [`    nest: '${kettle === 'both' ? 'dev:nest' : 'dev'}',`] : []),
    ...(hasExpress ? [`    express: '${kettle === 'both' ? 'dev:express' : 'dev'}',`] : []),
  ].join('\n');

  const validTargets = [
    ...(kettle === 'both' ? ['all'] : []),
    ...(hasNest ? ['nest'] : []),
    ...(hasExpress ? ['express'] : []),
  ].join(', ');

  const defaultTarget = kettle === 'both' ? 'all' : kettle;

  return `import { spawn } from 'node:child_process';
import { fail, say } from '../lib/ui.mjs';

export function runScript(root, scriptName) {
  const child = spawn('pnpm', [scriptName], {
    cwd: root,
    stdio: 'inherit',
  });

  child.on('exit', (code) => {
    process.exit(code ?? 0);
  });
}

export function runServe(root, target = '${defaultTarget}') {
  const map = {
${mapEntries}
  };

  const script = map[target];
  if (!script) {
    fail(\`Unknown target "\${target}"\`, 'Use: ${validTargets}');
    process.exit(1);
  }

  say(
    \`Serving \${target === 'all' ? 'parlor + kettle-nest + kettle-express' : \`parlor + kettle-\${target}\`}...\`,
  );
  runScript(root, script);
}
`;
}

function renderLedgerGen() {
  return `import { appendLineIfMissing, toNames, writeOnce } from '../lib/fs-utils.mjs';
import { renderTemplate } from '../lib/template.mjs';

export function makeLedger(root, rawName, opts = {}) {
  const names = toNames(rawName);

  writeOnce(
    root,
    \`belongings/ledger/src/modules/\${names.kebab}.ts\`,
    renderTemplate('ledger.ts.tmpl', names),
    opts,
  );

  appendLineIfMissing(
    root,
    'belongings/ledger/src/index.ts',
    \`export * from './modules/\${names.kebab}.js';\`,
    opts,
  );
}
`;
}

function renderCellarGenDrizzle() {
  return `import { appendLineIfMissing, toNames, writeOnce } from '../lib/fs-utils.mjs';
import { renderTemplate } from '../lib/template.mjs';

export function makeCellar(root, rawName, opts = {}) {
  const names = toNames(rawName);

  writeOnce(
    root,
    \`belongings/cellar/src/schema/\${names.kebab}.ts\`,
    renderTemplate('cellar.ts.tmpl', names),
    opts,
  );

  appendLineIfMissing(
    root,
    'belongings/cellar/src/schema/index.ts',
    \`export * from './\${names.kebab}';\`,
    opts,
  );
}
`;
}

function renderCellarGenPrisma() {
  return `import { insertBeforeMarker, toNames } from '../lib/fs-utils.mjs';
import { renderTemplate } from '../lib/template.mjs';

export function makeCellar(root, rawName, opts = {}) {
  const names = toNames(rawName);

  insertBeforeMarker(
    root,
    'belongings/cellar/prisma/schema.prisma',
    [
      {
        marker: '// ivy:prisma-models',
        snippet: \`\${renderTemplate('cellar.prisma.tmpl', names).trimEnd()}\\n\`,
      },
    ],
    opts,
  );
}
`;
}

function renderParlorGen() {
  return `import { toNames, writeOnce } from '../lib/fs-utils.mjs';
import { renderTemplate } from '../lib/template.mjs';

export function makeParlorFeature(root, rawName, opts = {}) {
  const names = toNames(rawName);

  writeOnce(
    root,
    \`compartments/parlor/src/features/\${names.kebab}/api/use-\${names.kebab}.ts\`,
    renderTemplate('parlor-hooks.ts.tmpl', names),
    opts,
  );
}

export function makeStore(root, rawName, opts = {}) {
  const names = toNames(rawName);

  writeOnce(
    root,
    \`compartments/parlor/src/stores/\${names.kebab}-store.ts\`,
    renderTemplate('parlor-store.ts.tmpl', names),
    opts,
  );
}
`;
}

function renderNestGen() {
  return `import { insertBeforeMarker, toNames, writeOnce } from '../lib/fs-utils.mjs';
import { renderTemplate } from '../lib/template.mjs';

export function makeKettleNest(root, rawName, opts = {}) {
  const names = toNames(rawName);
  const base = \`compartments/kettle-nest/src/modules/\${names.kebab}/\${names.kebab}\`;

  writeOnce(root, \`\${base}.service.ts\`, renderTemplate('nest-service.ts.tmpl', names), opts);
  writeOnce(root, \`\${base}.controller.ts\`, renderTemplate('nest-controller.ts.tmpl', names), opts);
  writeOnce(root, \`\${base}.module.ts\`, renderTemplate('nest-module.ts.tmpl', names), opts);

  insertBeforeMarker(
    root,
    'compartments/kettle-nest/src/app.module.ts',
    [
      {
        marker: '// ivy:nest-imports',
        snippet: \`import { \${names.pascal}Module } from './modules/\${names.kebab}/\${names.kebab}.module';\`,
      },
      {
        marker: '// ivy:nest-modules',
        snippet: \`\${names.pascal}Module,\`,
      },
    ],
    opts,
  );
}
`;
}

function renderExpressGen() {
  return `import { insertBeforeMarker, toNames, writeOnce } from '../lib/fs-utils.mjs';
import { renderTemplate } from '../lib/template.mjs';

export function makeKettleExpress(root, rawName, opts = {}) {
  const names = toNames(rawName);
  const base = \`compartments/kettle-express/src/modules/\${names.kebab}/\${names.kebab}\`;

  writeOnce(root, \`\${base}.service.ts\`, renderTemplate('express-service.ts.tmpl', names), opts);
  writeOnce(root, \`\${base}.router.ts\`, renderTemplate('express-router.ts.tmpl', names), opts);

  insertBeforeMarker(
    root,
    'compartments/kettle-express/src/app.ts',
    [
      {
        marker: '// ivy:express-imports',
        snippet: \`import { create\${names.pascal}Router } from './modules/\${names.kebab}/\${names.kebab}.router.js';\\nimport type { \${names.pascal}ServicePort } from './modules/\${names.kebab}/\${names.kebab}.service.js';\`,
      },
      {
        marker: '// ivy:express-deps',
        snippet: \`\${names.camel}Service?: \${names.pascal}ServicePort;\`,
      },
      {
        marker: '// ivy:express-routes',
        snippet: \`if (deps.\${names.camel}Service) {\\n  app.use('/api/\${names.kebab}', create\${names.pascal}Router(deps.\${names.camel}Service));\\n}\`,
      },
    ],
    opts,
  );

  insertBeforeMarker(
    root,
    'compartments/kettle-express/src/index.ts',
    [
      {
        marker: '// ivy:express-index-imports',
        snippet: \`import { \${names.pascal}Service } from './modules/\${names.kebab}/\${names.kebab}.service.js';\`,
      },
      {
        marker: '// ivy:express-index-services',
        snippet: \`const \${names.camel}Service = new \${names.pascal}Service(connection.db);\`,
      },
      {
        marker: '// ivy:express-index-deps',
        snippet: \`\${names.camel}Service,\`,
      },
    ],
    opts,
  );
}
`;
}

function renderModuleGen({ hasNest, hasExpress }) {
  const imports = [
    ...(hasExpress ? ["import { makeKettleExpress } from './kettle-express.mjs';"] : []),
    ...(hasNest ? ["import { makeKettleNest } from './kettle-nest.mjs';"] : []),
  ].join('\n');

  const calls = [
    ...(hasNest ? ['  makeKettleNest(root, kebab, opts);'] : []),
    ...(hasExpress ? ['  makeKettleExpress(root, kebab, opts);'] : []),
  ].join('\n');

  return `import { toNames } from '../lib/fs-utils.mjs';
import { say } from '../lib/ui.mjs';
import { makeCellar } from './cellar.mjs';
${imports}
import { makeLedger } from './ledger.mjs';
import { makeParlorFeature } from './parlor.mjs';

export function makeModule(root, rawName, opts = {}) {
  const { kebab } = toNames(rawName);

  makeLedger(root, kebab, opts);
  makeCellar(root, kebab, opts);
${calls}
  makeParlorFeature(root, kebab, opts);

  console.log('');
  say(
    opts.dryRun
      ? \`Dry run complete for "\${kebab}". No files were touched.\`
      : \`"\${kebab}" has been prepared. Run "pnpm build && pnpm cellar:push" when ready.\`,
  );
}
`;
}

function renderLedgerTmpl() {
  return `import { z } from 'zod';
import {
  createItemResponseSchema,
  createListResponseSchema,
} from '../common.js';

export const {{camel}}Schema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(120),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type {{pascal}}Dto = z.infer<typeof {{camel}}Schema>;

export const create{{pascal}}Schema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
});

export type Create{{pascal}}Input = z.infer<typeof create{{pascal}}Schema>;

export const {{camel}}ListResponseSchema = createListResponseSchema({{camel}}Schema);
export type {{pascal}}ListResponse = z.infer<typeof {{camel}}ListResponseSchema>;

export const {{camel}}ItemResponseSchema = createItemResponseSchema({{camel}}Schema);
export type {{pascal}}ItemResponse = z.infer<typeof {{camel}}ItemResponseSchema>;
`;
}

function renderCellarDrizzleTmpl() {
  return `import { pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

export const {{camel}} = pgTable('{{snake}}', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 120 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export type {{pascal}}Record = typeof {{camel}}.$inferSelect;
export type New{{pascal}}Record = typeof {{camel}}.$inferInsert;
`;
}

function renderCellarPrismaTmpl() {
  return `model {{pascal}} {
  id        String   @id @default(uuid()) @db.Uuid
  name      String   @db.VarChar(120)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  @@map("{{snake}}")
}
`;
}

function renderParlorHooksTmpl() {
  return `import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  {{camel}}ItemResponseSchema,
  {{camel}}ListResponseSchema,
  type Create{{pascal}}Input,
} from '@ivy/ledger';
import { apiFetch } from '@/lib/api-client';
import { useAppStore } from '@/stores/app-store';

export function use{{pascal}}List() {
  const kettleTarget = useAppStore((state) => state.kettleTarget);

  return useQuery({
    queryKey: ['{{kebab}}', kettleTarget],
    queryFn: () =>
      apiFetch('/api/{{kebab}}', { schema: {{camel}}ListResponseSchema }),
  });
}

export function useCreate{{pascal}}() {
  const queryClient = useQueryClient();
  const kettleTarget = useAppStore((state) => state.kettleTarget);

  return useMutation({
    mutationFn: (input: Create{{pascal}}Input) =>
      apiFetch('/api/{{kebab}}', {
        method: 'POST',
        body: JSON.stringify(input),
        schema: {{camel}}ItemResponseSchema,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['{{kebab}}', kettleTarget] });
    },
  });
}
`;
}

function renderParlorStoreTmpl() {
  return `import { create } from 'zustand';

interface {{pascal}}State {
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
}

export const use{{pascal}}Store = create<{{pascal}}State>((set) => ({
  selectedId: null,
  setSelectedId: (selectedId) => set({ selectedId }),
}));
`;
}

function renderNestControllerTmpl() {
  return `import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  create{{pascal}}Schema,
  type Create{{pascal}}Input,
  type {{pascal}}ItemResponse,
  type {{pascal}}ListResponse,
} from '@ivy/ledger';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { {{pascal}}Service } from './{{kebab}}.service';

@Controller('api/{{kebab}}')
export class {{pascal}}Controller {
  constructor(
    @Inject({{pascal}}Service) private readonly service: {{pascal}}Service,
  ) {}

  @Get()
  list(): Promise<{{pascal}}ListResponse> {
    return this.service.list();
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{{pascal}}ItemResponse> {
    return { data: await this.service.findById(id) };
  }

  @Post()
  async create(
    @Body(new ZodValidationPipe(create{{pascal}}Schema)) input: Create{{pascal}}Input,
  ): Promise<{{pascal}}ItemResponse> {
    return { data: await this.service.create(input) };
  }
}
`;
}

function renderNestModuleTmpl() {
  return `import { Module } from '@nestjs/common';
import { {{pascal}}Controller } from './{{kebab}}.controller';
import { {{pascal}}Service } from './{{kebab}}.service';

@Module({
  controllers: [{{pascal}}Controller],
  providers: [{{pascal}}Service],
  exports: [{{pascal}}Service],
})
export class {{pascal}}Module {}
`;
}

function renderNestServiceDrizzleTmpl() {
  return `import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Create{{pascal}}Input, {{pascal}}Dto } from '@ivy/ledger';
import { {{camel}}, desc, eq, type IvyDatabase, type {{pascal}}Record } from '@ivy/cellar';
import { DRIZZLE_DB } from '../../database/database.module';

function toDto(record: {{pascal}}Record): {{pascal}}Dto {
  return {
    id: record.id,
    name: record.name,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

@Injectable()
export class {{pascal}}Service {
  constructor(@Inject(DRIZZLE_DB) private readonly db: IvyDatabase) {}

  async list() {
    const rows = await this.db
      .select()
      .from({{camel}})
      .orderBy(desc({{camel}}.createdAt));
    return { data: rows.map(toDto), meta: { total: rows.length } };
  }

  async findById(id: string) {
    const [row] = await this.db.select().from({{camel}}).where(eq({{camel}}.id, id));
    if (!row) {
      throw new NotFoundException(\`{{pascal}} \${id} not found\`);
    }
    return toDto(row);
  }

  async create(input: Create{{pascal}}Input) {
    const [created] = await this.db
      .insert({{camel}})
      .values({ name: input.name })
      .returning();
    if (!created) {
      throw new Error('Failed to create {{kebab}} record');
    }
    return toDto(created);
  }
}
`;
}

function renderNestServicePrismaTmpl() {
  return `import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Create{{pascal}}Input, {{pascal}}Dto } from '@ivy/ledger';
import type { IvyDatabase } from '@ivy/cellar';
import { PRISMA_DB } from '../../database/database.module';

interface {{pascal}}Row {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

function toDto(record: {{pascal}}Row): {{pascal}}Dto {
  return {
    id: record.id,
    name: record.name,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

@Injectable()
export class {{pascal}}Service {
  constructor(@Inject(PRISMA_DB) private readonly db: IvyDatabase) {}

  async list() {
    const rows = await this.db.{{camel}}.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return { data: rows.map(toDto), meta: { total: rows.length } };
  }

  async findById(id: string) {
    const row = await this.db.{{camel}}.findUnique({ where: { id } });
    if (!row) {
      throw new NotFoundException(\`{{pascal}} \${id} not found\`);
    }
    return toDto(row);
  }

  async create(input: Create{{pascal}}Input) {
    const created = await this.db.{{camel}}.create({
      data: { name: input.name },
    });
    return toDto(created);
  }
}
`;
}

function renderExpressRouterTmpl() {
  return `import { Router } from 'express';
import { create{{pascal}}Schema, type Create{{pascal}}Input } from '@ivy/ledger';
import {
  validateBody,
  validateUuidParam,
} from '../../common/middleware/validate.js';
import type { {{pascal}}ServicePort } from './{{kebab}}.service.js';

export function create{{pascal}}Router(service: {{pascal}}ServicePort): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await service.list());
  });

  router.get('/:id', validateUuidParam('id'), async (req, res) => {
    res.json({ data: await service.findById(String(req.params.id)) });
  });

  router.post('/', validateBody(create{{pascal}}Schema), async (req, res) => {
    const item = await service.create(req.body as Create{{pascal}}Input);
    res.status(201).json({ data: item });
  });

  return router;
}
`;
}

function renderExpressServiceDrizzleTmpl() {
  return `import type { Create{{pascal}}Input, {{pascal}}Dto } from '@ivy/ledger';
import { {{camel}}, desc, eq, type IvyDatabase, type {{pascal}}Record } from '@ivy/cellar';
import { HttpError } from '../../common/errors/http-error.js';

function toDto(record: {{pascal}}Record): {{pascal}}Dto {
  return {
    id: record.id,
    name: record.name,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export interface {{pascal}}ServicePort {
  list(): Promise<{ data: {{pascal}}Dto[]; meta: { total: number } }>;
  findById(id: string): Promise<{{pascal}}Dto>;
  create(input: Create{{pascal}}Input): Promise<{{pascal}}Dto>;
}

export class {{pascal}}Service implements {{pascal}}ServicePort {
  constructor(private readonly db: IvyDatabase) {}

  async list() {
    const rows = await this.db
      .select()
      .from({{camel}})
      .orderBy(desc({{camel}}.createdAt));
    return { data: rows.map(toDto), meta: { total: rows.length } };
  }

  async findById(id: string) {
    const [row] = await this.db.select().from({{camel}}).where(eq({{camel}}.id, id));
    if (!row) {
      throw new HttpError(404, \`{{pascal}} \${id} not found\`, 'NOT_FOUND');
    }
    return toDto(row);
  }

  async create(input: Create{{pascal}}Input) {
    const [created] = await this.db
      .insert({{camel}})
      .values({ name: input.name })
      .returning();
    if (!created) {
      throw new Error('Failed to create {{kebab}} record');
    }
    return toDto(created);
  }
}
`;
}

function renderExpressServicePrismaTmpl() {
  return `import type { Create{{pascal}}Input, {{pascal}}Dto } from '@ivy/ledger';
import type { IvyDatabase } from '@ivy/cellar';
import { HttpError } from '../../common/errors/http-error.js';

interface {{pascal}}Row {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

function toDto(record: {{pascal}}Row): {{pascal}}Dto {
  return {
    id: record.id,
    name: record.name,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export interface {{pascal}}ServicePort {
  list(): Promise<{ data: {{pascal}}Dto[]; meta: { total: number } }>;
  findById(id: string): Promise<{{pascal}}Dto>;
  create(input: Create{{pascal}}Input): Promise<{{pascal}}Dto>;
}

export class {{pascal}}Service implements {{pascal}}ServicePort {
  constructor(private readonly db: IvyDatabase) {}

  async list() {
    const rows = await this.db.{{camel}}.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return { data: rows.map(toDto), meta: { total: rows.length } };
  }

  async findById(id: string) {
    const row = await this.db.{{camel}}.findUnique({ where: { id } });
    if (!row) {
      throw new HttpError(404, \`{{pascal}} \${id} not found\`, 'NOT_FOUND');
    }
    return toDto(row);
  }

  async create(input: Create{{pascal}}Input) {
    const created = await this.db.{{camel}}.create({
      data: { name: input.name },
    });
    return toDto(created);
  }
}
`;
}

function renderStewardTest({ orm, hasNest, hasExpress }) {
  const cellarTmplCheck =
    orm === 'prisma'
      ? `    const rendered = renderTemplate('cellar.prisma.tmpl', toNames('tea-orders'));
    assert.match(rendered, /model TeaOrders/);
    assert.match(rendered, /@@map\\("tea_orders"\\)/);`
      : `    const rendered = renderTemplate('cellar.ts.tmpl', toNames('tea-orders'));
    assert.match(rendered, /pgTable\\('tea_orders'/);`;

  const routeAssertions = [
    ...(hasNest
      ? [
          `    const nestRoutes = collectNestRoutes(root);
    assert.ok(
      nestRoutes.some((r) => r.method === 'GET' && r.path === '/api/users'),
    );`,
        ]
      : []),
    ...(hasExpress
      ? [
          `    const expressRoutes = collectExpressRoutes(root);
    assert.ok(
      expressRoutes.some((r) => r.method === 'POST' && r.path === '/api/users'),
    );`,
        ]
      : []),
  ].join('\n');

  const cellarSeed =
    orm === 'prisma'
      ? `        'belongings/cellar/prisma/schema.prisma': \`// ivy:prisma-models\\n\`,`
      : `        'belongings/cellar/src/schema/index.ts': \`export * from './users';\\n\`,`;

  const kettleSeeds = [
    ...(hasNest
      ? [
          `        'compartments/kettle-nest/src/app.module.ts': \`// ivy:nest-imports\\n@Module({\\n  imports: [\\n    // ivy:nest-modules\\n  ],\\n})\\nexport class AppModule {}\\n\`,`,
        ]
      : []),
    ...(hasExpress
      ? [
          `        'compartments/kettle-express/src/app.ts': \`// ivy:express-imports\\nexport interface AppDependencies {\\n  // ivy:express-deps\\n}\\nexport function createApp(deps: AppDependencies) {\\n  // ivy:express-routes\\n}\\n\`,`,
          `        'compartments/kettle-express/src/index.ts': \`// ivy:express-index-imports\\n// ivy:express-index-services\\nconst app = createApp({\\n  // ivy:express-index-deps\\n});\\n\`,`,
        ]
      : []),
  ].join('\n');

  const cellarAssert =
    orm === 'prisma'
      ? `      const prismaSchema = fs.readFileSync(
        path.join(tmp, 'belongings/cellar/prisma/schema.prisma'),
        'utf8',
      );
      assert.match(prismaSchema, /model TeaBlend/);`
      : `      assert.ok(
        fs.existsSync(
          path.join(tmp, 'belongings/cellar/src/schema/tea-blend.ts'),
        ),
      );`;

  const kettleAsserts = [
    ...(hasNest
      ? [
          `      assert.ok(
        fs.existsSync(
          path.join(
            tmp,
            'compartments/kettle-nest/src/modules/tea-blend/tea-blend.module.ts',
          ),
        ),
      );
      const appModule = fs.readFileSync(
        path.join(tmp, 'compartments/kettle-nest/src/app.module.ts'),
        'utf8',
      );
      assert.match(appModule, /TeaBlendModule/);`,
        ]
      : []),
    ...(hasExpress
      ? [
          `      assert.ok(
        fs.existsSync(
          path.join(
            tmp,
            'compartments/kettle-express/src/modules/tea-blend/tea-blend.router.ts',
          ),
        ),
      );
      const expressApp = fs.readFileSync(
        path.join(tmp, 'compartments/kettle-express/src/app.ts'),
        'utf8',
      );
      assert.match(expressApp, /createTeaBlendRouter/);`,
        ]
      : []),
  ].join('\n');

  return `import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { collectExpressRoutes, collectNestRoutes } from './commands/routes.mjs';
import { makeModule } from './generators/module.mjs';
import { toNames } from './lib/fs-utils.mjs';
import { renderTemplate } from './lib/template.mjs';
import { findCommand } from './registry.mjs';

describe('Ivy Steward CLI', () => {
  it('converts kebab-case names consistently', () => {
    assert.deepEqual(toNames('tea-orders'), {
      kebab: 'tea-orders',
      pascal: 'TeaOrders',
      camel: 'teaOrders',
      snake: 'tea_orders',
    });
  });

  it('renders templates and resolves command aliases from registry', () => {
${cellarTmplCheck}
    assert.equal(findCommand('make:contract')?.name, 'make:ledger');
    assert.equal(findCommand('db:push')?.name, 'cellar:push');
  });

  it('collects routes from active Kettle compartment(s)', () => {
    const root = process.cwd();
${routeAssertions}
  });

  it('scaffolds and auto-wires a module across belongings and compartments', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ivy-steward-test-'));
    try {
      const seedFiles = {
        'belongings/ledger/src/index.ts': \`export * from './common.js';\\n\`,
${cellarSeed}
${kettleSeeds}
      };

      for (const [rel, content] of Object.entries(seedFiles)) {
        const full = path.join(tmp, rel);
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, content, 'utf8');
      }

      makeModule(tmp, 'tea-blend');

      assert.ok(
        fs.existsSync(
          path.join(tmp, 'belongings/ledger/src/modules/tea-blend.ts'),
        ),
      );
${cellarAssert}
${kettleAsserts}
      assert.ok(
        fs.existsSync(
          path.join(
            tmp,
            'compartments/parlor/src/features/tea-blend/api/use-tea-blend.ts',
          ),
        ),
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
`;
}
