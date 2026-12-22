import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';

import { homeActionFor } from '../src/features/home/domain/homeAction';
import { HomeActionButton } from '../src/features/home/ui/HomeActionButton';
import type { DailyTask } from '../src/shared/types';

// The theme index pulls in the theme store, which reads AsyncStorage.
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
    removeItem: jest.fn(() => Promise.resolve()),
  },
}));

// The fade behind the button is only paint.
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: () => null,
  Defs: () => null,
  LinearGradient: () => null,
  Rect: () => null,
  Stop: () => null,
}));

// Only the plain text component is needed, not the whole UI kit with its drawings.
jest.mock('../src/shared/ui', () => ({ Text: require('react-native').Text }));

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));

const mockLog = jest.fn();
jest.mock('../src/shared/analytics/analytics', () => ({
  logAnalyticsEvent: (...args: unknown[]) => mockLog(...args),
}));

let mockTasks: DailyTask[] = [];
const mockToggle = jest.fn((id: string) => {
  mockTasks = mockTasks.map(task =>
    task.id === id ? { ...task, completed: !task.completed } : task,
  );
});
jest.mock('../src/features/tasks', () => ({
  useTodayTasks: () => ({ tasks: mockTasks, toggleTask: mockToggle }),
}));

const task = (id: string, title: string, completed = false): DailyTask => ({
  id,
  title,
  completed,
  date: '2026-12-22',
  category: 'work' as DailyTask['category'],
});

describe('homeActionFor', () => {
  it('offers to plan an empty day', () => {
    expect(homeActionFor([])).toEqual({ state: 'plan' });
  });

  it('points at the first open task, in list order', () => {
    const tasks = [task('a', 'Done one', true), task('b', 'Call the bank'), task('c', 'Run')];
    expect(homeActionFor(tasks)).toEqual({
      state: 'next',
      taskId: 'b',
      title: 'Call the bank',
      openCount: 2,
    });
  });

  it('offers to share a finished day', () => {
    expect(homeActionFor([task('a', 'Run', true)])).toEqual({ state: 'done', doneCount: 1 });
  });
});

describe('HomeActionButton', () => {
  const onOpenTasks = jest.fn();
  let tree: ReactTestRenderer.ReactTestRenderer;

  const element = () => (
    <HomeActionButton dayProgress={0.5} bottom={24} onOpenTasks={onOpenTasks} />
  );
  const render = async () => {
    await act(async () => {
      tree = ReactTestRenderer.create(element());
    });
  };
  const words = () =>
    tree.root
      .findAllByType(Text)
      .map(node => [node.props.children].flat().join(''))
      .join(' | ');
  const press = async (label: string) => {
    // The outermost element carrying the press handler is the button itself.
    const [target] = tree.root.findAll(
      node =>
        typeof node.props.onPress === 'function' &&
        node.props.accessibilityRole === 'button' &&
        (String(node.props.accessibilityLabel ?? '').startsWith(label) ||
          node.findAll(child => child.props.children === label).length > 0),
    );
    await act(async () => {
      target.props.onPress();
    });
    await act(async () => tree.update(element()));
  };

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-12-22T12:00:00') });
    jest.clearAllMocks();
    mockTasks = [];
  });
  afterEach(async () => {
    await act(async () => tree.unmount());
    jest.useRealTimers();
  });

  it('opens the task screen when the day has no plan', async () => {
    await render();
    expect(words()).toContain('Plan your day');
    expect(words()).toContain('12h left today. Pick one thing.');
    await press('Plan your day');
    expect(onOpenTasks).toHaveBeenCalledTimes(1);
    expect(mockLog).toHaveBeenCalledWith('home_action_tap', { state: 'plan', control: 'main' });
  });

  it('ticks the next task off and can undo it', async () => {
    mockTasks = [task('a', 'Call the bank'), task('b', 'Run')];
    await render();
    expect(words()).toContain('Next: Call the bank');

    await press('Mark Call the bank done');
    expect(mockToggle).toHaveBeenLastCalledWith('a');
    expect(words()).toContain('Next: Run');

    await press('Done. Tap to undo');
    expect(mockToggle).toHaveBeenLastCalledWith('a');
    expect(words()).toContain('Next: Call the bank');
    expect(words()).not.toContain('Tap to undo');
  });

  it('does not tick the following task off on a quick second tap', async () => {
    mockTasks = [task('a', 'Call the bank'), task('b', 'Run')];
    await render();
    await press('Mark Call the bank done');
    await press('Mark Run done');
    expect(mockToggle).toHaveBeenCalledTimes(1);

    await act(async () => {
      jest.advanceTimersByTime(800);
    });
    await press('Mark Run done');
    expect(mockToggle).toHaveBeenCalledTimes(2);
  });

  it('stops offering undo after a few seconds', async () => {
    mockTasks = [task('a', 'Run')];
    await render();
    await press('Mark Run done');
    expect(words()).toContain('Tap to undo');
    await act(async () => {
      jest.advanceTimersByTime(6100);
    });
    expect(words()).not.toContain('Tap to undo');
  });

  it('shares a finished day, and never records the words of a task', async () => {
    mockTasks = [task('a', 'Secret surgery', true)];
    await render();
    expect(words()).toContain('Share your day');
    await press('Share your day');
    expect(mockNavigate).toHaveBeenCalledWith('ShareSnapshot');
    await press('Add another task');
    expect(onOpenTasks).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(mockLog.mock.calls)).not.toContain('Secret');
  });
});
