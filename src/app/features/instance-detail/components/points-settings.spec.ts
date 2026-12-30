import type { PointsSettings } from '../../../shared/miner-types';
import { presetOf } from './points-settings';

describe('presetOf', () => {
  // The defaults of the backend, see PointsSettings.kt.
  const defaults = {
    bet_strategy: 'smart',
    bet_percent: 5,
    bet_max_points: 50_000,
    bet_min_balance: 20_000,
    bet_max_users: 800,
  } as PointsSettings;

  it('knows the presets, and that other numbers are none', () => {
    expect(presetOf(defaults)).toBe('balanced');
    expect(presetOf({ ...defaults, bet_percent: 6 })).toBeUndefined();
  });
});
