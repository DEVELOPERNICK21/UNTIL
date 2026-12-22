/**
 * Lets a feature open an `until://open/<Screen>` link without importing the app shell, which owns
 * the list of screens a link may open and registers itself here (app/navigation/deepLinks).
 */

type AppLinkOpener = (url: string) => boolean;

let opener: AppLinkOpener | null = null;

export function registerAppLinkOpener(next: AppLinkOpener): void {
  opener = next;
}

export function openAppLink(url: string): boolean {
  return opener?.(url) ?? false;
}
