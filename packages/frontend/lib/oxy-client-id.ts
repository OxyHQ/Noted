/**
 * Noted's registered Oxy client id.
 *
 * Its own module, with no React Native import, because it has nothing to do with
 * the platform: `lib/config.ts` needs `Platform` to choose an API URL, and that
 * import is enough to keep this value out of a plain node test.
 */

/**
 * The ApplicationCredential publicKey for the official "Noted" Application
 * (redirect origin https://noted.oxy.so), required by `@oxy.so/services` for the
 * device sign-in / SSO cold boot. An `oxy_dk_` public key is public and safe to
 * commit.
 *
 * It is a constant, not an environment variable. It used to be read from
 * `EXPO_PUBLIC_OXY_CLIENT_ID`, which `deploy-cloudflare.yml` filled from a
 * repository variable; when that variable did not exist GitHub substituted an
 * EMPTY STRING and the live bundle shipped with no client id (every sign-in
 * answered "missing clientId"). A value that is the same in every build has
 * nothing to configure, and a build can no longer ship without it.
 *
 * Two files that cannot import this module repeat it, and a test pins them to it:
 * the `withOxyUpdates` plugin in `app.json` and `publish-update.yml`.
 */
export const OXY_CLIENT_ID = 'oxy_dk_6850133a8633e1941722ad912766db4c60985f1102eaf658';
