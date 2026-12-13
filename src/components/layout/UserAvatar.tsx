import Avatar from "@mui/material/Avatar";
import { color } from "@/theme/tokens";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.charAt(0) ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
  return `${first}${last}`.toUpperCase();
}

/** A profile photo, or the person's initials on sage (as in the designs) when there is none. */
export function UserAvatar({
  name,
  photoUrl,
  size = 36,
  ring = false,
}: {
  name: string;
  photoUrl?: string | null;
  size?: number;
  /** A 2px sage ring: the header shows it while you are on your profile. */
  ring?: boolean;
}) {
  return (
    <Avatar
      src={photoUrl ?? undefined}
      alt={name}
      sx={{
        width: size,
        height: size,
        bgcolor: color.sageSoft,
        color: color.sageDeep,
        fontSize: Math.round(size * 0.38),
        fontWeight: 700,
        border: ring ? `2px solid ${color.sageDeep}` : "none",
      }}
    >
      {initials(name)}
    </Avatar>
  );
}
