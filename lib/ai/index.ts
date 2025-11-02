import type { AIProvider, ProviderName } from "./base";
import { geminiAdapter } from "./gemini";
import { grokAdapter } from "./grok";

export function getProvider(name?: ProviderName): AIProvider {
  const chosen: ProviderName = name ?? "gemini";
  switch (chosen) {
    case "grok":
      return grokAdapter;
    case "gemini":
    default:
      return geminiAdapter;
  }
}

