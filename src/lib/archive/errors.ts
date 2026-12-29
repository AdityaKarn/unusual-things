export type ArchiveErrorCode = "rate_limited" | "not_found" | "forbidden" | "invalid" | "in_use" | "duplicate" | "unavailable";

export class ArchiveError extends Error {
  constructor(public code: ArchiveErrorCode, detail?: string) {
    super(detail ?? code);
  }
}

const NAMED = ["rate_limited", "not_found", "forbidden", "in_use", "invalid"] as const;

export function toArchiveError(error: { message?: string; code?: string }): ArchiveError {
  const message = error.message ?? "";
  const named = NAMED.find((n) => message === n);
  if (named) return new ArchiveError(named);
  if (error.code === "42501") return new ArchiveError("forbidden", message);
  if (error.code === "23505") return new ArchiveError("duplicate", message);
  if (error.code?.startsWith("22") || error.code?.startsWith("23")) return new ArchiveError("invalid", message);
  return new ArchiveError("unavailable", message);
}

export const ERROR_COPY: Record<ArchiveErrorCode, string> = {
  rate_limited: "That is a lot of observations in one sitting. Please try again in an hour.",
  not_found: "That record is no longer in the archive.",
  forbidden: "The archive did not accept that request.",
  invalid: "Something in the form was not accepted. Please check it and try again.",
  in_use: "This classification still holds entries. Move them first.",
  duplicate: "That name or code is already in use.",
  unavailable: "The archive could not be reached. Please try again in a moment.",
};
