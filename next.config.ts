import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Defaults from create-next-app (Next.js 16): prerender a static shell and stream
  // dynamic parts. Components that read the URL (usePathname, useSearchParams) must
  // therefore sit inside a <Suspense> boundary.
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Every cat and profile photo is served by Cloudinary.
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
};

export default nextConfig;
