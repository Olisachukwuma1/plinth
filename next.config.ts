import type { NextConfig } from "next";

// Remote product images are only allowed from this host (set IMAGE_HOST in the environment).
// Local images in /public need no configuration.
const imageHost = process.env.IMAGE_HOST?.trim();

const nextConfig: NextConfig = {
  images: {
    remotePatterns: imageHost ? [{ protocol: "https", hostname: imageHost, pathname: "/**" }] : [],
  },
};

export default nextConfig;
