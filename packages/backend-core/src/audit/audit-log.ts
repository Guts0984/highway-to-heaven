import type { Transaction } from '../database/database.js';
import { auditLog } from '../database/schema.js';
import { currentTraceId } from '../logger/trace.js';

export interface StaffAction {
  actorId: string;
  action: string;
  subjectType: string;
  subjectId: string;
  // No personal data: these rows are never erased, even when an account is deleted.
  details?: Record<string, unknown>;
}

export async function recordStaffAction(transaction: Transaction, staffAction: StaffAction) {
  await transaction.insert(auditLog).values({ ...staffAction, traceId: currentTraceId() });
}
