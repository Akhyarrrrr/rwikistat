import { adminClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

// Same origin as the page: /api/auth is proxied to the API server.
export const authClient = createAuthClient({ plugins: [adminClient()] });
