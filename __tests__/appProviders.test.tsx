/**
 * The banner's button opens screens through shared/navigation/appLinks. The opener has to be
 * registered by something that runs: Metro runs a file only when it is first used, so registering
 * at the top of deepLinks.ts did nothing on a phone until a deep link had arrived.
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

import { AppProviders } from '../src/app/AppProviders';
import { openAppLink } from '../src/shared/navigation/appLinks';

jest.mock('../src/app/navigation/deepLinks', () => ({ openScreenFromUrl: jest.fn(() => true) }));
jest.mock('../src/app/bootstrap/useRemoteSwitchesBootstrap', () => ({
  useRemoteSwitchesBootstrap: jest.fn(),
}));
jest.mock('../src/shared/platform/widgetSeason', () => ({ pushSeasonWindows: jest.fn() }));
jest.mock('../src/shared/remoteSwitches/useRemoteSwitches', () => ({
  useRemoteSwitches: () => ({ seasonWindows: null }),
}));
jest.mock('../src/shared/theme', () => ({
  ThemeProvider: ({ children }: { children: unknown }) => children,
}));

it('lets features open screens once the app root is mounted', async () => {
  const { openScreenFromUrl } = jest.requireMock('../src/app/navigation/deepLinks');
  expect(openAppLink('until://open/Countdowns')).toBe(false);

  await ReactTestRenderer.act(async () => {
    ReactTestRenderer.create(<AppProviders>{null}</AppProviders>);
  });

  expect(openAppLink('until://open/Countdowns')).toBe(true);
  expect(openScreenFromUrl).toHaveBeenCalledWith('until://open/Countdowns');
});
