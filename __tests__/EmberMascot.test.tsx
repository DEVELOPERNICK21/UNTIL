import React from 'react';
import { AppState, Image, Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { EmberMascot } from '../src/shared/ui/EmberMascot';
import { EMBER_POSE_IMAGES, type EmberPose } from '../src/shared/ui/emberPose';
import { emitEmberReaction } from '../src/shared/ui/emberReactions';
import { SEASON_LOOKS } from '../src/shared/ui/season';

// The theme index pulls in the theme store, which reads AsyncStorage.
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
    removeItem: jest.fn(() => Promise.resolve()),
  },
}));

/** Lets the reduce motion lookup settle, like it does on a device. */
async function render(element: React.ReactElement) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(element);
  });
  return tree;
}

function pressable(tree: ReactTestRenderer.ReactTestRenderer) {
  return tree.root.findByProps({ accessibilityRole: 'button' });
}

function pose(tree: ReactTestRenderer.ReactTestRenderer): EmberPose | undefined {
  const source = tree.root.findByType(Image).props.source;
  return (Object.keys(EMBER_POSE_IMAGES) as EmberPose[]).find(
    name => EMBER_POSE_IMAGES[name] === source,
  );
}

function bubbleText(tree: ReactTestRenderer.ReactTestRenderer) {
  return tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .filter(text => typeof text === 'string' && text.includes('left today'));
}

beforeEach(() => {
  // An ordinary day: on holiday dates Ember also wears a hat (see the last tests).
  jest.useFakeTimers({ now: new Date(2026, 5, 15, 12) });
  // Jest mocks AppState.currentState as a function; on a device it is 'active' while the app is open.
  (AppState as { currentState: unknown }).currentState = 'active';
});

afterEach(() => {
  jest.useRealTimers();
});

describe('EmberMascot', () => {
  it('draws at every size and time of day without crashing', async () => {
    for (const progress of [0, 0.1, 0.3, 0.5, 0.7, 0.9, 0.97, 1]) {
      for (const size of [28, 42, 56, 80]) {
        const tree = await render(<EmberMascot progress={progress} size={size} />);
        expect(tree.toJSON()).not.toBeNull();
        act(() => tree.unmount());
      }
    }
  });

  it('rests in the pose that matches the time of day', async () => {
    const expected: [number, EmberPose][] = [
      [0.05, 'wave'],
      [0.3, 'happy'],
      [0.5, 'idle'],
      [0.75, 'proud'],
      [0.9, 'calm'],
      [0.97, 'sleepy'],
    ];
    for (const [progress, name] of expected) {
      const tree = await render(<EmberMascot progress={progress} />);
      expect(pose(tree)).toBe(name);
      act(() => tree.unmount());
    }
  });

  it('keeps the picture out of the screen reader and speaks for itself', async () => {
    const tree = await render(<EmberMascot progress={0.5} />);
    expect(pressable(tree).props.accessibilityLabel).toContain('12h left today');
    expect(
      pressable(tree).props.accessibilityActions.map((a: { name: string }) => a.name),
    ).toContain('timeLeft');
    expect(tree.root.findByType(Image).props.accessible).toBe(false);
    act(() => tree.unmount());
  });

  it('calls onInteract and changes face when tapped, then settles back', async () => {
    const onInteract = jest.fn();
    const tree = await render(<EmberMascot progress={0.5} onInteract={onInteract} />);
    expect(pose(tree)).toBe('idle');
    act(() => pressable(tree).props.onPress());
    expect(onInteract).toHaveBeenCalledTimes(1);
    expect(pose(tree)).toBe('happy');
    act(() => {
      jest.advanceTimersByTime(1300);
    });
    expect(pose(tree)).toBe('idle');
    act(() => tree.unmount());
  });

  it('shows a new face on each tap, and cheers after five quick taps', async () => {
    const tree = await render(<EmberMascot progress={0.5} />);
    const faces: (EmberPose | undefined)[] = [];
    for (let i = 0; i < 4; i++) {
      act(() => pressable(tree).props.onPress());
      faces.push(pose(tree));
    }
    expect(faces.slice(0, 3)).toEqual(['happy', 'proud', 'wave']);
    act(() => pressable(tree).props.onPress());
    expect(pose(tree)).toBe('cheer');
    act(() => tree.unmount());
  });

  it('hands the time left to the parent when held, if the parent listens', async () => {
    const onLongPress = jest.fn();
    const tree = await render(<EmberMascot progress={0.75} onLongPress={onLongPress} />);
    act(() => pressable(tree).props.onLongPress());
    expect(onLongPress).toHaveBeenCalledWith('6h left today');
    expect(bubbleText(tree)).toEqual([]);
    expect(pose(tree)).toBe('curious');
    act(() => tree.unmount());
  });

  it('shows its own bubble when held and nobody else is listening', async () => {
    const tree = await render(<EmberMascot progress={0.75} />);
    act(() => pressable(tree).props.onLongPress());
    expect(bubbleText(tree)).toEqual(['6h left today']);
    act(() => {
      jest.advanceTimersByTime(3500);
    });
    expect(bubbleText(tree)).toEqual([]);
    act(() => tree.unmount());
  });

  it('does nothing when it is not interactive', async () => {
    const onInteract = jest.fn();
    const tree = await render(<EmberMascot interactive={false} onInteract={onInteract} />);
    expect(tree.root.findAllByProps({ accessibilityRole: 'button' })).toHaveLength(0);
    act(() => tree.unmount());
  });

  it('reacts to the app only when it is reactive', async () => {
    const quiet = await render(<EmberMascot progress={0.5} />);
    const lively = await render(<EmberMascot progress={0.5} reactive />);
    act(() => emitEmberReaction('cheer'));
    expect(pose(quiet)).toBe('idle');
    expect(pose(lively)).toBe('cheer');
    act(() => {
      jest.advanceTimersByTime(1600);
    });
    expect(pose(lively)).toBe('idle');
    act(() => emitEmberReaction('wow'));
    expect(pose(lively)).toBe('proud');
    act(() => quiet.unmount());
    act(() => lively.unmount());
    // Nobody is listening any more.
    expect(() => emitEmberReaction('cheer')).not.toThrow();
  });

  it('stops touching its state once it is gone', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const tree = await render(<EmberMascot reactive />);
    act(() => pressable(tree).props.onPress());
    act(() => pressable(tree).props.onLongPress());
    act(() => tree.unmount());
    act(() => {
      jest.advanceTimersByTime(60000);
      emitEmberReaction('cheer');
    });
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('can be paused without losing its place', async () => {
    const tree = await render(<EmberMascot paused />);
    act(() => {
      jest.advanceTimersByTime(20000);
    });
    expect(tree.toJSON()).not.toBeNull();
    act(() => tree.unmount());
  });

  it('wears no hat on an ordinary day', async () => {
    const tree = await render(<EmberMascot progress={0.5} />);
    expect(tree.root.findAllByType(Image)).toHaveLength(1);
    act(() => tree.unmount());
  });

  it.each([
    ['christmas', new Date(2026, 11, 22, 12)],
    ['newyear', new Date(2027, 0, 2, 12)],
  ] as const)('wears the %s hat over whatever pose it is in', async (season, date) => {
    jest.setSystemTime(date);
    const tree = await render(<EmberMascot progress={0.5} />);
    const [body, hat] = tree.root.findAllByType(Image);
    expect(body.props.source).toBe(EMBER_POSE_IMAGES.idle);
    expect(hat.props.source).toBe(SEASON_LOOKS[season].hat);
    expect(hat.props.accessible).toBe(false);
    act(() => tree.unmount());
  });
});
