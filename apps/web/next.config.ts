import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // the browser calls /graphql on the website, which forwards it to the gateway
  rewrites: async () => [{ source: "/graphql", destination: "http://localhost:4000/" }],
  /* config options here */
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
