import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

function parseBool(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined || value === "") return defaultValue;
  return value === "true" || value === "1";
}

const appName = process.env.APP_NAME || "Iskcon Books";
const smtpUser =
  process.env.SMTP_USER ||
  process.env.SMTP_EMAIL_FROM ||
  process.env.STMP_EMAIL_FROM ||
  "";
const smtpPass =
  process.env.SMTP_PASSWORD || process.env.STMP_PASSWORD || "";

const emailFromRaw =
  process.env.EMAIL_FROM?.trim() ||
  (smtpUser ? `"${appName.replace(/"/g, "")}" <${smtpUser}>` : "");

export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: parseInt(process.env.API_PORT || "3000", 10),
  MONGODB_URI: process.env.MONGODB_URI!,
  JWT_SECRET: process.env.JWT_SECRET!,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET!,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "15m",
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  APP_NAME: appName,
  email: {
    appName,
    from: emailFromRaw,
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: parseInt(process.env.SMTP_PORT || "587", 10),
    secure: parseBool(process.env.SMTP_SECURE, false),
    user: smtpUser,
    pass: smtpPass,
    get isConfigured(): boolean {
      return Boolean(smtpUser && smtpPass);
    },
  },
};

const requiredVars = ["MONGODB_URI", "JWT_SECRET", "JWT_REFRESH_SECRET"] as const;
for (const key of requiredVars) {
  if (!env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}
