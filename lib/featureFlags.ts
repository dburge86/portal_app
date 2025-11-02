import { envBool } from "./utils";

export const READ_PUBLIC = envBool(process.env.READ_PUBLIC, false);

// Default AI cache TTL in days
export const ANALYSIS_TTL_DAYS = 7;

// Admin emails list
export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

