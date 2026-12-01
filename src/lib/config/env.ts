import { z } from "zod";

const appEnvSchema = z.enum(["development", "staging", "production"]);

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_ENV: appEnvSchema.default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_PRIMARY_DOMAIN: z.string().min(1).default("openskillnepal.com"),
  DATABASE_URL: z.string().optional().default(""),
  AWS_REGION: z.string().min(1).default("ap-southeast-2"),
  COGNITO_USER_POOL_ID: z.string().optional().default(""),
  COGNITO_CLIENT_ID: z.string().optional().default(""),
  COGNITO_CLIENT_SECRET: z.string().optional().default(""),
  COGNITO_DOMAIN: z.string().optional().default(""),
  AUTH_SESSION_SECRET: z
    .string()
    .min(16)
    .default("dev-only-placeholder-change-before-staging-or-production"),
  EMAIL_ADAPTER: z.enum(["dev", "ses"]).default("dev"),
  SES_FROM_EMAIL: z.string().email().default("noreply@openskillnepal.com"),
  SES_CONFIGURATION_SET: z.string().optional().default("osn-prod-email"),
  SES_INBOUND_BUCKET: z.string().optional().default(""),
});

export type AppConfig = z.infer<typeof envSchema>;

let cachedConfig: AppConfig | null = null;

/**
 * Parses and validates server environment variables once per process.
 * Enforces stricter requirements in staging and production environments.
 */
export function getAppConfig(): AppConfig {
  if (cachedConfig) {
    return cachedConfig;
  }

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  const cfg = parsed.data;
  if (cfg.APP_ENV !== "development") {
    if (!cfg.DATABASE_URL) {
      throw new Error("DATABASE_URL is required in staging and production.");
    }
    if (cfg.AUTH_SESSION_SECRET.startsWith("dev-only-")) {
      throw new Error(
        "AUTH_SESSION_SECRET must be replaced with a secure secret in staging and production."
      );
    }
  }

  cachedConfig = cfg;
  return cfg;
}
