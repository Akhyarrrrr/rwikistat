/** @type {import('next').NextConfig} */
module.exports = {
  outputFileTracingRoot: __dirname,
  experimental: { cpus: 2 },
  images: { remotePatterns: [
    { protocol: "http", hostname: new URL(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080").hostname },
    { protocol: "http", hostname: "127.0.0.1" },
    { protocol: "https", hostname: "lh3.googleusercontent.com" },
  ] },
};
