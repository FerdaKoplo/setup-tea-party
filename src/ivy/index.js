import { renderIvyBelongings } from './belongings.js';
import { renderIvyKettleExpress } from './kettle-express.js';
import { renderIvyKettleNest } from './kettle-nest.js';
import { renderIvyParlorReact } from './parlor.js';
import { renderIvyParlorSvelte } from './parlor-svelte.js';
import { renderIvyParlorVue } from './parlor-vue.js';
import { renderIvyRoot } from './root.js';
import { renderIvySteward } from './steward.js';

/**
 * Generate all text files for a scaffolded Ivy modular monolith workspace.
 * Returns a map of relative file path -> UTF-8 string contents.
 */
export function renderIvyTemplates({ projectName, parlor = 'react', kettle, orm }) {
  const hasReact = parlor === 'react' || parlor === 'all';
  const hasVue = parlor === 'vue' || parlor === 'all';
  const hasSvelte = parlor === 'svelte' || parlor === 'all';
  const hasNest = kettle === 'nest' || kettle === 'both';
  const hasExpress = kettle === 'express' || kettle === 'both';

  const corsOrigins = [
    ...(hasReact ? ['http://localhost:5173'] : []),
    ...(hasVue ? ['http://localhost:5174'] : []),
    ...(hasSvelte ? ['http://localhost:5175'] : []),
  ].join(',');

  const ctx = {
    projectName,
    parlor,
    kettle,
    orm,
    hasReact,
    hasVue,
    hasSvelte,
    hasNest,
    hasExpress,
    corsOrigins,
  };

  return {
    ...renderIvyRoot(ctx),
    ...renderIvyBelongings(ctx),
    ...(hasNest ? renderIvyKettleNest(ctx) : {}),
    ...(hasExpress ? renderIvyKettleExpress(ctx) : {}),
    ...(hasReact ? renderIvyParlorReact(ctx) : {}),
    ...(hasVue ? renderIvyParlorVue(ctx) : {}),
    ...(hasSvelte ? renderIvyParlorSvelte(ctx) : {}),
    ...renderIvySteward(ctx),
  };
}
