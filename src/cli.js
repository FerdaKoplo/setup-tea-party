import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { stdout } from 'node:process';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_KETTLE,
  DEFAULT_ORM,
  DEFAULT_PARLOR,
  DEFAULT_SOLAIRE_VERSION,
  DEFAULT_STARTER,
  DEFAULT_THEME,
  KETTLES,
  ORMS,
  PARLORS,
  STARTERS,
  THEMES,
  parseArgs,
} from './args.js';
import { resolveConfig } from './prompts.js';
import { scaffoldProject } from './scaffold.js';
import { c, printBanner } from './ui.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PARLOR_SUMMARY = {
  react: 'parlor-react — React 19 + Vite + Tailwind v4 + shadcn/ui (:5173)',
  vue: 'parlor-vue — Vue 3 + Vite + Tailwind v4 + shadcn-vue (:5174)',
  svelte: 'parlor-svelte — Svelte 5 + Vite + Tailwind v4 + shadcn-svelte (:5175)',
  all: 'parlor-react (:5173) + parlor-vue (:5174) + parlor-svelte (:5175)',
};

/** Print CLI usage help. */
export function formatHelp() {
  return `Usage: setup-tea-party [solaire|ivy] [project-name] [options]

Scaffold a Tea Party project — choose between Solaire (Java + TeaVM) or
Ivy (TypeScript modular monolith).

General options:
  -s, --starter <name>       Starter to scaffold: ${STARTERS.join(' | ')} (default: ${DEFAULT_STARTER})
  -y, --yes                  Skip prompts and use defaults
  -f, --force                Allow writing into a non-empty directory
  -h, --help                 Show this help message
  -v, --version              Show CLI version

Solaire options (Java + TeaVM + Vite):
  -p, --package <pkg>        Java base package (e.g. com.example.teaparty)
  -t, --theme <theme>        UI theme preset: ${THEMES.join(' | ')} (default: ${DEFAULT_THEME})
      --solaire-version <v>  solaire-core Maven version (default: ${DEFAULT_SOLAIRE_VERSION})

Ivy options (TypeScript modular monolith):
      --parlor <frontend>    Frontend framework: ${PARLORS.join(' | ')} (default: ${DEFAULT_PARLOR})
  -k, --kettle <backend>     Backend framework: ${KETTLES.join(' | ')} (default: ${DEFAULT_KETTLE})
  -o, --orm <orm>            Cellar ORM: ${ORMS.join(' | ')} (default: ${DEFAULT_ORM})
`;
}

async function readCliVersion() {
  const pkgRaw = await readFile(path.resolve(__dirname, '../package.json'), 'utf8');
  return JSON.parse(pkgRaw).version;
}

/** Run the setup-tea-party CLI. Returns an integer exit code. */
export async function run(argv) {
  const opts = parseArgs(argv);

  if (opts.help) {
    console.log(formatHelp());
    return 0;
  }

  const version = await readCliVersion();

  if (opts.version) {
    console.log(version);
    return 0;
  }

  if (stdout.isTTY && !opts.yes) {
    printBanner(version);
  }

  const config = await resolveConfig(opts, {
    basenameOfCwd: path.basename(process.cwd()),
  });

  const result = await scaffoldProject(config);
  const cdHint = config.targetDir === '.' ? '' : `    ${c.cyan(`cd ${config.targetDir}`)}\n`;

  console.log('');
  if (config.starter === 'ivy') {
    const parlorLabel = PARLOR_SUMMARY[config.parlor ?? DEFAULT_PARLOR];
    const kettleLabel =
      config.kettle === 'both'
        ? 'kettle-nest (:3001) + kettle-express (:3002)'
        : config.kettle === 'nest'
          ? 'kettle-nest (:3001)'
          : 'kettle-express (:3002)';
    const ormLabel =
      config.orm === 'prisma' ? 'Prisma ORM + PostgreSQL' : 'Drizzle ORM + PostgreSQL';

    console.log(`  ${c.sage('◆')} ${c.bold('Ivy workspace ready!')} ${c.dim(result.targetDir)}`);
    console.log(`    ${c.dim('parlor')}   ${parlorLabel}`);
    console.log(`    ${c.dim('kettle')}   ${kettleLabel}`);
    console.log(`    ${c.dim('cellar')}   ${ormLabel}`);
    console.log(`    ${c.dim('palette')}  @ivy/palette (shared Tailwind v4 OKLCH tokens)`);
    console.log('');
    console.log(`  ${c.bold('Next steps:')}`);
    process.stdout.write(cdHint);
    console.log(`    ${c.cyan('cp .env.example .env')}`);
    console.log(`    ${c.cyan('pnpm install')}`);
    console.log(`    ${c.cyan('docker compose up -d')}`);
    console.log(`    ${c.cyan('pnpm build && pnpm cellar:push')}`);
    console.log(`    ${c.cyan('pnpm ivy serve')}`);
  } else {
    console.log(`  ${c.sage('✔')} ${c.bold('Tea Party ready!')} ${c.dim(result.targetDir)}`);
    console.log(`    ${c.dim('package')}  ${config.packageName}`);
    console.log(`    ${c.dim('theme')}    ${config.theme}`);
    console.log(`    ${c.dim('core')}     io.github.ferdakoplo:solaire-core:${config.solaireVersion}`);
    console.log('');
    console.log(`  ${c.bold('Next steps:')}`);
    process.stdout.write(cdHint);
    console.log(`    ${c.cyan('npm install')}`);
    console.log(`    ${c.cyan('npm run tea-party')}`);
  }
  console.log('');
  return 0;
}
