import { getString, setString } from '../../../shared/persistence/mmkv';
import { STORAGE_KEYS } from '../../../shared/persistence/schema';

export function dismissedBannerId(): string | null {
  return getString(STORAGE_KEYS.HOME_BANNER_DISMISSED) ?? null;
}

export function recordBannerDismissed(id: string): void {
  setString(STORAGE_KEYS.HOME_BANNER_DISMISSED, id);
}
