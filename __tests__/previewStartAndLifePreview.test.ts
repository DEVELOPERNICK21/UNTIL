import { TrackAppOpenUseCase } from '../src/features/engagement/domain/useCases/TrackAppOpenUseCase';
import { TrackLifeScreenViewedUseCase } from '../src/features/life/domain/useCases/TrackLifeScreenViewedUseCase';
import { SyncTrialPreviewUseCase } from '../src/features/premium/domain/useCases/SyncTrialPreviewUseCase';
import type { ISubscriptionRepository } from '../src/features/premium/domain/ports/ISubscriptionRepository';
import { MS_PER_DAY } from '../src/shared/time/constants';

const START = 1_000_000_000;

function setUp({ premium = false } = {}) {
  const state = { trialStart: null as number | null, opens: 0, lifeUntil: null as number | null };
  const repo = {
    getIsPremium: () => premium,
    getTrialStartDate: () => state.trialStart,
    setTrialStartDate: (ms: number | null) => {
      state.trialStart = ms;
    },
    incrementAppOpenCount: () => ++state.opens,
    setLifeScreenViewed: () => {},
    getLifeUnlockUntil: () => state.lifeUntil,
    setLifeUnlockUntil: (ms: number | null) => {
      state.lifeUntil = ms;
    },
  } as unknown as ISubscriptionRepository;
  const started = jest.fn();
  const sync = new SyncTrialPreviewUseCase(
    repo,
    { getDeviceId: async () => 'device-1' },
    { sync: async () => ({ ok: false }) } as never,
    undefined,
    started,
  );
  return {
    state,
    started,
    open: new TrackAppOpenUseCase(repo, sync),
    visitLife: new TrackLifeScreenViewedUseCase(repo),
  };
}

describe('the in-app preview start', () => {
  it('is reported once, on the first open', () => {
    const { open, started, state } = setUp();
    open.execute(START);
    open.execute(START + MS_PER_DAY);
    expect(started).toHaveBeenCalledTimes(1);
    expect(state.trialStart).toBe(START);
  });

  it('is not reported for Premium, who still get a start date', () => {
    const { open, started, state } = setUp({ premium: true });
    open.execute(START);
    expect(started).not.toHaveBeenCalled();
    expect(state.trialStart).toBe(START);
  });
});

describe('the 24-hour Life preview', () => {
  it('starts at the third open and later opens do not extend it', () => {
    const { open, state } = setUp();
    open.execute(START);
    open.execute(START + 1);
    expect(state.lifeUntil).toBeNull();
    open.execute(START + 2);
    const end = START + 2 + MS_PER_DAY;
    expect(state.lifeUntil).toBe(end);
    open.execute(START + 3);
    open.execute(end + MS_PER_DAY);
    expect(state.lifeUntil).toBe(end);
  });

  it('starts on a first visit to the Life screen and a later visit does not restart it', () => {
    const { visitLife, open, state } = setUp();
    visitLife.execute(START);
    const end = START + MS_PER_DAY;
    expect(state.lifeUntil).toBe(end);
    visitLife.execute(end + 1);
    open.execute(end + 2);
    open.execute(end + 3);
    open.execute(end + 4);
    expect(state.lifeUntil).toBe(end);
  });
});
