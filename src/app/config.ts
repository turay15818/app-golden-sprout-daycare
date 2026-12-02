import { DEV_HOST, PRODUCTION_HOST } from '@env'

/**
 * Where the app talks to. `demo: true` runs the whole app on built-in sample data with no server (for design work); sign in with any email and the password "demo-password-1".
 * Set DEV_HOST to your computer's LAN address when testing on a physical phone.
 */
export const config = {
  demo: false,
  apiBase: `${__DEV__ ? DEV_HOST : PRODUCTION_HOST}/api/v1/web/parent`,
} as const
