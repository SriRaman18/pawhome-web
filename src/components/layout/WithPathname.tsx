"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

/**
 * Gives `render` the current pathname, for highlighting the active link.
 *
 * With Cache Components, a component that reads the URL (usePathname) must be inside
 * a <Suspense> boundary. The fallback renders the same UI with no active link, so the
 * prerendered page already shows the full navigation.
 */
export function WithPathname({ render }: { render: (pathname: string | null) => ReactNode }) {
  return (
    <Suspense fallback={render(null)}>
      <PathnameReader render={render} />
    </Suspense>
  );
}

function PathnameReader({ render }: { render: (pathname: string | null) => ReactNode }) {
  const pathname = usePathname();
  return render(pathname);
}
