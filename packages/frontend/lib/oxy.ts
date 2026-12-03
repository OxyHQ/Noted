import { OxyServices } from '@oxy.so/core';
import { OXY_CLIENT_ID } from './oxy-client-id';

/** Oxy's identity API. One address for every build, so it is not configuration. */
export const OXY_API_URL = 'https://api.oxy.so';

export const oxyServices = new OxyServices({
  baseURL: OXY_API_URL,
  clientId: OXY_CLIENT_ID,
});
