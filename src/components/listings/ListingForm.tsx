"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Card from "@mui/material/Card";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form";
import { FormTextField } from "@/components/forms/FormTextField";
import { toAppError, type AppError } from "@/lib/api/errors";
import type { ListingInput } from "@/lib/api/listings";
import {
  AGE_CATEGORIES,
  GENDERS,
  INDIAN_STATES,
  NEUTERED_STATUSES,
  PERSONALITIES,
  VACCINATION_STATUSES,
} from "@/lib/api/types";
import {
  AGE_CATEGORY_LABEL,
  GENDER_LABEL,
  NEUTERED_LABEL,
  PERSONALITY_LABEL,
  VACCINATION_LABEL,
} from "@/lib/format";
import { listingLinks } from "@/lib/listings";
import {
  DESCRIPTION_MAX,
  DESCRIPTION_MIN,
  SERVER_FIELD_MAP,
  listingSchema,
  urgencyDateBounds,
  valuesToInput,
  type ListingValues,
} from "@/lib/validation/listing";
import { color } from "@/theme/tokens";
import { PhotoManager, type PhotoItem } from "./PhotoManager";

const twoColumns = { display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } } as const;
const menuProps = { MenuProps: { slotProps: { paper: { sx: { maxHeight: 360 } } } } };

/** One white section card, as in the design. */
function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card component="section" sx={{ p: 3, display: "flex", flexDirection: "column", gap: 2 }}>
      <Box>
        <Typography variant="h4" component="h2">
          {title}
        </Typography>
        {description && <Typography color="text.secondary">{description}</Typography>}
      </Box>
      {children}
    </Card>
  );
}

/**
 * The listing form shared by "Create a cat listing" and "Edit listing".
 *
 * `onSubmit` gets the request body and performs the request; it may throw, and this form
 * places 400 field errors under the inputs. Anything else (409, network) is shown above
 * the buttons, unless `onSubmit` handles it itself.
 */
export function ListingForm({
  mode,
  defaultValues,
  initialPhotos,
  onSubmit,
}: {
  mode: "create" | "edit";
  defaultValues: ListingValues;
  initialPhotos: PhotoItem[];
  /** `changedUrgency`: whether the urgency fields were touched (edit sends urgency only then). */
  onSubmit: (input: ListingInput, meta: { urgencyChanged: boolean }) => Promise<void>;
}) {
  const [photos, setPhotos] = useState<PhotoItem[]>(initialPhotos);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<AppError | null>(null);
  // The date picker's limits, worked out once (reading the clock during render isn't allowed).
  const [dateBounds] = useState(() => urgencyDateBounds());

  const { control, handleSubmit, setError, formState, setFocus } = useForm<ListingValues>({
    resolver: zodResolver(listingSchema),
    defaultValues,
  });
  const description = useWatch({ control, name: "description" }) ?? "";

  /** Photos are checked here, before the other fields' messages are shown. */
  function checkPhotos(): { publicId: string }[] | null {
    if (photos.some((photo) => photo.status === "uploading")) {
      setPhotoError("Wait until every photo has finished uploading.");
      return null;
    }
    if (photos.some((photo) => photo.status === "failed")) {
      setPhotoError("Remove the photos that failed to upload.");
      return null;
    }
    if (photos.length === 0) {
      setPhotoError("Add at least one photo.");
      return null;
    }
    setPhotoError(null);
    return photos.map((photo) => ({ publicId: photo.publicId as string }));
  }

  const submit = handleSubmit(
    async (values) => {
      setFormError(null);
      const ready = checkPhotos();
      if (!ready) {
        document.getElementById("listing-photos")?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      const dirty = formState.dirtyFields;
      try {
        await onSubmit(valuesToInput(values, ready, mode), {
          urgencyChanged: Boolean(dirty.urgencyReason || dirty.urgencyDate),
        });
      } catch (caught) {
        const error = toAppError(caught);
        let placed = false;
        for (const [path, message] of Object.entries(error.fieldErrors)) {
          if (path === "photos" || path.startsWith("photos.")) {
            setPhotoError(message);
            placed = true;
            continue;
          }
          const field = SERVER_FIELD_MAP[path];
          if (field) {
            setError(field as FieldPath<ListingValues>, { type: "server", message });
            if (!placed) setFocus(field as FieldPath<ListingValues>);
            placed = true;
          }
        }
        if (!placed) setFormError(error);
      }
    },
    () => {
      // Field errors are shown by the inputs; also flag photo problems at the same time.
      checkPhotos();
    },
  );

  return (
    <Box component="form" noValidate onSubmit={submit} sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <Box id="listing-photos" sx={{ scrollMarginTop: 96 }}>
        <Section
          title="Photos *"
          description="1–5 photos. The first tile is the cover photo used on cards. Drag a photo to reorder, or focus its grip and use the arrow keys."
        >
          <PhotoManager photos={photos} onChange={setPhotos} error={photoError} />
        </Section>
      </Box>

      <Section title="Basic information">
        <Box sx={twoColumns}>
          <FormTextField control={control} name="name" label="Cat name (optional)" placeholder="Leave blank if unnamed" />
          <FormTextField control={control} name="breed" label="Breed *" placeholder="e.g. Domestic Shorthair" />
          <FormTextField
            control={control}
            name="ageCategory"
            label="Age category *"
            select
            slotProps={{ select: { displayEmpty: true, ...menuProps } }}
          >
            <MenuItem value="" disabled>
              Select age category
            </MenuItem>
            {AGE_CATEGORIES.map((value) => (
              <MenuItem key={value} value={value}>
                {value === "unknown" ? "Unknown" : AGE_CATEGORY_LABEL[value]}
              </MenuItem>
            ))}
          </FormTextField>
          <FormTextField
            control={control}
            name="gender"
            label="Gender *"
            select
            slotProps={{ select: { displayEmpty: true, ...menuProps } }}
          >
            <MenuItem value="" disabled>
              Select gender
            </MenuItem>
            {GENDERS.map((value) => (
              <MenuItem key={value} value={value}>
                {value === "unknown" ? "Unknown" : GENDER_LABEL[value]}
              </MenuItem>
            ))}
          </FormTextField>
          <FormTextField
            control={control}
            name="years"
            label="Age in years (optional)"
            type="number"
            slotProps={{ htmlInput: { min: 0, max: 25, inputMode: "numeric" } }}
          />
          <FormTextField
            control={control}
            name="months"
            label="Age in months (optional)"
            type="number"
            slotProps={{ htmlInput: { min: 0, max: 11, inputMode: "numeric" } }}
          />
        </Box>
      </Section>

      <Section title="Description & personality">
        <FormTextField
          control={control}
          name="description"
          label="Cat description *"
          multiline
          minRows={4}
          placeholder="What is the cat like? Favourite spots, habits, how they are with people."
          hint={`${description.trim().length}/${DESCRIPTION_MAX} characters · at least ${DESCRIPTION_MIN}`}
        />
        <Controller
          control={control}
          name="personality"
          render={({ field }) => (
            <Box role="group" aria-labelledby="personality-label" sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
              <Typography
                id="personality-label"
                component="span"
                sx={{ fontSize: 13, lineHeight: "18px", fontWeight: 600, letterSpacing: "0.1px" }}
              >
                Personality traits
              </Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, pt: 0.5 }}>
                {PERSONALITIES.map((trait) => {
                  const selected = field.value.includes(trait);
                  return (
                    <ButtonBase
                      key={trait}
                      aria-pressed={selected}
                      onClick={() =>
                        field.onChange(
                          selected ? field.value.filter((value) => value !== trait) : [...field.value, trait],
                        )
                      }
                      sx={{
                        px: 1.75,
                        py: 0.75,
                        borderRadius: "999px",
                        fontSize: 13,
                        lineHeight: "18px",
                        fontWeight: 600,
                        border: `1px solid ${selected ? color.sageDeep : color.borderSubtle}`,
                        bgcolor: selected ? color.sageDeep : color.white,
                        color: selected ? color.white : color.charcoal,
                        transition: "background-color 120ms ease-out, border-color 120ms ease-out",
                        "&:hover": { borderColor: selected ? color.sageDeep : color.borderStrong },
                        "&:focus-visible": { outline: `2px solid ${color.terracottaHover}`, outlineOffset: 2 },
                      }}
                    >
                      {PERSONALITY_LABEL[trait]}
                    </ButtonBase>
                  );
                })}
              </Box>
            </Box>
          )}
        />
      </Section>

      <Section title="Health & additional details">
        <Box sx={twoColumns}>
          <FormTextField control={control} name="vaccination" label="Vaccination" select slotProps={{ select: menuProps }}>
            {VACCINATION_STATUSES.map((value) => (
              <MenuItem key={value} value={value}>
                {VACCINATION_LABEL[value]}
              </MenuItem>
            ))}
          </FormTextField>
          <FormTextField control={control} name="neutered" label="Neutered / Spayed" select slotProps={{ select: menuProps }}>
            {NEUTERED_STATUSES.map((value) => (
              <MenuItem key={value} value={value}>
                {NEUTERED_LABEL[value]}
              </MenuItem>
            ))}
          </FormTextField>
        </Box>
        <FormTextField
          control={control}
          name="medicalNotes"
          label="Medical notes"
          multiline
          minRows={2}
          placeholder="Vaccine dates, vet checks, or ongoing conditions"
        />
        <Box sx={twoColumns}>
          <FormTextField control={control} name="specialCare" label="Special care" placeholder="e.g. Indoor-only home preferred" />
          <FormTextField control={control} name="rehomingReason" label="Rehoming reason" placeholder="e.g. Moving abroad for work" />
        </Box>
      </Section>

      <Section title="Location & urgency">
        <Box sx={twoColumns}>
          <FormTextField
            control={control}
            name="location.state"
            label="State *"
            select
            slotProps={{ select: { displayEmpty: true, ...menuProps } }}
          >
            <MenuItem value="" disabled>
              Select state
            </MenuItem>
            {INDIAN_STATES.map((state) => (
              <MenuItem key={state} value={state}>
                {state}
              </MenuItem>
            ))}
          </FormTextField>
          <FormTextField control={control} name="location.city" label="City *" placeholder="e.g. Chennai" />
          <FormTextField
            control={control}
            name="urgencyReason"
            label="Urgency reason (optional)"
            placeholder="e.g. Moving out of state next week"
          />
          <FormTextField
            control={control}
            name="urgencyDate"
            label="Urgency expiry date (optional)"
            type="date"
            hint="Urgent listings are highlighted for up to 30 days."
            slotProps={{ htmlInput: { min: dateBounds.min, max: dateBounds.max } }}
          />
        </Box>
      </Section>

      {formError && (
        <Alert severity="error" role="alert">
          {formError.message}
        </Alert>
      )}

      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: 1 }}>
        <Button
          component={Link}
          href={listingLinks.list}
          variant="outlined"
          color="inherit"
          sx={{ minHeight: 46, px: 3, bgcolor: color.white, borderColor: color.borderSubtle }}
        >
          Cancel
        </Button>
        <Button type="submit" variant="contained" loading={formState.isSubmitting} sx={{ minHeight: 46, px: 3 }}>
          {mode === "create" ? "Publish listing" : "Save changes"}
        </Button>
      </Box>
    </Box>
  );
}
