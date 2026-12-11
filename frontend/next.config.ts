import type { NextConfig } from 'next';

const apiUrl = process.env.API_URL ?? 'http://localhost:8080';

const config: NextConfig = {
  // A self-contained server for the Docker image (frontend/Dockerfile).
  output: 'standalone',
  // Do not write AGENTS.md files into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // The API, its uploads and the book files are served through this origin,
  // so the session cookie stays first-party and no CORS is needed.
  rewrites: async () =>
    ['/api', '/uploads', '/content'].map((prefix) => ({ source: `${prefix}/:path*`, destination: `${apiUrl}${prefix}/:path*` })),
};

export default config;
