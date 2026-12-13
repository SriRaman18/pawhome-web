import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";
import type { AppError } from "@/lib/api/errors";

/**
 * Puts the backend's field errors (400 VALIDATION_ERROR) under the matching inputs.
 * The API names fields like our forms ("location.city"), see toAppError.
 * Returns true if at least one error was placed on a field of this form.
 */
export function applyServerFieldErrors<T extends FieldValues>(
  error: AppError,
  setError: UseFormSetError<T>,
  fields: readonly FieldPath<T>[],
): boolean {
  let placed = false;
  for (const [path, message] of Object.entries(error.fieldErrors)) {
    if ((fields as readonly string[]).includes(path)) {
      setError(path as FieldPath<T>, { type: "server", message }, { shouldFocus: !placed });
      placed = true;
    }
  }
  return placed;
}
