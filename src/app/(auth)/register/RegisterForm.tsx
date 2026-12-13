"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FormTextField } from "@/components/forms/FormTextField";
import { authApi } from "@/lib/api/auth";
import { toAppError, type AppError } from "@/lib/api/errors";
import { INDIAN_STATES, type IndianState } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { applyServerFieldErrors } from "@/lib/forms";
import { DEFAULT_AFTER_LOGIN, safeReturnPath } from "@/lib/navigation";
import { registerSchema, type RegisterValues } from "@/lib/validation/account";
import { AuthFormHeading, AuthShell } from "../AuthShell";

const twoColumns = { display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } } as const;

/**
 * /register. POST /auth/register creates the account and signs the user in
 * (the backend sets the session cookie). Then: back to `?next=` or the dashboard.
 */
export function RegisterForm() {
  const searchParams = useSearchParams();
  const next = safeReturnPath(searchParams.get("next"));
  const { setUser } = useAuth();
  const router = useRouter();
  const [formError, setFormError] = useState<AppError | null>(null);

  const { control, handleSubmit, setError, formState } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", phone: "", location: { state: "", city: "" }, password: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const user = await authApi.register({
        fullName: values.fullName.trim(),
        phone: values.phone.trim(),
        password: values.password,
        location: { state: values.location.state as IndianState, city: values.location.city.trim() },
      });
      setUser(user);
      router.replace(next ?? DEFAULT_AFTER_LOGIN);
    } catch (caught) {
      const error = toAppError(caught);
      if (error.kind === "duplicate") {
        // 409: "This phone number is already registered"
        setError("phone", { type: "server", message: error.message }, { shouldFocus: true });
        return;
      }
      const placed = applyServerFieldErrors(error, setError, [
        "fullName",
        "phone",
        "password",
        "location.state",
        "location.city",
      ]);
      if (!placed) setFormError(error);
    }
  });

  return (
    <AuthShell mode="register" next={next}>
      <Box component="form" noValidate onSubmit={onSubmit} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <AuthFormHeading
          title="Create your PawHome account"
          description="Your phone number is used for sign-in and only shared with your consent when you apply."
        />

        {formError && (
          <Alert severity="error" role="alert">
            {formError.message}
          </Alert>
        )}

        <Box sx={twoColumns}>
          <FormTextField control={control} name="fullName" label="Full name" autoComplete="name" placeholder="e.g. Ananya Kumar" />
          <FormTextField
            control={control}
            name="phone"
            label="Phone number"
            type="tel"
            autoComplete="tel"
            placeholder="98765 43210"
            slotProps={{ htmlInput: { inputMode: "tel" } }}
          />
        </Box>

        <Box sx={twoColumns}>
          <FormTextField
            control={control}
            name="location.state"
            label="State"
            select
            slotProps={{
              select: {
                displayEmpty: true,
                renderValue: (value) => (value as string) || "Select state",
                MenuProps: { slotProps: { paper: { sx: { maxHeight: 360 } } } },
              },
            }}
          >
            {INDIAN_STATES.map((state) => (
              <MenuItem key={state} value={state}>
                {state}
              </MenuItem>
            ))}
          </FormTextField>
          <FormTextField
            control={control}
            name="location.city"
            label="City"
            autoComplete="address-level2"
            placeholder="e.g. Chennai"
          />
        </Box>

        <Box sx={twoColumns}>
          <FormTextField
            control={control}
            name="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            hint="Use a letter and a number"
          />
          <FormTextField
            control={control}
            name="confirmPassword"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter password"
          />
        </Box>

        <Button type="submit" variant="contained" fullWidth loading={formState.isSubmitting} sx={{ mt: 0.5, minHeight: 46 }}>
          Create PawHome account
        </Button>
      </Box>
    </AuthShell>
  );
}
