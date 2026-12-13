"use client";

import AddIcon from "@mui/icons-material/AddRounded";
import CloseIcon from "@mui/icons-material/CloseRounded";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import CircularProgress from "@mui/material/CircularProgress";
import Typography from "@mui/material/Typography";
import Image from "next/image";
import { useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent } from "react";
import { visuallyHidden } from "@/lib/a11y";
import { toAppError } from "@/lib/api/errors";
import { checkImageFile, uploadImage } from "@/lib/api/users";
import { MAX_PHOTOS } from "@/lib/validation/listing";
import { color } from "@/theme/tokens";

/**
 * One tile. A photo is uploaded to Cloudinary as soon as it is chosen (so publishing is
 * quick); the listing only stores its `publicId`. Existing photos start as "ready".
 */
export type PhotoItem = {
  key: string;
  status: "uploading" | "ready" | "failed";
  publicId: string | null;
  /** Cloudinary URL once uploaded, or a local preview while uploading. */
  url: string | null;
  progress: number;
  error: string | null;
};

export function photosFromListing(photos: { publicId: string; url: string }[]): PhotoItem[] {
  return photos.map((photo) => ({
    key: photo.publicId,
    status: "ready",
    publicId: photo.publicId,
    url: photo.url,
    progress: 100,
    error: null,
  }));
}

let nextKey = 0;

const roundButton = {
  width: 28,
  height: 28,
  borderRadius: "50%",
  bgcolor: "rgba(43, 39, 36, 0.8)",
  color: color.ivory,
  "& svg": { fontSize: 16 },
  "&:hover": { bgcolor: color.charcoal },
  "&:focus-visible": { outline: `2px solid ${color.white}`, outlineOffset: 1 },
} as const;

/**
 * The "Photos *" card body: 1–5 photos, the first is the cover.
 * Reorder by dragging a tile, or focus its grip button and press the arrow keys.
 */
export function PhotoManager({
  photos,
  onChange,
  error,
}: {
  photos: PhotoItem[];
  /** Receives an updater, because uploads finish at different times. */
  onChange: (update: (current: PhotoItem[]) => PhotoItem[]) => void;
  error?: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const gripRefs = useRef(new Map<string, HTMLButtonElement>());
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [pickError, setPickError] = useState<string | null>(null);

  const patch = (key: string, changes: Partial<PhotoItem>) =>
    onChange((current) => current.map((item) => (item.key === key ? { ...item, ...changes } : item)));

  async function upload(key: string, file: File) {
    try {
      const { publicId, url } = await uploadImage(file, "cat", (progress) => patch(key, { progress }));
      patch(key, { status: "ready", publicId, url, progress: 100 });
    } catch (caught) {
      patch(key, { status: "failed", error: toAppError(caught).message });
    }
  }

  function onFilesChosen(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = ""; // allow choosing the same file again
    setPickError(null);

    const room = MAX_PHOTOS - photos.length;
    const accepted: { item: PhotoItem; file: File }[] = [];
    const problems: string[] = [];
    for (const file of files) {
      const problem = checkImageFile(file);
      if (problem) {
        problems.push(`${file.name}: ${problem}`);
      } else if (accepted.length < room) {
        accepted.push({
          file,
          item: {
            key: `new-${(nextKey += 1)}`,
            status: "uploading",
            publicId: null,
            url: null,
            progress: 0,
            error: null,
          },
        });
      }
    }
    if (files.length - problems.length > room) problems.push(`Only ${MAX_PHOTOS} photos can be added.`);
    if (problems.length > 0) setPickError(problems.join(" "));
    if (accepted.length === 0) return;

    onChange((current) => [...current, ...accepted.map(({ item }) => item)]);
    for (const { item, file } of accepted) void upload(item.key, file);
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= photos.length || from === to) return;
    const moved = photos[from];
    onChange((current) => {
      const next = [...current];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
    setAnnouncement(`Photo moved to position ${to + 1} of ${photos.length}${to === 0 ? ", now the cover photo" : ""}.`);
    // Keep keyboard focus on the grip of the photo that moved.
    requestAnimationFrame(() => gripRefs.current.get(moved.key)?.focus());
  }

  function onGripKey(event: KeyboardEvent, index: number) {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    move(index, index + step);
  }

  function onDrop(event: DragEvent, index: number) {
    event.preventDefault();
    const from = photos.findIndex((item) => item.key === dragKey);
    setDragKey(null);
    if (from >= 0) move(from, index);
  }

  const message = error ?? pickError;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Box
        component="ul"
        aria-label="Listing photos"
        sx={{
          listStyle: "none",
          m: 0,
          p: 0,
          display: "grid",
          gap: 1,
          gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(5, 1fr)" },
        }}
      >
        {photos.map((item, index) => (
          <Box
            component="li"
            key={item.key}
            draggable
            onDragStart={(event: DragEvent) => {
              setDragKey(item.key);
              event.dataTransfer.effectAllowed = "move";
            }}
            onDragEnd={() => setDragKey(null)}
            onDragOver={(event: DragEvent) => event.preventDefault()}
            onDrop={(event: DragEvent) => onDrop(event, index)}
            aria-label={`Photo ${index + 1}${index === 0 ? ", cover" : ""}`}
            sx={{
              position: "relative",
              aspectRatio: "1 / 1",
              borderRadius: "12px",
              overflow: "hidden",
              border: `1px solid ${item.status === "failed" ? color.error : color.borderSubtle}`,
              bgcolor: color.surfaceContainer,
              opacity: dragKey === item.key ? 0.5 : 1,
              cursor: "grab",
            }}
          >
            {item.url && (
              <Image
                src={item.url}
                alt=""
                fill
                sizes="(min-width: 600px) 170px, 50vw"
                style={{ objectFit: "cover" }}
                draggable={false}
              />
            )}

            {item.status === "uploading" && (
              <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", bgcolor: color.surfaceContainer }}>
                <CircularProgress
                  variant={item.progress > 0 ? "determinate" : "indeterminate"}
                  value={item.progress}
                  size={36}
                  aria-label={`Uploading photo ${index + 1}`}
                />
              </Box>
            )}
            {item.status === "failed" && (
              <Box
                sx={{
                  position: "absolute",
                  inset: 0,
                  p: 1.5,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 0.5,
                  textAlign: "center",
                  bgcolor: color.errorContainer,
                  color: color.error,
                }}
              >
                <ErrorOutlineIcon aria-hidden />
                <Typography variant="caption" sx={{ color: "inherit" }}>
                  Upload failed. Remove it and try again.
                </Typography>
              </Box>
            )}

            <Box
              component="span"
              sx={{
                position: "absolute",
                top: 8,
                left: 8,
                px: index === 0 ? 1.25 : 1,
                py: 0.25,
                borderRadius: "999px",
                bgcolor: color.charcoal,
                color: color.ivory,
                fontSize: 12,
                lineHeight: "16px",
                fontWeight: 500,
              }}
            >
              {index === 0 ? "1 · Cover" : index + 1}
            </Box>

            <Box sx={{ position: "absolute", bottom: 8, right: 8, display: "flex", gap: 0.5 }}>
              {photos.length > 1 && (
                <ButtonBase
                  ref={(node: HTMLButtonElement | null) => {
                    if (node) gripRefs.current.set(item.key, node);
                    else gripRefs.current.delete(item.key);
                  }}
                  aria-label={`Reorder photo ${index + 1}. Use the arrow keys to move it.`}
                  onKeyDown={(event) => onGripKey(event, index)}
                  sx={{ ...roundButton, cursor: "grab" }}
                >
                  <DragIndicatorIcon aria-hidden />
                </ButtonBase>
              )}
              <ButtonBase
                aria-label={`Remove photo ${index + 1}`}
                onClick={() => {
                  onChange((current) => current.filter((other) => other.key !== item.key));
                  setAnnouncement(`Photo ${index + 1} removed.`);
                }}
                sx={roundButton}
              >
                <CloseIcon aria-hidden />
              </ButtonBase>
            </Box>
          </Box>
        ))}

        {photos.length < MAX_PHOTOS && (
          <Box component="li" sx={{ aspectRatio: "1 / 1" }}>
            <ButtonBase
              onClick={() => inputRef.current?.click()}
              sx={{
                width: "100%",
                height: "100%",
                px: 1,
                borderRadius: "12px",
                border: `2px dashed ${color.borderStrong}`,
                bgcolor: color.white,
                display: "flex",
                flexDirection: "column",
                gap: 0.5,
                textAlign: "center",
                transition: "border-color 120ms ease-out",
                "&:hover": { borderColor: color.terracotta },
                "&:focus-visible": { outline: `2px solid ${color.terracottaHover}`, outlineOffset: 2 },
              }}
            >
              <AddIcon aria-hidden sx={{ color: color.terracottaHover, fontSize: 26 }} />
              <Typography sx={{ fontSize: 13, lineHeight: "18px", fontWeight: 600, color: color.terracottaHover }}>
                Add photo
              </Typography>
              <Typography variant="caption" color="text.secondary">
                JPG, PNG or WebP · max 2 MB
              </Typography>
            </ButtonBase>
          </Box>
        )}
      </Box>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={onFilesChosen}
        aria-label="Choose cat photos"
      />

      {message && (
        <Typography role="alert" variant="caption" sx={{ color: color.error }}>
          {message}
        </Typography>
      )}
      {/* Tells screen-reader users what a move or removal did. */}
      <Box aria-live="polite" sx={visuallyHidden}>
        {announcement}
      </Box>
    </Box>
  );
}
