
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "static.wixstatic.com" },
    ],
  },
  async redirects() {
    return [
      { source: "/engagement-tray-1", destination: "/engagement-tray", permanent: true },
      { source: "/womenwear", destination: "/women-wear", permanent: true },
      { source: "/kaanchipuram-silk", destination: "/wedding-saree", permanent: true },
      { source: "/kurtis", destination: "/cotton-saree", permanent: true },
      { source: "/accesories", destination: "/accessories", permanent: true },
      { source: "/lenghas", destination: "/lehengas", permanent: true },
      { source: "/kid-s-lenghas", destination: "/kid-s-lehengas", permanent: true },
      { source: "/kid-s-jipha", destination: "/kid-s-jippa", permanent: true },
      { source: "/kid-s-punjabi", destination: "/kid-s-suit", permanent: true },
      { source: "/earing", destination: "/earring", permanent: true },
      { source: "/braclet", destination: "/bracelet", permanent: true },
      { source: "/team-3", destination: "/pottu", permanent: true },
      { source: "/brass-vilaku", destination: "/brass-item", permanent: true },
      { source: "/cash-cary", destination: "/cash-carry", permanent: true },
      { source: "/cotton-lining", destination: "/lining", permanent: true },
      { source: "/panjabi-suits", destination: "/punjabi-suits", permanent: true },
      { source: "/p", destination: "/punjabi-suits", permanent: true },
      { source: "/gents-kurtis", destination: "/gents-kurta", permanent: true },
      { source: "/shirt-1", destination: "/shirt", permanent: true },
      { source: "/cosmatic", destination: "/cosmetic", permanent: true },
      { source: "/trial", destination: "/anarkali-dresses", permanent: true },
      { source: "/general-5", destination: "/additional-service", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
