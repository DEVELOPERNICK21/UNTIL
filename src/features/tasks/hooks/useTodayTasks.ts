/**
 * useTodayTasks - today's whole list and the way to tick one off, for surfaces outside the task
 * screens (the Home button). Follows the date over midnight.
 */

import { useTodayIso } from '../../../shared/hooks/useTodayIso';
import { useDailyTasks } from './useDailyTasks';

export function useTodayTasks() {
  const today = useTodayIso();
  const { tasks, toggleTask } = useDailyTasks(today);
  return { tasks, toggleTask };
}
