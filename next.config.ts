import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ['pdfkit'],
  allowedDevOrigins: ['192.168.0.161', '192.168.0.115', '192.168.0.116', 'localhost'],
};

export default nextConfig;
