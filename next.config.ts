import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'ynwkhelqhehjlxlhhjfj.storage.ap-south-1.nhost.run',
      },
    ],
  },
};

export default nextConfig;
