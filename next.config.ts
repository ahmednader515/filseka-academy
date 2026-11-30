import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async redirects() { return [
    { source: "/en", destination: "/", permanent: false },
    { source: "/en/:path*", destination: "/:path*", permanent: false },
    { source: "/favicon.ico", destination: "/api/site-assets/favicon", permanent: false },
    { source: "/apple-touch-icon.png", destination: "/api/site-assets/appleIcon", permanent: false },
    { source: "/apple-touch-icon", destination: "/api/site-assets/appleIcon", permanent: false },
    { source: "/site.webmanifest", destination: "/manifest.json", permanent: false },
  ]; },
  outputFileTracingIncludes: { "/api/social-image": ["./public/fonts/static/Cairo-Bold.ttf", "./public/default-share-image.png"] },
  images: {
    /** يشمل أحجام شاشات عالية الدقة حتى يبقى هيرو 100vw حاداً على Retina */
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 2560, 3840],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.r2.dev",
        pathname: "/**",
      },
    ],
  },
  serverExternalPackages: ["@neondatabase/serverless"],
  turbopack: {
    resolveAlias: {
      "next/auth": "next-auth",
      "next-auth/react": "next-auth/react",
    },
  },
  // Public ISR pages use Next.js cache headers; account/course-access pages stay private.
};

export default nextConfig;
