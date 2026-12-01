import type { NextConfig } from "next";

// Remote product images: Cloudinary (admin uploads) and, optionally, one extra host from IMAGE_HOST.
// Local images in /public need no configuration.
const extraHost = process.env.IMAGE_HOST?.trim();
const hosts = ["res.cloudinary.com", ...(extraHost && extraHost !== "res.cloudinary.com" ? [extraHost] : [])];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: hosts.map((hostname) => ({ protocol: "https" as const, hostname, pathname: "/**" })),
  },
};

export default nextConfig;
