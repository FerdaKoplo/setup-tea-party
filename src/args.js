/** Supported Tea Party project starters. */
export const STARTERS = ['solaire', 'ivy'];

/** Valid UI styling themes supported by solaire-core Classnames. */
export const THEMES = ['tea', 'tailwind', 'css'];

/** Valid frontend frameworks ("Parlors") supported by Ivy. */
export const PARLORS = ['react', 'vue', 'svelte', 'all'];

/** Valid backend frameworks ("Kettles") supported by Ivy. */
export const KETTLES = ['nest', 'express', 'both'];

/** Valid database ORMs ("Cellar") supported by Ivy. */
export const ORMS = ['drizzle', 'prisma'];

export const DEFAULT_STARTER = 'solaire';
export const DEFAULT_PROJECT_NAME = 'my-tea-party';
export const DEFAULT_IVY_PROJECT_NAME = 'my-ivy-app';
export const DEFAULT_THEME = 'tea';
export const DEFAULT_SOLAIRE_VERSION = '1.4.1';
export const DEFAULT_PARLOR = 'react';
export const DEFAULT_KETTLE = 'nest';
export const DEFAULT_ORM = 'drizzle';

const JAVA_KEYWORDS = new Set([
  'abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char',
  'class', 'const', 'continue', 'default', 'do', 'double', 'else', 'enum',
  'extends', 'final', 'finally', 'float', 'for', 'goto', 'if', 'implements',
  'import', 'instanceof', 'int', 'interface', 'long', 'native', 'new',
  'package', 'private', 'protected', 'public', 'return', 'short', 'static',
  'strictfp', 'super', 'switch', 'synchronized', 'this', 'throw', 'throws',
  'transient', 'try', 'void', 'volatile', 'while', '_',
]);

const PACKAGE_SEGMENT_RE = /^[a-z_][a-z0-9_]*$/;

/**
 * Parse CLI arguments into an options object.
 * Supports:
 *   setup-tea-party [solaire|ivy] [project-name] [options]
 * Throws an Error on invalid flags, conflicting options, or missing option values.
 */
export function parseArgs(argv) {
  const opts = {
    starter: null,
    targetDir: null,
    // Solaire options
    packageName: null,
    theme: null,
    solaireVersion: DEFAULT_SOLAIRE_VERSION,
    // Ivy options
    parlor: null,
    kettle: null,
    orm: null,
    // Shared options
    yes: false,
    force: false,
    help: false,
    version: false,
  };

  let solaireVersionSet = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '-v' || arg === '--version') {
      opts.version = true;
    } else if (arg === '-y' || arg === '--yes') {
      opts.yes = true;
    } else if (arg === '-f' || arg === '--force') {
      opts.force = true;
    } else if (arg === '-s' || arg === '--starter' || arg === '--template') {
      opts.starter = requireValue(argv, ++i, arg);
    } else if (arg.startsWith('--starter=')) {
      opts.starter = arg.slice('--starter='.length);
    } else if (arg.startsWith('--template=')) {
      opts.starter = arg.slice('--template='.length);
    } else if (arg === '-p' || arg === '--package') {
      opts.packageName = requireValue(argv, ++i, arg);
    } else if (arg.startsWith('--package=')) {
      opts.packageName = arg.slice('--package='.length);
    } else if (arg === '-t' || arg === '--theme') {
      opts.theme = requireValue(argv, ++i, arg);
    } else if (arg.startsWith('--theme=')) {
      opts.theme = arg.slice('--theme='.length);
    } else if (arg === '--solaire-version') {
      opts.solaireVersion = requireValue(argv, ++i, arg);
      solaireVersionSet = true;
    } else if (arg.startsWith('--solaire-version=')) {
      opts.solaireVersion = arg.slice('--solaire-version='.length);
      solaireVersionSet = true;
    } else if (arg === '--parlor' || arg === '--frontend') {
      opts.parlor = requireValue(argv, ++i, arg);
    } else if (arg.startsWith('--parlor=')) {
      opts.parlor = arg.slice('--parlor='.length);
    } else if (arg.startsWith('--frontend=')) {
      opts.parlor = arg.slice('--frontend='.length);
    } else if (arg === '-k' || arg === '--kettle' || arg === '--backend') {
      opts.kettle = requireValue(argv, ++i, arg);
    } else if (arg.startsWith('--kettle=')) {
      opts.kettle = arg.slice('--kettle='.length);
    } else if (arg.startsWith('--backend=')) {
      opts.kettle = arg.slice('--backend='.length);
    } else if (arg === '-o' || arg === '--orm' || arg === '--cellar') {
      opts.orm = requireValue(argv, ++i, arg);
    } else if (arg.startsWith('--orm=')) {
      opts.orm = arg.slice('--orm='.length);
    } else if (arg.startsWith('--cellar=')) {
      opts.orm = arg.slice('--cellar='.length);
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else if (opts.starter === null && opts.targetDir === null && STARTERS.includes(arg)) {
      opts.starter = arg;
    } else if (opts.targetDir === null) {
      opts.targetDir = arg;
    } else {
      throw new Error(`Unexpected extra argument: ${arg}`);
    }
  }

  if (opts.starter !== null && !STARTERS.includes(opts.starter)) {
    throw new Error(
      `Invalid starter "${opts.starter}". Expected one of: ${STARTERS.join(', ')}`
    );
  }
  if (opts.theme !== null && !THEMES.includes(opts.theme)) {
    throw new Error(`Invalid theme "${opts.theme}". Expected one of: ${THEMES.join(', ')}`);
  }
  if (opts.parlor !== null && !PARLORS.includes(opts.parlor)) {
    throw new Error(`Invalid parlor "${opts.parlor}". Expected one of: ${PARLORS.join(', ')}`);
  }
  if (opts.kettle !== null && !KETTLES.includes(opts.kettle)) {
    throw new Error(`Invalid kettle "${opts.kettle}". Expected one of: ${KETTLES.join(', ')}`);
  }
  if (opts.orm !== null && !ORMS.includes(opts.orm)) {
    throw new Error(`Invalid orm "${opts.orm}". Expected one of: ${ORMS.join(', ')}`);
  }
  if (opts.packageName !== null) {
    validatePackageName(opts.packageName);
  }

  const hasSolaireFlags =
    opts.packageName !== null || opts.theme !== null || solaireVersionSet;
  const hasIvyFlags = opts.parlor !== null || opts.kettle !== null || opts.orm !== null;

  if (hasSolaireFlags && hasIvyFlags) {
    throw new Error(
      'Cannot mix Solaire options (--package, --theme, --solaire-version) with Ivy options (--parlor, --kettle, --orm).'
    );
  }

  if (opts.starter === null) {
    if (hasIvyFlags) {
      opts.starter = 'ivy';
    } else if (hasSolaireFlags) {
      opts.starter = 'solaire';
    }
  } else if (opts.starter === 'ivy' && hasSolaireFlags) {
    throw new Error(
      'Options --package, --theme, and --solaire-version are only supported for the "solaire" starter.'
    );
  } else if (opts.starter === 'solaire' && hasIvyFlags) {
    throw new Error(
      'Options --parlor, --kettle, and --orm are only supported for the "ivy" starter.'
    );
  }

  return opts;
}

function requireValue(argv, index, flag) {
  if (index >= argv.length || argv[index].startsWith('-')) {
    throw new Error(`Missing value for ${flag}`);
  }
  return argv[index];
}

/** Validate a Java package name (e.g. "com.example.myapp"). */
export function validatePackageName(pkg) {
  if (!pkg || typeof pkg !== 'string') {
    throw new Error('Java package name cannot be empty.');
  }
  const segments = pkg.split('.');
  for (const seg of segments) {
    if (!PACKAGE_SEGMENT_RE.test(seg) || JAVA_KEYWORDS.has(seg)) {
      throw new Error(
        `Invalid Java package segment "${seg}" in "${pkg}". Use lowercase identifiers (e.g. com.example.teaparty).`
      );
    }
  }
  return pkg;
}

/** Derive a valid Java base package name from a project directory name. */
export function toDefaultPackage(projectName) {
  const cleaned = String(projectName || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  let leaf = cleaned || 'teaparty';
  if (/^[0-9]/.test(leaf) || JAVA_KEYWORDS.has(leaf)) {
    leaf = `app${leaf}`;
  }
  return `com.example.${leaf}`;
}

/** Derive a valid kebab-case npm package / container slug from a project directory name. */
export function toSlug(projectName, fallback = 'ivy-app') {
  const slug = String(projectName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || fallback;
}

/** Derive a human-readable app title from a project directory name. */
export function toAppTitle(projectName) {
  const words = String(projectName || 'Tea Party')
    .trim()
    .split(/[-_\s]+/)
    .filter(Boolean);
  if (words.length === 0) return 'Tea Party';
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}
