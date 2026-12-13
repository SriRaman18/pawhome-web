"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import InputAdornment from "@mui/material/InputAdornment";
import LinearProgress from "@mui/material/LinearProgress";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useRef, useState, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { FormTextField } from "@/components/forms/FormTextField";
import { AccountPage } from "@/components/layout/AccountPage";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { toAppError, type AppError } from "@/lib/api/errors";
import { INDIAN_STATES, type CurrentUser, type IndianState } from "@/lib/api/types";
import { checkImageFile, uploadImage, usersApi } from "@/lib/api/users";
import { useAuth } from "@/lib/auth/AuthProvider";
import { applyServerFieldErrors } from "@/lib/forms";
import { useNotify } from "@/lib/notify/NotifyProvider";
import {
  BIO_MAX,
  formatIndianPhone,
  passwordChangeSchema,
  profileSchema,
  type PasswordChangeValues,
  type ProfileValues,
} from "@/lib/validation/account";
import { color } from "@/theme/tokens";

const cardSx = { p: { xs: 2.5, sm: 3 }, display: "flex", flexDirection: "column", gap: 3 } as const;
const twoColumns = { display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" } } as const;
const labelSx = { fontSize: 13, lineHeight: "18px", fontWeight: 600, letterSpacing: "0.1px", color: color.charcoal };

/**
 * /profile, as in the "Profile & account settings" design:
 *   1. the profile card: photo, full name, (read-only) phone, location and bio;
 *   2. the password card.
 * The page sits inside (account)/layout.tsx, so a user is always signed in here.
 */
export function ProfileView() {
  const { user } = useAuth();
  if (!user) return null; // RequireAuth renders nothing else until the user is known.

  return (
    <AccountPage narrow>
      <Box component="header" sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
        <Typography variant="h2" component="h1">
          Profile &amp; account settings
        </Typography>
        <Typography color="text.secondary">Manage your public caregiver details and account password.</Typography>
      </Box>

      <Card component="section" aria-labelledby="profile-details-title" sx={cardSx}>
        <PhotoRow user={user} />
        {/* key: when the saved user changes (e.g. after saving), the form starts from it again. */}
        <ProfileForm key={user.id} user={user} />
      </Card>

      <PasswordCard />
    </AccountPage>
  );
}

// ---------- Profile photo ----------

/**
 * Upload goes straight from the browser to Cloudinary (see uploadImage), then the
 * returned publicId is saved with PATCH /users/me. The backend re-checks the file.
 */
function PhotoRow({ user }: { user: CurrentUser }) {
  const { setUser } = useAuth();
  const notify = useNotify();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function onFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // so choosing the same file again still triggers onChange
    if (!file) return;

    const problem = checkImageFile(file);
    if (problem) {
      setError(problem);
      return;
    }

    setError(null);
    setBusy("upload");
    setProgress(0);
    try {
      const { publicId } = await uploadImage(file, "avatar", setProgress);
      setUser(await usersApi.updateProfile({ photo: { publicId } }));
      notify("Profile photo updated");
    } catch (caught) {
      setError(toAppError(caught).message);
    } finally {
      setBusy(null);
    }
  }

  async function removePhoto() {
    setError(null);
    setBusy("remove");
    try {
      setUser(await usersApi.removePhoto());
      notify("Profile photo removed");
    } catch (caught) {
      setError(toAppError(caught).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 3, flexWrap: "wrap" }}>
        <UserAvatar name={user.fullName} photoUrl={user.photo?.url} size={80} />
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          <Typography id="profile-details-title" variant="h5" component="h2">
            Profile photo
          </Typography>
          <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "center" }}>
            <Button
              variant="outlined"
              color="inherit"
              onClick={() => inputRef.current?.click()}
              loading={busy === "upload"}
              disabled={busy !== null}
              sx={{ borderRadius: "999px", fontSize: 13, lineHeight: "18px", px: 2, minHeight: 36 }}
            >
              Upload new photo
            </Button>
            {user.photo && (
              <Button
                color="error"
                onClick={removePhoto}
                loading={busy === "remove"}
                disabled={busy !== null}
                sx={{ fontSize: 13, lineHeight: "18px", minHeight: 36 }}
              >
                Remove photo
              </Button>
            )}
          </Box>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={onFileChosen}
            aria-label="Choose a profile photo"
          />
        </Box>
      </Box>

      {busy === "upload" && (
        <Box sx={{ maxWidth: 320 }}>
          <LinearProgress variant="determinate" value={progress} aria-label="Uploading photo" />
        </Box>
      )}
      {error ? (
        <Alert severity="error" role="alert">
          {error}
        </Alert>
      ) : (
        <Typography variant="caption" color="text.secondary">
          JPG, PNG or WebP, up to 2 MB.
        </Typography>
      )}
    </Box>
  );
}

// ---------- Details ----------

function defaultsFrom(user: CurrentUser): ProfileValues {
  return {
    fullName: user.fullName,
    location: { state: user.location.state, city: user.location.city },
    bio: user.bio ?? "",
  };
}

function ProfileForm({ user }: { user: CurrentUser }) {
  const { setUser } = useAuth();
  const notify = useNotify();
  const [formError, setFormError] = useState<AppError | null>(null);

  const { control, handleSubmit, setError, reset, formState } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: defaultsFrom(user),
  });
  const bio = useWatch({ control, name: "bio" }) ?? "";

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const updated = await usersApi.updateProfile({
        fullName: values.fullName.trim(),
        location: { state: values.location.state as IndianState, city: values.location.city.trim() },
        bio: values.bio.trim(), // "" clears the bio
      });
      setUser(updated);
      reset(defaultsFrom(updated));
      notify("Profile saved");
    } catch (caught) {
      const error = toAppError(caught);
      const placed = applyServerFieldErrors(error, setError, ["fullName", "location.state", "location.city", "bio"]);
      if (!placed) setFormError(error);
    }
  });

  return (
    <Box component="form" noValidate onSubmit={onSubmit} sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      {formError && (
        <Alert severity="error" role="alert">
          {formError.message}
        </Alert>
      )}

      <Box sx={twoColumns}>
        <FormTextField
          control={control}
          name="fullName"
          label="Full name"
          autoComplete="name"
          hint={`Shown publicly as ${user.displayName}`}
        />

        {/* Not part of the form: the phone number can't be changed. */}
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
          <Box component="label" htmlFor="profile-phone" sx={labelSx}>
            Phone number (read-only)
          </Box>
          <TextField
            id="profile-phone"
            value={formatIndianPhone(user.phone)}
            disabled
            helperText="Used to sign in. Never shown on your profile."
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <LockOutlinedIcon fontSize="small" aria-hidden />
                  </InputAdornment>
                ),
              },
            }}
            sx={{
              "& .MuiOutlinedInput-root": {
                height: 48,
                bgcolor: color.surfaceContainer,
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
              },
              "& .MuiInputBase-input.Mui-disabled": { WebkitTextFillColor: color.textMuted },
            }}
          />
        </Box>

        <FormTextField
          control={control}
          name="location.state"
          label="State"
          select
          slotProps={{ select: { MenuProps: { slotProps: { paper: { sx: { maxHeight: 360 } } } } } }}
        >
          {INDIAN_STATES.map((state) => (
            <MenuItem key={state} value={state}>
              {state}
            </MenuItem>
          ))}
        </FormTextField>

        <FormTextField control={control} name="location.city" label="City" autoComplete="address-level2" />
      </Box>

      <FormTextField
        control={control}
        name="bio"
        label="Bio"
        multiline
        minRows={3}
        placeholder="A few words about you and the cats you care for"
        hint={`${bio.length}/${BIO_MAX} characters · shown on your listings`}
      />

      <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
        <Button
          type="submit"
          variant="contained"
          loading={formState.isSubmitting}
          disabled={!formState.isDirty}
          sx={{ minHeight: 44, px: 3 }}
        >
          Save profile changes
        </Button>
      </Box>
    </Box>
  );
}

// ---------- Password ----------

const EMPTY_PASSWORDS: PasswordChangeValues = { currentPassword: "", newPassword: "", confirmPassword: "" };

/**
 * PATCH /users/me/password. The backend sends a fresh session cookie, so this device stays
 * signed in and every other device is signed out.
 */
function PasswordCard() {
  const { refresh } = useAuth();
  const notify = useNotify();
  const [formError, setFormError] = useState<string | null>(null);

  const { control, handleSubmit, setError, reset, formState } = useForm<PasswordChangeValues>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: EMPTY_PASSWORDS,
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await usersApi.changePassword({ currentPassword: values.currentPassword, newPassword: values.newPassword });
      reset(EMPTY_PASSWORDS);
      notify("Password updated. Other devices have been signed out.");
    } catch (caught) {
      const error = toAppError(caught);
      if (error.kind === "state_changed") {
        // Changed from another device at the same moment: don't retry; check the session.
        reset(EMPTY_PASSWORDS);
        setFormError("Your password was just changed from another device. Use your latest password and try again.");
        void refresh();
        return;
      }
      // A wrong current password comes back as a field error on "currentPassword".
      const placed = applyServerFieldErrors(error, setError, ["currentPassword", "newPassword"]);
      if (!placed) setFormError(error.message);
    }
  });

  return (
    <Card component="section" aria-labelledby="password-title" sx={cardSx}>
      <Typography id="password-title" variant="h4" component="h2">
        Change password
      </Typography>

      <Box component="form" noValidate onSubmit={onSubmit} sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        {formError && (
          <Alert severity="error" role="alert">
            {formError}
          </Alert>
        )}

        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" } }}>
          <FormTextField
            control={control}
            name="currentPassword"
            label="Current password"
            type="password"
            autoComplete="current-password"
          />
          <FormTextField
            control={control}
            name="newPassword"
            label="New password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            hint="Use a letter and a number"
          />
          <FormTextField
            control={control}
            name="confirmPassword"
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter password"
          />
        </Box>

        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <Button
            type="submit"
            variant="outlined"
            color="inherit"
            loading={formState.isSubmitting}
            sx={{ minHeight: 44, px: 3 }}
          >
            Update password
          </Button>
        </Box>
      </Box>
    </Card>
  );
}
