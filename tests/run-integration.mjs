import { spawnSync } from 'node:child_process';

const run = (command, args) => spawnSync(command, args, { stdio: 'inherit' }).status ?? 1;
const compose = (...args) => run('docker', ['compose', '-f', 'compose.test.yaml', ...args]);

let status = compose('up', '--detach', '--wait');
if (status === 0) {
  status = run('pnpm', [
    'exec',
    'vitest',
    'run',
    '--project',
    'integration',
    ...process.argv.slice(2),
  ]);
}
compose('down');
process.exit(status);
