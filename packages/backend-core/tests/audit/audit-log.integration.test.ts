import { afterAll, beforeEach, expect, inject, it } from 'vitest';
import { recordStaffAction } from '../../src/audit/audit-log.js';
import { createDatabase } from '../../src/database/database.js';
import { auditLog } from '../../src/database/schema.js';
import { runWithTraceId } from '../../src/logger/trace.js';

const { db, close } = createDatabase(inject('databaseUrl'));

beforeEach(async () => {
  await db.delete(auditLog);
});
afterAll(() => close());

it('records who changed what', async () => {
  const staffAction = {
    actorId: '00000000-0000-4000-8000-000000000001',
    action: 'flight.gate-changed',
    subjectType: 'flight',
    subjectId: 'NG101',
    details: { from: 'A1', to: 'B2' },
  };

  await runWithTraceId('trace-1', () =>
    db.transaction((transaction) => recordStaffAction(transaction, staffAction)),
  );

  expect(await db.select().from(auditLog)).toEqual([
    expect.objectContaining({ ...staffAction, traceId: 'trace-1', createdAt: expect.any(Date) }),
  ]);
});
