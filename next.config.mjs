const supabaseUrl = process.env.SUPABASE_URL

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Photos uploaded in the admin panel.
    remotePatterns: supabaseUrl ? [new URL('/storage/v1/object/public/**', supabaseUrl)] : [],
  },
  experimental: {
    // Photos may be 4 MB; the rest is room for the other form fields.
    serverActions: { bodySizeLimit: '4.4mb' },
  },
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
