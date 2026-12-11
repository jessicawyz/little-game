import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

mkdirSync('test-results', { recursive: true });
const commands = [
  ['Typecheck & production build', 'npm', ['run', 'build']],
  ['Unit, content, 60-day simulation & balance', 'npm', ['test']],
  ['Bot, visual, 3-minute soak & 15-second headed WebGL performance', 'npm', ['run', 'check:browser']],
  ['Production hook exclusion', 'node', ['scripts/production-check.mjs']],
  ['GitHub Pages production build and browser smoke test', 'npm', ['run', 'check:pages']],
];
const results = [];
for (const [name, command, args] of commands) {
  console.log(`\n━━ ${name} ━━`);
  const start = Date.now();
  const result = spawnSync(command, args, { stdio: 'inherit', env: process.env });
  results.push({ name, passed: result.status === 0, seconds: (Date.now() - start) / 1000 });
  writeFileSync('test-results/check.json', JSON.stringify(results, null, 2));
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log('\nAll Wildtime checks passed.');
