"use client";

import Box from "@mui/material/Box";
import TextField, { type TextFieldProps } from "@mui/material/TextField";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { color } from "@/theme/tokens";

/**
 * A form field in the design's style: a label-md label ABOVE a 48px input, and the
 * error (or hint) in label-sm underneath. Connected to React Hook Form through
 * <Controller>, which passes value/onChange/error for the field `name`.
 *
 *   <FormTextField control={control} name="phone" label="Phone number" type="tel" />
 */
export function FormTextField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  id,
  ...props
}: Omit<TextFieldProps, "name" | "label" | "value" | "onChange" | "error"> & {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  /** Shown under the field when there is no error. */
  hint?: string;
}) {
  const fieldId = id ?? `field-${name.replace(/\./g, "-")}`;
  const labelId = `${fieldId}-label`;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75, minWidth: 0 }}>
          <Box
            component="label"
            id={labelId}
            htmlFor={fieldId}
            sx={{ fontSize: 13, lineHeight: "18px", fontWeight: 600, letterSpacing: "0.1px", color: color.charcoal }}
          >
            {label}
          </Box>
          <TextField
            {...props}
            id={fieldId}
            name={field.name}
            value={field.value ?? ""}
            onChange={field.onChange}
            onBlur={field.onBlur}
            inputRef={field.ref}
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message ?? hint ?? props.helperText}
            slotProps={{
              ...props.slotProps,
              // A <select> isn't a real input, so connect the label by id instead of htmlFor.
              ...(props.select && {
                select: { labelId, ...(props.slotProps?.select as object) },
              }),
              formHelperText: { role: fieldState.error ? "alert" : undefined },
            }}
            sx={{
              "& .MuiOutlinedInput-root:not(.MuiInputBase-multiline)": { minHeight: 48, height: 48 },
              ...props.sx,
            }}
          />
        </Box>
      )}
    />
  );
}
