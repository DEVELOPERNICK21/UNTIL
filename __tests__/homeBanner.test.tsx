/**
 * The banner on Home: shown only while it is on, closed for good once closed, and able to open
 * only what the parser let through.
 */
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Linking, Text } from 'react-native';

const mockStorage = new Map<string, string>();
jest.mock('../src/shared/persistence/mmkv', () => ({
  getString: (key: string) => mockStorage.get(key),
  setString: (key: string, value: string) => mockStorage.set(key, value),
}));

// The theme index pulls in the theme store, which reads AsyncStorage.
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
    removeItem: jest.fn(() => Promise.resolve()),
  },
}));

jest.mock('../src/shared/ui', () => ({
  Text: require('react-native').Text,
  GlassCard: require('react-native').View,
}));

const mockLog = jest.fn();
jest.mock('../src/shared/analytics/analytics', () => ({
  logAnalyticsEvent: (...args: unknown[]) => mockLog(...args),
}));

import { HomeBanner } from '../src/features/home/ui/HomeBanner';
import { registerAppLinkOpener } from '../src/shared/navigation/appLinks';
import { refreshRemoteSwitches } from '../src/shared/remoteSwitches/store';

const openAppLink = jest.fn(() => true);
registerAppLinkOpener(openAppLink);

const publish = (banner: unknown) =>
  act(async () => {
    await refreshRemoteSwitches({
      activate: async () => ({ home_banner: banner ? JSON.stringify(banner) : '' }),
      fetch: async () => {},
    });
  });

async function render() {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(<HomeBanner />);
  });
  return tree;
}

const words = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(node => node.props.children);

const press = (tree: ReactTestRenderer.ReactTestRenderer, label: string) =>
  act(async () => {
    tree.root.findByProps({ accessibilityLabel: label }).props.onPress();
  });

const banner = {
  id: 'ny',
  title: 'Happy New Year',
  body: 'One year in weeks.',
  button: { label: 'See my life', link: 'until://open/Life' },
};

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 28, 12) });
  mockStorage.delete('home.bannerDismissed');
  mockLog.mockClear();
  openAppLink.mockClear();
  await publish(null);
});

afterEach(() => jest.useRealTimers());

describe('HomeBanner', () => {
  it('is nothing until the server sends a banner', async () => {
    const tree = await render();
    expect(tree.toJSON()).toBeNull();

    await publish(banner);
    expect(words(tree)).toEqual(expect.arrayContaining(['Happy New Year', 'One year in weeks.']));
    expect(mockLog).toHaveBeenCalledWith('home_banner_shown', { banner_id: 'ny' });
  });

  it('is nothing outside its dates', async () => {
    await publish({ ...banner, from: '2027-01-01' });
    expect((await render()).toJSON()).toBeNull();
  });

  it('opens an app screen from its button', async () => {
    await publish(banner);
    const tree = await render();

    await press(tree, 'See my life');

    expect(openAppLink).toHaveBeenCalledWith('until://open/Life');
    expect(mockLog).toHaveBeenCalledWith('home_banner_tap', { banner_id: 'ny' });
  });

  it('opens a store or website link outside the app', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const link = 'https://apps.apple.com/app/id6813366004';
    await publish({ ...banner, button: { label: 'Rate', link } });

    await press(await render(), 'Rate');

    expect(openURL).toHaveBeenCalledWith(link);
    expect(openAppLink).not.toHaveBeenCalled();
    openURL.mockRestore();
  });

  it('stays closed once closed, until a banner with a new id arrives', async () => {
    await publish(banner);
    const tree = await render();

    await press(tree, 'Close');
    expect(tree.toJSON()).toBeNull();
    expect((await render()).toJSON()).toBeNull();
    expect(mockLog).toHaveBeenCalledWith('home_banner_dismiss', { banner_id: 'ny' });

    await publish({ ...banner, id: 'ny-2' });
    expect(words(tree)).toContain('Happy New Year');
  });
});
