// Blocks edits to .env files and existing migrations, process.env outside env.ts, and TypeScript 7.
import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';

const input = JSON.parse(readFileSync(0, 'utf8')).tool_input ?? {};
const file = input.file_path ?? input.notebook_path ?? '';
const added = input.content ?? input.new_string ?? '';
const name = basename(file);

const block = (reason) => {
  console.error(`Blocked by project rule: ${reason}`);
  process.exit(2);
};

if (/^\.env(\..+)?$/.test(name) && name !== '.env.example') {
  block('.env files belong to the owner. Update .env.example and say what to change.');
}
if (/\/(migrations|drizzle)\/.*\.(sql|json)$/.test(file) && existsSync(file)) {
  block('existing migrations never change. Create a new migration instead.');
}
if (/\/(apps|packages)\/[^/]+\/src\/.*\.[cm]?[jt]sx?$/.test(file) && name !== 'env.ts' && /\bprocess\.env\b/.test(added)) {
  block("read process.env only in the app's env.ts, validated with zod. Import the setting from there.");
}
if (name === 'package.json' && /"typescript"\s*:\s*"[^\d"]*7/.test(added)) {
  block('TypeScript stays on 6 (^6.0.0), never 7.');
}
