import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { access, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import {
  KETTLES,
  ORMS,
  PARLORS,
  parseArgs,
  toAppTitle,
  toDefaultPackage,
  toSlug,
  validatePackageName,
} from '../src/args.js';
import { handleMenuKey } from '../src/prompts.js';
import { scaffoldProject } from '../src/scaffold.js';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIN_PATH = path.resolve(__dirname, '../bin/setup-tea-party.js');

const tempDirs = [];

async function makeTempDir() {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'setup-tea-party-test-'));
  tempDirs.push(dir);
  return dir;
}

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    await rm(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe('args parsing and naming helpers', () => {
  it('parses solaire flags and positional target (backwards-compatible)', () => {
    const opts = parseArgs(['my-app', '-p', 'io.example.app', '-t', 'tailwind', '-y']);
    assert.equal(opts.starter, 'solaire');
    assert.equal(opts.targetDir, 'my-app');
    assert.equal(opts.packageName, 'io.example.app');
    assert.equal(opts.theme, 'tailwind');
    assert.equal(opts.yes, true);
  });

  it('parses ivy positional starter, target dir, parlor, kettle, and orm flags', () => {
    const opts = parseArgs([
      'ivy',
      'tea-house',
      '--parlor',
      'vue',
      '-k',
      'express',
      '-o',
      'prisma',
      '-y',
    ]);
    assert.equal(opts.starter, 'ivy');
    assert.equal(opts.targetDir, 'tea-house');
    assert.equal(opts.parlor, 'vue');
    assert.equal(opts.kettle, 'express');
    assert.equal(opts.orm, 'prisma');
    assert.equal(opts.yes, true);
  });

  it('infers ivy starter when --parlor, --kettle, or --orm is passed without explicit starter', () => {
    const opts = parseArgs(['my-monolith', '--frontend=svelte', '--orm=prisma', '--kettle=both']);
    assert.equal(opts.starter, 'ivy');
    assert.equal(opts.targetDir, 'my-monolith');
    assert.equal(opts.parlor, 'svelte');
    assert.equal(opts.kettle, 'both');
    assert.equal(opts.orm, 'prisma');
  });

  it('treats directory named "ivy" as targetDir when --starter is explicit', () => {
    const opts = parseArgs(['--starter', 'ivy', 'ivy', '-y']);
    assert.equal(opts.starter, 'ivy');
    assert.equal(opts.targetDir, 'ivy');
  });

  it('rejects invalid options and mixed solaire/ivy flags', () => {
    assert.throws(() => parseArgs(['--starter', 'mocha']), /Invalid starter/);
    assert.throws(() => parseArgs(['--theme', 'neon']), /Invalid theme/);
    assert.throws(() => parseArgs(['--parlor', 'angular']), /Invalid parlor/);
    assert.throws(() => parseArgs(['--kettle', 'fastify']), /Invalid kettle/);
    assert.throws(() => parseArgs(['--orm', 'typeorm']), /Invalid orm/);
    assert.throws(() => parseArgs(['--package', 'com.Example.App']), /Invalid Java package/);
    assert.throws(() => validatePackageName('com.class.app'), /Invalid Java package/);
    assert.throws(() => parseArgs(['--bogus']), /Unknown option/);
    assert.throws(
      () => parseArgs(['ivy', 'app', '--theme', 'tea']),
      /only supported for the "solaire" starter/
    );
    assert.throws(
      () => parseArgs(['solaire', 'app', '--parlor', 'vue']),
      /only supported for the "ivy" starter/
    );
    assert.throws(
      () => parseArgs(['solaire', 'app', '--orm', 'prisma']),
      /only supported for the "ivy" starter/
    );
    assert.throws(
      () => parseArgs(['app', '--theme', 'tea', '--orm', 'drizzle']),
      /Cannot mix Solaire options/
    );
  });

  it('derives valid default package, slug, and title', () => {
    assert.equal(toDefaultPackage('my-tea-party'), 'com.example.myteaparty');
    assert.equal(toDefaultPackage('123-app'), 'com.example.app123app');
    assert.equal(toDefaultPackage('class'), 'com.example.appclass');
    assert.equal(toSlug('My Ivy_App!'), 'my-ivy-app');
    assert.equal(toAppTitle('my-tea_party'), 'My Tea Party');
  });
});

describe('scaffoldProject (solaire)', () => {
  it('scaffolds tea theme project with Gradle wrapper and Tailwind config', async () => {
    const tmp = await makeTempDir();
    const targetDir = path.join(tmp, 'garden-ui');

    await scaffoldProject({
      targetDir,
      projectName: 'garden-ui',
      packageName: 'io.github.test.garden',
      theme: 'tea',
      solaireVersion: '1.4.1',
      force: false,
    });

    const buildGradle = await readFile(path.join(targetDir, 'build.gradle'), 'utf8');
    assert.match(buildGradle, /io\.github\.ferdakoplo:solaire-core:1\.4\.1/);
    assert.match(buildGradle, /mainClass = 'io\.github\.test\.garden\.Main'/);
    assert.match(buildGradle, /JSModuleType\.ES2015/);

    const mainJava = await readFile(
      path.join(targetDir, 'src/main/java/io/github/test/garden/Main.java'),
      'utf8'
    );
    assert.match(mainJava, /Classnames\.use\(Classnames\.tea\(\)\)/);

    const styleCss = await readFile(path.join(targetDir, 'src/main/web/style.css'), 'utf8');
    assert.match(styleCss, /@import "tailwindcss";/);
    assert.match(styleCss, /@source "\.\.\/\.\.\/\.\.\/build\/generated\/teavm\/js\/classes\.js";/);

    const gradlewStat = await stat(path.join(targetDir, 'gradlew'));
    assert.notEqual(gradlewStat.mode & 0o111, 0);

    const snippets = JSON.parse(
      await readFile(path.join(targetDir, '.vscode/solaire.code-snippets'), 'utf8')
    );
    assert.equal(snippets['solaire: useState'].prefix, 'jstate');
  });

  it('scaffolds css theme without Tailwind dependencies', async () => {
    const tmp = await makeTempDir();
    const targetDir = path.join(tmp, 'plain-app');

    await scaffoldProject({
      targetDir,
      projectName: 'plain-app',
      packageName: 'com.example.plain',
      theme: 'css',
      solaireVersion: '1.4.1',
      force: false,
    });

    const pkg = JSON.parse(await readFile(path.join(targetDir, 'package.json'), 'utf8'));
    assert.ok(pkg.dependencies.vite);
    assert.equal(pkg.dependencies['@tailwindcss/vite'], undefined);
    assert.equal(pkg.devDependencies, undefined);

    const styleCss = await readFile(path.join(targetDir, 'src/main/web/style.css'), 'utf8');
    assert.match(styleCss, /\.app-shell/);
  });

  it('refuses non-empty directory without --force', async () => {
    const tmp = await makeTempDir();
    await writeFile(path.join(tmp, 'existing.txt'), 'keep me', 'utf8');

    await assert.rejects(
      () =>
        scaffoldProject({
          targetDir: tmp,
          projectName: 'existing',
          packageName: 'com.example.existing',
          theme: 'tea',
          solaireVersion: '1.4.1',
          force: false,
        }),
      /not empty/
    );
  });
});

describe('scaffoldProject (ivy)', () => {
  for (const parlor of PARLORS) {
    for (const kettle of KETTLES) {
      for (const orm of ORMS) {
        it(`scaffolds valid Ivy workspace for parlor=${parlor}, kettle=${kettle}, orm=${orm} and passes Steward tests`, async () => {
          const tmp = await makeTempDir();
          const targetDir = path.join(tmp, `ivy-${parlor}-${kettle}-${orm}`);

          await scaffoldProject({
            starter: 'ivy',
            targetDir,
            projectName: `ivy-${parlor}-${kettle}-${orm}`,
            parlor,
            kettle,
            orm,
            force: false,
          });

          const hasReact = parlor === 'react' || parlor === 'all';
          const hasVue = parlor === 'vue' || parlor === 'all';
          const hasSvelte = parlor === 'svelte' || parlor === 'all';
          const hasNest = kettle === 'nest' || kettle === 'both';
          const hasExpress = kettle === 'express' || kettle === 'both';

          // Shared @ivy/palette belonging always present
          assert.equal(await exists(path.join(targetDir, 'belongings/palette/theme.css')), true);
          assert.equal(await exists(path.join(targetDir, 'belongings/palette/package.json')), true);

          // Parlors match chosen frontend
          assert.equal(
            await exists(path.join(targetDir, 'compartments/parlor-react/package.json')),
            hasReact
          );
          assert.equal(
            await exists(path.join(targetDir, 'compartments/parlor-vue/package.json')),
            hasVue
          );
          assert.equal(
            await exists(path.join(targetDir, 'compartments/parlor-svelte/package.json')),
            hasSvelte
          );

          // Kettles match chosen backend
          assert.equal(
            await exists(path.join(targetDir, 'compartments/kettle-nest/package.json')),
            hasNest
          );
          assert.equal(
            await exists(path.join(targetDir, 'compartments/kettle-express/package.json')),
            hasExpress
          );

          // Cellar matches chosen ORM
          const cellarPkg = JSON.parse(
            await readFile(path.join(targetDir, 'belongings/cellar/package.json'), 'utf8')
          );
          if (orm === 'prisma') {
            assert.ok(cellarPkg.dependencies['@prisma/client']);
            assert.ok(cellarPkg.devDependencies.prisma);
            assert.equal(
              await exists(path.join(targetDir, 'belongings/cellar/prisma/schema.prisma')),
              true
            );
            assert.equal(
              await exists(path.join(targetDir, 'belongings/cellar/drizzle.config.ts')),
              false
            );
          } else {
            assert.ok(cellarPkg.dependencies['drizzle-orm']);
            assert.ok(cellarPkg.devDependencies['drizzle-kit']);
            assert.equal(
              await exists(path.join(targetDir, 'belongings/cellar/drizzle.config.ts')),
              true
            );
            assert.equal(
              await exists(path.join(targetDir, 'belongings/cellar/prisma/schema.prisma')),
              false
            );
          }

          // Steward CLI is executable and passes its own unit tests (including select + full-CRUD make:module)
          const stewardStat = await stat(path.join(targetDir, 'steward/index.mjs'));
          assert.notEqual(stewardStat.mode & 0o111, 0);

          const childEnv = { ...process.env };
          delete childEnv.NODE_TEST_CONTEXT;
          const { stdout: testOut } = await execFileAsync(
            process.execPath,
            ['--test', '--test-reporter=spec', 'steward/ivy.test.mjs'],
            { cwd: targetDir, env: childEnv }
          );
          assert.match(testOut, /pass 5/);

          // Steward `about` and `routes` run cleanly
          const { stdout: aboutOut } = await execFileAsync(
            process.execPath,
            ['steward/index.mjs', 'about'],
            { cwd: targetDir }
          );
          assert.match(aboutOut, orm === 'prisma' ? /Prisma ORM/ : /Drizzle ORM/);
          assert.match(aboutOut, /@ivy\/palette/);

          const { stdout: routesOut } = await execFileAsync(
            process.execPath,
            ['steward/index.mjs', 'routes'],
            { cwd: targetDir }
          );
          assert.match(routesOut, /\/api\/users/);
        });
      }
    }
  }
});

describe('CLI entrypoint', () => {
  it('prints version 1.3.0 with --version', async () => {
    const { stdout } = await execFileAsync(process.execPath, [BIN_PATH, '--version']);
    assert.equal(stdout.trim(), '1.3.0');
  });

  it('prints help describing Solaire and Ivy (parlor, kettle, orm)', async () => {
    const { stdout } = await execFileAsync(process.execPath, [BIN_PATH, '--help']);
    assert.match(stdout, /solaire \| ivy/);
    assert.match(stdout, /--parlor/);
    assert.match(stdout, /react \| vue \| svelte \| all/);
    assert.match(stdout, /--kettle/);
    assert.match(stdout, /--orm/);
  });

  it('runs end-to-end for Solaire with --yes', async () => {
    const tmp = await makeTempDir();
    const target = path.join(tmp, 'tea-demo');

    const { stdout } = await execFileAsync(process.execPath, [BIN_PATH, target, '--yes']);
    assert.match(stdout, /Tea Party ready!/);
    assert.match(stdout, /npm run tea-party/);

    const settings = await readFile(path.join(target, 'settings.gradle'), 'utf8');
    assert.match(settings, /rootProject\.name = 'tea-demo'/);
    const buildGradle = await readFile(path.join(target, 'build.gradle'), 'utf8');
    assert.match(buildGradle, /io\.github\.ferdakoplo:solaire-core:1\.4\.1/);
  });

  it('runs end-to-end for Ivy (vue + express + prisma) with --yes', async () => {
    const tmp = await makeTempDir();
    const target = path.join(tmp, 'my-ivy-shop');

    const { stdout } = await execFileAsync(process.execPath, [
      BIN_PATH,
      'ivy',
      target,
      '--parlor',
      'vue',
      '--kettle',
      'express',
      '--orm',
      'prisma',
      '--yes',
    ]);
    assert.match(stdout, /Ivy workspace ready!/);
    assert.match(stdout, /parlor-vue/);
    assert.match(stdout, /kettle-express/);
    assert.match(stdout, /Prisma ORM/);
    assert.match(stdout, /pnpm ivy serve/);

    const rootPkg = JSON.parse(await readFile(path.join(target, 'package.json'), 'utf8'));
    assert.equal(rootPkg.name, 'my-ivy-shop');
    assert.ok(rootPkg.scripts['dev:express']);
    assert.ok(rootPkg.scripts['dev:vue']);
    assert.equal(rootPkg.scripts['dev:nest'], undefined);
    assert.equal(rootPkg.scripts['dev:react'], undefined);

    const envExample = await readFile(path.join(target, '.env.example'), 'utf8');
    assert.match(envExample, /CORS_ORIGIN=http:\/\/localhost:5174/);
  });

  it('runs end-to-end for Ivy (all parlors + both kettles + drizzle) with --yes', async () => {
    const tmp = await makeTempDir();
    const target = path.join(tmp, 'full-house');

    const { stdout } = await execFileAsync(process.execPath, [
      BIN_PATH,
      'ivy',
      target,
      '--parlor',
      'all',
      '--kettle',
      'both',
      '--orm',
      'drizzle',
      '--yes',
    ]);
    assert.match(stdout, /parlor-react.*parlor-vue.*parlor-svelte/);
    assert.match(stdout, /kettle-nest.*kettle-express/);

    const envExample = await readFile(path.join(target, '.env.example'), 'utf8');
    assert.match(
      envExample,
      /CORS_ORIGIN=http:\/\/localhost:5173,http:\/\/localhost:5174,http:\/\/localhost:5175/
    );
  });
});

describe('handleMenuKey', () => {
  it('moves up/down with wrap-around and handles vim/number/submit/cancel keys', () => {
    assert.deepEqual(handleMenuKey(0, { name: 'up' }, 3), { index: 2, submit: false, cancel: false });
    assert.deepEqual(handleMenuKey(2, { name: 'down' }, 3), { index: 0, submit: false, cancel: false });
    assert.deepEqual(handleMenuKey(1, { name: 'k' }, 3), { index: 0, submit: false, cancel: false });
    assert.deepEqual(handleMenuKey(1, { name: 'j' }, 3), { index: 2, submit: false, cancel: false });
    assert.deepEqual(handleMenuKey(0, { sequence: '3' }, 3), { index: 2, submit: false, cancel: false });
    assert.deepEqual(handleMenuKey(1, { name: 'return' }, 3), { index: 1, submit: true, cancel: false });
    assert.deepEqual(handleMenuKey(1, { ctrl: true, name: 'c' }, 3), { index: 1, submit: false, cancel: true });
    assert.deepEqual(handleMenuKey(1, { name: 'escape' }, 3), { index: 1, submit: false, cancel: true });
  });
});
