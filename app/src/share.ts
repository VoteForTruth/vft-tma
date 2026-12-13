import { isTMA, shareURL } from '@tma.js/sdk-react';

import { config } from './config';

// The web link of a statement: the main one to share, it opens for anyone,
// with or without Telegram (in Telegram's own share dialog too).
export function statementLink(address: string): string {
  return `${window.location.origin}/#/s/${address}`;
}

// The same statement in the Mini App (t.me/<bot>?startapp=<address>), for
// those whose wallet is in Telegram; empty if the build has no bot link.
export function telegramLink(address: string): string {
  return config.appLink ? `${config.appLink}?startapp=${address}` : '';
}

// Opens the Telegram share dialog, or copies the link in a regular browser.
// Returns true if the link was copied.
export async function shareStatement(
  address: string,
  text: string,
): Promise<boolean> {
  const link = statementLink(address);
  if (isTMA() && shareURL.isAvailable()) {
    shareURL(link, text);
    return false;
  }
  await navigator.clipboard.writeText(link);
  return true;
}
