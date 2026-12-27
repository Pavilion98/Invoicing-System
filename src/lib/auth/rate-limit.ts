import { prisma } from "@/lib/db";
import { TooManyRequestsError } from "@/types/errors";

export type RateLimitRule = {
  bucketKey: string;
  limit: number;
  windowSeconds: number;
};

type RateLimitRow = {
  hit_count: number;
  blocked_until: Date | null;
  retry_after_seconds: number;
};

export async function consumeRateLimit(rule: RateLimitRule): Promise<void> {
  const rows = await prisma.$queryRaw<RateLimitRow[]>`
    INSERT INTO auth_rate_limits (
      id,
      bucket_key,
      window_started_at,
      hit_count,
      blocked_until,
      updated_at
    )
    VALUES (
      gen_random_uuid(),
      ${rule.bucketKey},
      clock_timestamp(),
      1,
      NULL,
      clock_timestamp()
    )
    ON CONFLICT (bucket_key) DO UPDATE
    SET
      hit_count = CASE
        WHEN auth_rate_limits.window_started_at
          <= clock_timestamp() - (${rule.windowSeconds} * INTERVAL '1 second')
        THEN 1
        ELSE auth_rate_limits.hit_count + 1
      END,
      window_started_at = CASE
        WHEN auth_rate_limits.window_started_at
          <= clock_timestamp() - (${rule.windowSeconds} * INTERVAL '1 second')
        THEN clock_timestamp()
        ELSE auth_rate_limits.window_started_at
      END,
      blocked_until = CASE
        WHEN (
          CASE
            WHEN auth_rate_limits.window_started_at
              <= clock_timestamp() - (${rule.windowSeconds} * INTERVAL '1 second')
            THEN 1
            ELSE auth_rate_limits.hit_count + 1
          END
        ) > ${rule.limit}
        THEN clock_timestamp() + (${rule.windowSeconds} * INTERVAL '1 second')
        ELSE NULL
      END,
      updated_at = clock_timestamp()
    RETURNING
      hit_count,
      blocked_until,
      GREATEST(
        1,
        CEIL(EXTRACT(EPOCH FROM (
          COALESCE(
            blocked_until,
            window_started_at + (${rule.windowSeconds} * INTERVAL '1 second')
          ) - clock_timestamp()
        )))
      )::int AS retry_after_seconds
  `;

  const row = rows[0];
  if (!row) {
    return;
  }

  if (row.hit_count > rule.limit) {
    throw new TooManyRequestsError(row.retry_after_seconds);
  }
}

export async function consumeRateLimits(rules: RateLimitRule[]): Promise<void> {
  for (const rule of rules) {
    await consumeRateLimit(rule);
  }
}
