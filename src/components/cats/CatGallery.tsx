"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { useState } from "react";
import type { Image } from "@/lib/api/types";
import { color, radius } from "@/theme/tokens";
import { CatPhoto } from "./CatPhoto";

/** Main photo (4:3, 20px corners) with a row of 4:3 thumbnails, 4 per row, as in the design. */
export function CatGallery({ photos, name }: { photos: Image[]; name: string }) {
  const [selected, setSelected] = useState(0);
  const current = photos[Math.min(selected, photos.length - 1)];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <Box
        sx={{
          position: "relative",
          aspectRatio: "4 / 3",
          borderRadius: `${radius.lg}px`,
          overflow: "hidden",
          border: `1px solid ${color.borderSubtle}`,
          bgcolor: color.cream,
        }}
      >
        <CatPhoto
          url={current?.url}
          alt={photos.length > 1 ? `Photo ${selected + 1} of ${photos.length} of ${name}` : `Photo of ${name}`}
          sizes="(max-width: 1200px) 100vw, 720px"
          preload
        />
      </Box>

      {photos.length > 1 && (
        <Box role="group" aria-label="Choose a photo" sx={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 1 }}>
          {photos.map((photo, index) => {
            const active = index === selected;
            return (
              <ButtonBase
                key={photo.publicId || photo.url}
                onClick={() => setSelected(index)}
                aria-label={`Show photo ${index + 1}`}
                aria-current={active ? "true" : undefined}
                sx={{
                  position: "relative",
                  aspectRatio: "4 / 3",
                  borderRadius: `${radius.md}px`,
                  overflow: "hidden",
                  border: active ? `2px solid ${color.terracottaHover}` : `1px solid ${color.borderSubtle}`,
                  opacity: active ? 1 : 0.8,
                  "&:hover": { opacity: 1 },
                }}
              >
                <CatPhoto url={photo.url} alt="" sizes="180px" />
              </ButtonBase>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
