CREATE TYPE "public"."match_source" AS ENUM('simulator', 'external_api', 'manual');--> statement-breakpoint
ALTER TYPE "public"."match_status" ADD VALUE 'halftime' BEFORE 'finished';--> statement-breakpoint
ALTER TYPE "public"."match_status" ADD VALUE 'postponed';--> statement-breakpoint
ALTER TYPE "public"."match_status" ADD VALUE 'cancelled';--> statement-breakpoint
ALTER TYPE "public"."match_status" ADD VALUE 'suspended';--> statement-breakpoint
CREATE TABLE "match_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"match_id" integer NOT NULL,
	"provider" text,
	"external_event_id" text,
	"type" text NOT NULL,
	"minute" integer,
	"added_time" integer,
	"period" text,
	"team" text,
	"player" text,
	"related_player" text,
	"description" text,
	"details" jsonb,
	"occurred_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "commentary" ADD COLUMN "match_event_id" integer;--> statement-breakpoint
ALTER TABLE "commentary" ADD COLUMN "generated_by" text DEFAULT 'template' NOT NULL;--> statement-breakpoint
ALTER TABLE "matches" ADD COLUMN "source" "match_source" DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE "matches" ADD COLUMN "provider" text;--> statement-breakpoint
ALTER TABLE "matches" ADD COLUMN "external_match_id" text;--> statement-breakpoint
ALTER TABLE "matches" ADD COLUMN "competition" jsonb;--> statement-breakpoint
ALTER TABLE "matches" ADD COLUMN "venue" jsonb;--> statement-breakpoint
ALTER TABLE "matches" ADD COLUMN "clock" jsonb;--> statement-breakpoint
ALTER TABLE "matches" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "match_events" ADD CONSTRAINT "match_events_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "match_events_match_id_idx" ON "match_events" USING btree ("match_id");--> statement-breakpoint
CREATE UNIQUE INDEX "match_events_provider_external_id_idx" ON "match_events" USING btree ("provider","external_event_id");--> statement-breakpoint
ALTER TABLE "commentary" ADD CONSTRAINT "commentary_match_event_id_match_events_id_fk" FOREIGN KEY ("match_event_id") REFERENCES "public"."match_events"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "matches_provider_external_id_idx" ON "matches" USING btree ("provider","external_match_id");