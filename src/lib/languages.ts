// Language registry. Only expose combinations verified end-to-end (see docs/API_CONTRACTS.md smoke tests).
export const LANGUAGES = [
  { code: "en-IN", label: "English", native: "English", prismaCode: "en-IN", timbre: "en-IN", status: "verified" },
  { code: "hi-IN", label: "Hindi", native: "हिन्दी", prismaCode: "hi-IN", timbre: "hi-IN", status: "verified" },
  { code: "te-IN", label: "Telugu", native: "తెలుగు", prismaCode: "te-IN", timbre: "te-IN", status: "verified" },
  { code: "te-en", label: "Telugu + English", native: "తెలుగు + English", prismaCode: "te-IN,en-IN", timbre: "te-IN", status: "experimental" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];
export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code) as [LanguageCode, ...LanguageCode[]];
export const getLanguage = (code: string) => LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
