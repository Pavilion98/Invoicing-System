-- Normalize emails before enforcing uniqueness so "Ali@X.com " and "ali@x.com" collide.
UPDATE "clients"
SET "email" = lower(btrim("email"));

-- DropIndex
DROP INDEX "clients_email_idx";

-- CreateIndex
CREATE UNIQUE INDEX "clients_email_key" ON "clients"("email");
