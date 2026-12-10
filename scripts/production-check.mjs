import { readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const bundles = readdirSync('dist/assets').filter(name => name.endsWith('.js'));
assert.ok(bundles.length, 'Production bundle is missing');
for (const file of bundles) {
  const code = readFileSync(`dist/assets/${file}`, 'utf8');
  assert.ok(!code.includes('__wildtime'), 'Dev hooks leaked into production');
}
console.log('Production bundle excludes all test hooks.');
