export type FieldErrors = Record<string, string[]>;

export type ActionResult =
  | { success: true; message: string }
  | { success: false; message: string; fieldErrors?: FieldErrors };

export function successResult(message: string): ActionResult {
  return { success: true, message };
}

export function errorResult(message: string, fieldErrors?: FieldErrors): ActionResult {
  return { success: false, message, fieldErrors };
}
