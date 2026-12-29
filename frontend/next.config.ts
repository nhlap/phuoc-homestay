import type { NextConfig } from "next";

// Khi có DATABASE_URL (trên Vercel), Next.js Route Handlers nối thẳng Neon PostgreSQL.
// Chỉ proxy sang Express backend (API_URL) khi chạy local không dùng DATABASE_URL.
const API = process.env.DATABASE_URL ? undefined : process.env.API_URL;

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
