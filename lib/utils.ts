import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Small helper to parse env booleans safely
export function envBool(value: string | undefined, fallback = false) {
  if (value == null) return fallback;
  return ["1", "true", "TRUE", "yes", "YES"].includes(value);
}

