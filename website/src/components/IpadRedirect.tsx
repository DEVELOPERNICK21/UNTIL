'use client';

import { useEffect } from 'react';

/**
 * iPadOS asks for the desktop version of sites by default and calls itself a Mac, so the server
 * cannot tell an iPad from a computer. Its touch screen can: a Mac has none. Send it to the
 * App Store like any other iPhone or iPad.
 */
export function IpadRedirect({ href }: { href: string }) {
  useEffect(() => {
    if (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) {
      window.location.replace(href);
    }
  }, [href]);
  return null;
}
