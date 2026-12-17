/** Country calling codes offered for phone numbers (the app defaults to the US too). */
export const COUNTRY_CODES = [
  { code: "+1", iso: "us", name: "United States / Canada", label: "US/CA +1", placeholder: "1 (702) 123-4567" },
  { code: "+880", iso: "bd", name: "Bangladesh", label: "BD +880", placeholder: "1712-345678" },
  { code: "+44", iso: "gb", name: "United Kingdom", label: "UK +44", placeholder: "7400 123456" },
  { code: "+91", iso: "in", name: "India", label: "IN +91", placeholder: "81234 56789" },
  { code: "+92", iso: "pk", name: "Pakistan", label: "PK +92", placeholder: "301 2345678" },
  { code: "+61", iso: "au", name: "Australia", label: "AU +61", placeholder: "412 345 678" },
  { code: "+971", iso: "ae", name: "United Arab Emirates", label: "AE +971", placeholder: "50 123 4567" },
  { code: "+966", iso: "sa", name: "Saudi Arabia", label: "SA +966", placeholder: "51 234 5678" },
  { code: "+65", iso: "sg", name: "Singapore", label: "SG +65", placeholder: "8123 4567" },
  { code: "+60", iso: "my", name: "Malaysia", label: "MY +60", placeholder: "12-345 6789" },
  { code: "+49", iso: "de", name: "Germany", label: "DE +49", placeholder: "1512 3456789" },
  { code: "+33", iso: "fr", name: "France", label: "FR +33", placeholder: "6 12 34 56 78" },
  { code: "+234", iso: "ng", name: "Nigeria", label: "NG +234", placeholder: "802 123 4567" },
  { code: "+27", iso: "za", name: "South Africa", label: "ZA +27", placeholder: "71 123 4567" },
];

export const DEFAULT_COUNTRY_CODE = "+1";

/** Digits only, without a trunk "0" (01712… → 1712…). */
export const nationalDigits = (input: string) => input.replace(/[\s()-]/g, "").replace(/^0+/, "");

/**
 * Splits a number typed or pasted with its calling code ("+1 555…",
 * "+8801712…") into a known code and the national part. Returns null when
 * the input does not start with "+" or the code is not one we offer.
 */
export const splitInternational = (input: string): { code: string; national: string } | null => {
  const compact = input.trim().replace(/[\s()-]/g, "");
  if (!compact.startsWith("+")) return null;
  const match = [...COUNTRY_CODES]
    .sort((a, b) => b.code.length - a.code.length)
    .find((c) => compact.startsWith(c.code));
  return match ? { code: match.code, national: compact.slice(match.code.length) } : null;
};

/** True when the national part looks like a phone number. */
export const isValidNational = (input: string) => /^\d{6,14}$/.test(nationalDigits(input));
