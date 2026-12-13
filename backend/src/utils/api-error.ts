/**
 * ApiError — the single error type the API throws (API-07 §1).
 * Maps directly to the error envelope: { code, message, details? }.
 * Infrastructure only; error codes are catalogue entries from API-07 §3.
 */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: Array<{ field?: string; message: string }>;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: Array<{ field?: string; message: string }>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
