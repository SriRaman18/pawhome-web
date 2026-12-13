"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import CallOutlinedIcon from "@mui/icons-material/CallOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import InputAdornment from "@mui/material/InputAdornment";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { FormTextField } from "@/components/forms/FormTextField";
import { authApi } from "@/lib/api/auth";
import { toAppError, type AppError } from "@/lib/api/errors";
import { useAuth } from "@/lib/auth/AuthProvider";
import { applyServerFieldErrors } from "@/lib/forms";
import { DEFAULT_AFTER_LOGIN, safeReturnPath } from "@/lib/navigation";
import { loginSchema, type LoginValues } from "@/lib/validation/account";
import { useState } from "react";
import { AuthFormHeading, AuthShell } from "../AuthShell";

/**
 * /login. POST /auth/login sets the HTTP-only session cookie; the response is the
 * user, which goes straight into AuthProvider (no token is stored in the browser).
 * Afterwards: back to `?next=` (validated) or the dashboard.
 */
export function LoginForm() {
  const searchParams = useSearchParams();
  const next = safeReturnPath(searchParams.get("next"));
  const expired = searchParams.get("reason") === "expired";
  const { setUser } = useAuth();
  const router = useRouter();
  const [formError, setFormError] = useState<AppError | null>(null);

  const { control, handleSubmit, setError, formState } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { phone: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const user = await authApi.login(values);
      setUser(user);
      router.replace(next ?? DEFAULT_AFTER_LOGIN);
    } catch (caught) {
      const error = toAppError(caught);
      if (!applyServerFieldErrors(error, setError, ["phone", "password"])) setFormError(error);
    }
  });

  return (
    <AuthShell mode="login" next={next}>
      <Box component="form" noValidate onSubmit={onSubmit} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <AuthFormHeading title="Welcome back" description="Enter the phone number and password you used to register." />

        {expired && !formError && (
          <Alert severity="info">Your session ended. Please sign in again to continue.</Alert>
        )}
        {formError && (
          <Alert severity="error" role="alert">
            {formError.message}
          </Alert>
        )}

        <FormTextField
          control={control}
          name="phone"
          label="Phone number"
          type="tel"
          autoComplete="tel"
          placeholder="98765 43210"
          slotProps={{
            htmlInput: { inputMode: "tel" },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <CallOutlinedIcon aria-hidden sx={{ fontSize: 20 }} />
                </InputAdornment>
              ),
            },
          }}
        />
        <FormTextField
          control={control}
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
        />

        <Button type="submit" variant="contained" fullWidth loading={formState.isSubmitting} sx={{ mt: 0.5, minHeight: 46 }}>
          Sign in to PawHome
        </Button>
      </Box>
    </AuthShell>
  );
}
