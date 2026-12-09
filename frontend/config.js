import { localServiceUrl } from './lib/local-service-url.mjs';
const config = { API_URL: localServiceUrl(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080") };
export default config;
