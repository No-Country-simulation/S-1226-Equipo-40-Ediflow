/**
 * Purpose: Read the active UI locale on the server from the locale cookie.
 * Inputs: Incoming request cookies via Next.js headers API.
 * Outputs: Validated Locale ('es' | 'en') defaulting to DEFAULT_LOCALE.
 */

import { cookies } from 'next/headers';
import { DEFAULT_LOCALE, LOCALE_COOKIE_NAME, type Locale } from './index';

/**
 * Resolves the user's selected locale from cookies on the server.
 *
 * @returns The active Locale ('es' or 'en').
 */
export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const value = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  return value === 'en' ? 'en' : DEFAULT_LOCALE;
}
