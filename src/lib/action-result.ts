export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data });
export const fail = (error: unknown): ActionResult<never> => ({
  ok: false,
  error: error instanceof Error ? error.message : String(error),
});

/** Errors thrown with this class are safe to show to the user. */
export class AppError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message);
    this.name = "AppError";
  }
}

export function toResult(error: unknown): ActionResult<never> {
  if (error instanceof AppError) return fail(error);
  console.error(error);
  return { ok: false, error: "Something went wrong. Please try again." };
}
