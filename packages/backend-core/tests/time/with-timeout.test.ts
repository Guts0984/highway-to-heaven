import { expect, it } from 'vitest';
import { withTimeout } from '../../src/time/with-timeout.js';

it('gives the answer when it comes in time', async () => {
  expect(await withTimeout(Promise.resolve('hello'), 1000)).toBe('hello');
});

it('fails when the answer never comes', async () => {
  await expect(withTimeout(new Promise(() => {}), 5)).rejects.toThrow('No answer in 5 ms');
});
