import PetsIcon from "@mui/icons-material/Pets";
import Box from "@mui/material/Box";
import Image from "next/image";
import { color } from "@/theme/tokens";

/**
 * A cat photo filling its parent (the parent sets the size and aspect ratio and
 * must be `position: relative`). Listings always have at least one photo, but
 * removed images or old data can leave none, so there is a calm placeholder.
 */
export function CatPhoto({
  url,
  alt,
  sizes,
  preload = false,
}: {
  url: string | null | undefined;
  alt: string;
  /** Tell the browser how wide the image is shown, so it downloads a fitting size. */
  sizes: string;
  preload?: boolean;
}) {
  if (!url) {
    return (
      <Box
        role="img"
        aria-label={`${alt} (no photo)`}
        sx={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          bgcolor: color.surfaceContainer,
          color: color.outline,
          "& svg": { fontSize: 40 },
        }}
      >
        <PetsIcon aria-hidden />
      </Box>
    );
  }
  return <Image src={url} alt={alt} fill sizes={sizes} preload={preload} style={{ objectFit: "cover" }} />;
}
