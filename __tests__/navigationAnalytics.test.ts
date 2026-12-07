import { trackNavigationStateChange } from '../src/app/navigation/useNavigationAnalytics';

const mockLog = jest.fn();
jest.mock('../src/shared/analytics/analytics', () => ({
  logAnalyticsEvent: (...args: unknown[]) => mockLog(...args),
}));

describe('screen tracking', () => {
  it('names the screen the way Firebase reads it', () => {
    trackNavigationStateChange({
      index: 0,
      routes: [{ name: 'Main', state: { index: 0, routes: [{ name: 'Life' }] } }],
    } as never);
    expect(mockLog).toHaveBeenCalledWith('screen_view', {
      screen: 'Life',
      screen_name: 'Life',
      screen_class: 'Life',
    });
  });
});
