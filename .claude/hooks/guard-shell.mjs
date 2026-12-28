// Blocks commits, pushes, GitHub changes, docker prune, adding the book, and shell writes to .env files.
import { readFileSync } from 'node:fs';

const command = JSON.parse(readFileSync(0, 'utf8')).tool_input?.command ?? '';

// Where a command can begin: line start, or after ; & | ( ` {
const START = String.raw`(?:^|[;&|(\x60{])\s*(?:(?:sudo|env|command|time|then|do)\s+|\w+=\S*\s+)*`;
const GIT = `${START}git(?:\\s+(?:-[Cc]\\s+\\S+|-\\S+))*\\s+`;
const GIT_WRITE = new RegExp(`${GIT}(?:commit|push)\\b`, 'm');
const GIT_ADD = new RegExp(`${GIT}add\\b([^;&|\\n]*)`, 'gm');
const GH_ANY = new RegExp(`${START}gh\\s+([^;&|\\n]*)`, 'gm');
const GH_READ = /^(run\s+(list|view|watch|download)|pr\s+(list|view|checks|diff)|workflow\s+(list|view)|repo\s+view|auth\s+status|--version)\b/;

// Not tied to START, so it also catches the command inside ssh "..."
const DOCKER_PRUNE = /\bdocker\s+(?:\w+\s+)?prune\b/;

const ENV_FILE = String.raw`["']?(?:[^\s"';&|<>]*\/)?\.env(?!\.example\b)(?:\.[\w.-]+)?["']?(?=$|[\s;&|)])`;
const ENV_WRITE = [
  new RegExp(`>\\s*${ENV_FILE}`, 'm'),
  new RegExp(`${START}(?:tee|rm|truncate|sed\\s+(?:-\\S+\\s+)*-i\\S*)\\s[^;&|\\n]*?${ENV_FILE}`, 'm'),
  new RegExp(`${START}(?:cp|mv)\\s[^;&|\\n]*\\s${ENV_FILE}\\s*(?:$|[;&|)])`, 'm'),
];

const block = (reason) => {
  console.error(`Blocked by project rule: ${reason}`);
  process.exit(2);
};

if (GIT_WRITE.test(command)) block('only the owner commits and pushes. Say what is ready instead.');
for (const [, args] of command.matchAll(GIT_ADD)) {
  if (/docs\/books|\s(?:--force\b|-[a-zA-Z]*f)/.test(args)) {
    block('docs/books/ is copyrighted and ignored files stay out of git. No forced adds.');
  }
}
for (const [, args] of command.matchAll(GH_ANY)) {
  if (!GH_READ.test(args.trim())) block('gh is only for reading CI results, pull requests and the repo.');
}
if (DOCKER_PRUNE.test(command)) block('docker prune can hit other projects. Remove only this app\'s containers by name.');
if (ENV_WRITE.some((pattern) => pattern.test(command))) {
  block('.env files belong to the owner. Update .env.example and say what to change.');
}
