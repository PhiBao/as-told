import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "microphone=(self), camera=(), geolocation=()",
          },
        ],
      },
    ];
  },
  env: {
    NEXT_PUBLIC_AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL ?? "",
    NEXT_PUBLIC_AMPLIFY_BACKEND_PUBLISHABLE_KEY:
      process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? "",
  },
};

export default nextConfig;
