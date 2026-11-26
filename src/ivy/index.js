import { renderIvyBelongings } from './belongings.js';
import { renderIvyKettleExpress } from './kettle-express.js';
import { renderIvyKettleNest } from './kettle-nest.js';
import { renderIvyParlor } from './parlor.js';
import { renderIvyRoot } from './root.js';
import { renderIvySteward } from './steward.js';

/**
 * Generate all text files for a scaffolded Ivy modular monolith workspace.
 * Returns a map of relative file path -> UTF-8 string contents.
 */
export function renderIvyTemplates({ projectName, kettle, orm }) {
  const hasNest = kettle === 'nest' || kettle === 'both';
  const hasExpress = kettle === 'express' || kettle === 'both';
  const ctx = { projectName, kettle, orm, hasNest, hasExpress };

  return {
    ...renderIvyRoot(ctx),
    ...renderIvyBelongings(ctx),
    ...(hasNest ? renderIvyKettleNest(ctx) : {}),
    ...(hasExpress ? renderIvyKettleExpress(ctx) : {}),
    ...renderIvyParlor(ctx),
    ...renderIvySteward(ctx),
  };
}
