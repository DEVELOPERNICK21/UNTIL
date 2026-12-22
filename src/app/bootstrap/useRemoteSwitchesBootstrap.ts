import { useEffect } from 'react';
import { AppState } from 'react-native';
import { refreshRemoteSwitches } from '../../shared/remoteSwitches/store';

/** Applies the switches downloaded earlier and downloads again, on launch and on every return. */
export function useRemoteSwitchesBootstrap(): void {
  useEffect(() => {
    void refreshRemoteSwitches();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void refreshRemoteSwitches();
    });
    return () => subscription.remove();
  }, []);
}
