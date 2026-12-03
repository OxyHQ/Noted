import { Platform } from 'react-native';

/**
 * Where Noted's server is. Noted has no server of its own: it is Nilo's API
 * (`lib/api/routes.ts`), at one production address and one development address.
 * Neither is read from the environment: both are derived or fixed here, so a
 * build needs no configuration to reach them.
 */

/** Where Nilo's API listens in development. */
const DEV_API_PORT = 4001;

/**
 * The development API, reached on whatever host the app itself was opened from.
 *
 * Hardcoding a machine name here (it was `http://nate:3001`, when Noted had its own server) breaks for everyone
 * who is not on that machine, and in a browser it breaks even there unless the
 * name resolves — which is how local sync and the socket ended up failing while
 * the API was running perfectly well.
 *
 * Deriving it means `localhost:8081` talks to `localhost:4001` and a phone on
 * the LAN opening `192.168.1.x:8081` talks to `192.168.1.x:4001`, with no
 * configuration.
 */
export const DEV_API_BASE_URL =
  Platform.OS === 'web' && typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:${String(DEV_API_PORT)}`
    : `http://localhost:${String(DEV_API_PORT)}`;

/** Nilo's production API: every release build, web, native and OTA. */
export const PROD_API_BASE_URL = 'https://api.nilo.so';

export default {
  apiUrl: __DEV__ ? DEV_API_BASE_URL : PROD_API_BASE_URL,
};
