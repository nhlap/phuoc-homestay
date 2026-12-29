import type { NextConfig } from "next";

const API = process.env.API_URL;

const nextConfig: NextConfig = {
  async rewrites() {
    if (!API) return [];
    return [
      { source: "/api/:path*", destination: `${API}/api/:path*` },
      { source: "/media/uploads/:path*", destination: `${API}/media/uploads/:path*` },
    ];
  },
};

export default nextConfig;
