/**
 * What the big button on Home offers: the next step for today. Nothing planned yet means plan the
 * day, an open task means do that one, and a finished list means share the day.
 */

import type { DailyTask } from '../../../shared/types';

export type HomeAction =
  | { state: 'plan' }
  | { state: 'next'; taskId: string; title: string; openCount: number }
  | { state: 'done'; doneCount: number };

/** `tasks` are today's, in the order the list shows them. */
export function homeActionFor(tasks: readonly DailyTask[]): HomeAction {
  const next = tasks.find(task => !task.completed);
  if (next) {
    return {
      state: 'next',
      taskId: next.id,
      title: next.title,
      openCount: tasks.filter(task => !task.completed).length,
    };
  }
  return tasks.length > 0 ? { state: 'done', doneCount: tasks.length } : { state: 'plan' };
}
