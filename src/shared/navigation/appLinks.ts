/**
 * Lets a feature open an `until://open/<Screen>` link without importing the app shell, which owns
 * the list of screens a link may open. app/AppProviders registers the opener here.
 */

type AppLinkOpener = (url: string) => boolean;

let opener: AppLinkOpener | null = null;

export function registerAppLinkOpener(next: AppLinkOpener): void {
  opener = next;
}

export function openAppLink(url: string): boolean {
  return opener?.(url) ?? false;
}
