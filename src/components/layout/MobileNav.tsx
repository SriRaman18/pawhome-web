"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import ListSubheader from "@mui/material/ListSubheader";
import Link from "next/link";
import { ACCOUNT_NAV, SITE_NAV, isActive, type NavItem } from "@/config/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Logo } from "./Logo";
import { WithPathname } from "./WithPathname";

/** The menu for small screens: every destination, grouped, in a slide-in drawer. */
export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { status, logout } = useAuth();
  const signedIn = status === "authenticated";

  const renderItems = (items: NavItem[], pathname: string | null) =>
    items.map((item) => {
      const active = isActive(item, pathname);
      return (
        <ListItemButton
          key={item.href}
          component={Link}
          href={item.href}
          onClick={onClose}
          selected={active}
          aria-current={active ? "page" : undefined}
        >
          <ListItemText primary={item.label} />
        </ListItemButton>
      );
    });

  return (
    <Drawer open={open} onClose={onClose} slotProps={{ paper: { sx: { width: 280 } } }}>
      <Box sx={{ p: 2 }}>
        <Logo />
      </Box>
      <Divider />
      <WithPathname
        render={(pathname) => (
          <>
            <List component="nav" aria-label="Main" subheader={<ListSubheader>Explore</ListSubheader>}>
              {renderItems(SITE_NAV, pathname)}
            </List>
            {signedIn && (
              <List component="nav" aria-label="Your account" subheader={<ListSubheader>Your account</ListSubheader>}>
                {renderItems(ACCOUNT_NAV, pathname)}
              </List>
            )}
          </>
        )}
      />
      <Divider />
      <Box sx={{ p: 2, display: "grid", gap: 1 }}>
        {signedIn ? (
          <Button
            variant="outlined"
            onClick={() => {
              onClose();
              void logout();
            }}
          >
            Log out
          </Button>
        ) : (
          <>
            <Button component={Link} href="/register" variant="contained" onClick={onClose}>
              Create account
            </Button>
            <Button component={Link} href="/login" variant="outlined" onClick={onClose}>
              Log in
            </Button>
          </>
        )}
      </Box>
    </Drawer>
  );
}
