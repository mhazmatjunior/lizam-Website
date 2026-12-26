import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ybhzcrqaxtglysnpxcmd.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  // Addresses from before the redesign, so old links and ads keep working.
  async redirects() {
    return [
      { source: "/products/71099", destination: "/products/oct-7", permanent: true },
      { source: "/terms", destination: "/policies/terms", permanent: true },
      { source: "/privacy", destination: "/policies/privacy", permanent: true },
      { source: "/shipping-returns", destination: "/policies/shipping-returns", permanent: true },
      { source: "/complaints", destination: "/policies/complaints", permanent: true },
      { source: "/contact", destination: "/pages/contact", permanent: true },
    ];
  },
};

export default nextConfig;
