import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { OXY_CLIENT_ID } from '@/lib/oxy-client-id';

const root = resolve(import.meta.dirname, '../../../..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

describe('OXY_CLIENT_ID', () => {
  it('is an Oxy application public key', () => {
    expect(OXY_CLIENT_ID).toMatch(/^oxy_dk_[0-9a-f]{48}$/);
  });

  // It is a constant, not configuration: the build that read it from a
  // repository variable shipped without it once, and every sign-in answered
  // "missing clientId".
  it('is not read from the environment', () => {
    expect(read('packages/frontend/lib/oxy-client-id.ts')).not.toMatch(/process\.env/);
  });

  // The two files that cannot import the module carry their own copy; a copy
  // that drifts would put the OTA manifest and the app on different clients.
  it('is the client id the Oxy Updates plugin in app.json writes into the manifest', () => {
    const app = JSON.parse(read('packages/frontend/app.json')) as {
      expo: { plugins: unknown[] };
    };
    const plugin = app.expo.plugins.find(
      (entry): entry is [string, { clientId: string }] =>
        Array.isArray(entry) && entry[0] === '@oxy.so/app-preset/plugin/withOxyUpdates',
    );
    expect(plugin?.[1].clientId).toBe(OXY_CLIENT_ID);
  });

  it('is the client id publish-update.yml publishes OTA updates with', () => {
    const workflow = read('.github/workflows/publish-update.yml');
    expect(workflow).toMatch(new RegExp(`^\\s+OXY_CLIENT_ID: ${OXY_CLIENT_ID}$`, 'm'));
  });
});
