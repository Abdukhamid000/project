ALTER TABLE "otp_codes" ALTER COLUMN "hashed_code" SET DATA TYPE varchar(64) USING "hashed_code"::varchar(64);--> statement-breakpoint
ALTER TABLE "otp_codes" ALTER COLUMN "phone" SET DATA TYPE varchar(16) USING "phone"::varchar(16);--> statement-breakpoint
ALTER TABLE "otp_codes" ALTER COLUMN "created_at" SET NOT NULL;