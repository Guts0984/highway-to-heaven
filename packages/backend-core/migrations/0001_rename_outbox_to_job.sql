ALTER TABLE "outbox" RENAME TO "job";--> statement-breakpoint
DROP INDEX "outbox_not_done";--> statement-breakpoint
CREATE INDEX "job_not_done" ON "job" USING btree ("created_at") WHERE "job"."done_at" is null;