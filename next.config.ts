import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages:["unpdf","pdfmake"],
  experimental:{serverActions:{bodySizeLimit:"6mb"}},
  output: "standalone",
  devIndicators: false,
  reactStrictMode: false,
};

export default nextConfig;
