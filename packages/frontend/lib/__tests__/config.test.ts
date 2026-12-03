import { afterEach, describe, expect, it, vi } from 'vitest';

/** Re-import the module, since it picks its address when it loads. */
async function loadConfig(dev: boolean) {
  vi.resetModules();
  vi.stubGlobal('__DEV__', dev);
  return (await import('@/lib/config')).default;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('API config', () => {
  it('reaches Nilo in a release build', async () => {
    expect((await loadConfig(false)).apiUrl).toBe('https://api.nilo.so');
  });

  it('reaches the local Nilo API in development', async () => {
    expect((await loadConfig(true)).apiUrl).toBe('http://localhost:4001');
  });

  // The address is fixed or derived, never configured: an environment variable
  // cannot send a build to another server.
  it('ignores an environment override', async () => {
    vi.stubEnv('EXPO_PUBLIC_API_URL', 'https://example.invalid');
    expect((await loadConfig(false)).apiUrl).toBe('https://api.nilo.so');
  });
});
