import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createKnowledge } from '../src/knowledge.js';

const root = join(process.cwd(), 'knowledge');
const files = readdirSync(join(root, 'projects')).filter(name => name.endsWith('.md'));
export const retrieve = createKnowledge([
  readFileSync(join(root, 'profile.md'), 'utf8'),
  ...files.map(file => readFileSync(join(root, 'projects', file), 'utf8')),
]);
