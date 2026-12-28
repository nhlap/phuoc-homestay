import type { NextConfig } from "next";

const API = process.env.API_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${API}/api/:path*` },
      { source: "/media/uploads/:path*", destination: `${API}/media/uploads/:path*` },
    ];
  },
};

export default nextConfig;
