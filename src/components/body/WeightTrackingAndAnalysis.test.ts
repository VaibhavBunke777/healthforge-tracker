import { describe, it, expect } from 'vitest';
import { calculateMovingAverages, analyzeRecompTrend } from '../../utils/recompInsights';
import { DBDailyMetric } from '../../database/db';
import { NutritionTargets } from '../../types/goals';

describe('Weight Tracking & Analysis Over Time (Multi-User Vaibhav & Manav)', () => {
  const mockTargets: NutritionTargets = {
    calories: 2200,
    protein: 140,
    carbs: 250,
    fat: 70,
    fiber: 30,
    waterMl: 3000,
  };

  describe('7-Day & 30-Day Moving Averages', () => {
    it('calculates 7-day moving averages accurately to smooth out water weight noise', () => {
      // 10 days of weigh-ins with natural day-to-day water weight spikes
      const dailyWeighIns = [
        { date: '2026-08-25', weightKg: 80.0 },
        { date: '2026-08-26', weightKg: 80.4 }, // salt/water spike
        { date: '2026-08-27', weightKg: 79.8 },
        { date: '2026-08-28', weightKg: 79.6 },
        { date: '2026-08-29', weightKg: 79.9 },
        { date: '2026-08-30', weightKg: 79.3 },
        { date: '2026-08-31', weightKg: 79.1 }, // 7th day
        { date: '2026-09-01', weightKg: 78.9 },
        { date: '2026-09-02', weightKg: 78.7 },
        { date: '2026-09-03', weightKg: 78.5 },
      ];

      const result = calculateMovingAverages(dailyWeighIns);

      expect(result).toHaveLength(10);
      expect(result[0].weight).toBe(80.0);
      expect(result[0].movingAvg7).toBe(80.0); // 1-day average

      // Check day 7 (index 6: 2026-08-31) -> avg of first 7 entries:
      // (80.0 + 80.4 + 79.8 + 79.6 + 79.9 + 79.3 + 79.1) / 7 = 558.1 / 7 = 79.73
      expect(result[6].movingAvg7).toBe(79.73);

      // Check day 10 (index 9: 2026-09-03) -> avg of entries from index 3 to 9:
      // (79.6 + 79.9 + 79.3 + 79.1 + 78.9 + 78.7 + 78.5) / 7 = 554.0 / 7 = 79.14
      expect(result[9].movingAvg7).toBe(79.14);
      expect(result[9].weight).toBe(78.5);
    });

    it('handles missing weight entries gracefully', () => {
      const dataWithGaps = [
        { date: '2026-09-01', weightKg: 78.5 },
        { date: '2026-09-02', weightKg: undefined },
        { date: '2026-09-03', weightKg: 78.1 },
      ];

      const result = calculateMovingAverages(dataWithGaps);
      expect(result).toHaveLength(3);
      expect(result[0].movingAvg7).toBe(78.5);
      expect(result[1].weight).toBeUndefined();
      expect(result[1].movingAvg7).toBe(78.5);
      expect(result[2].movingAvg7).toBe(78.3); // avg of 78.5 and 78.1
    });
  });

  describe('Recomposition & Fat Loss Trend Engine', () => {
    it('detects decreasing weight trend when 7-day average drops sustainably', () => {
      const metrics: DBDailyMetric[] = [
        { date: '2026-08-25', weightKg: 80.0, waterMl: 3000, waterTargetMl: 3000, updatedAt: '' },
        { date: '2026-08-28', weightKg: 79.4, waterMl: 3000, waterTargetMl: 3000, updatedAt: '' },
        { date: '2026-09-01', weightKg: 78.8, waterMl: 3000, waterTargetMl: 3000, updatedAt: '' },
        { date: '2026-09-04', weightKg: 78.2, waterMl: 3000, waterTargetMl: 3000, updatedAt: '' },
      ];

      const analysis = analyzeRecompTrend(
        metrics,
        [2100, 2050, 2150, 2100],
        [145, 140, 150, 142],
        mockTargets
      );

      expect(analysis.weightTrend).toBe('DECREASING');
      expect(analysis.sevenDayAvgWeight).toBe(79.1); // average of 80.0, 79.4, 78.8, 78.2 = 316.4 / 4 = 79.1
      expect(analysis.observation).toBeDefined();
    });

    it('reports insufficient data when fewer than 3 weigh-ins are present', () => {
      const metrics: DBDailyMetric[] = [
        { date: '2026-09-04', weightKg: 78.5, waterMl: 3000, waterTargetMl: 3000, updatedAt: '' },
      ];

      const analysis = analyzeRecompTrend(metrics, [2100], [140], mockTargets);
      expect(analysis.weightTrend).toBe('INSUFFICIENT_DATA');
      expect(analysis.observation).toContain('Log at least 3-5 days');
    });
  });

  describe('Multi-User Metric Separation & Simultaneous Syncing', () => {
    it('separates Vaibhav and Manav metrics using user-scoped date keys', () => {
      const vaibhavMetric: DBDailyMetric = {
        date: 'vaibhav_2026-09-04',
        userId: 'vaibhav',
        weightKg: 78.4,
        waistInches: 32.5,
        steps: 10500,
        waterMl: 3000,
        waterTargetMl: 3000,
        updatedAt: new Date().toISOString(),
      };

      const manavMetric: DBDailyMetric = {
        date: 'manav_2026-09-04',
        userId: 'manav',
        weightKg: 74.8,
        waistInches: 31.0,
        steps: 9200,
        waterMl: 2800,
        waterTargetMl: 3000,
        updatedAt: new Date().toISOString(),
      };

      const allMetrics = [vaibhavMetric, manavMetric];

      // Vaibhav filter
      const vaibhavData = allMetrics.filter(
        (m) => (m.userId || (m.date.startsWith('manav_') ? 'manav' : 'vaibhav')) === 'vaibhav'
      );
      expect(vaibhavData).toHaveLength(1);
      expect(vaibhavData[0].weightKg).toBe(78.4);

      // Manav filter
      const manavData = allMetrics.filter(
        (m) => (m.userId || (m.date.startsWith('manav_') ? 'manav' : 'vaibhav')) === 'manav'
      );
      expect(manavData).toHaveLength(1);
      expect(manavData[0].weightKg).toBe(74.8);
    });

    it('simulates applying weight measurement to both users at once', () => {
      const targetDate = '2026-09-04';
      const sharedWeight = 78.0;
      const sharedWaist = 32.0;
      const sharedSteps = 10000;

      // When "Apply this weight measurement to both Vaibhav & Manav" is selected:
      const userUpdates = ['vaibhav', 'manav'].map((userId) => ({
        date: `${userId}_${targetDate}`,
        userId: userId as 'vaibhav' | 'manav',
        weightKg: sharedWeight,
        waistInches: sharedWaist,
        steps: sharedSteps,
        waterMl: 2500,
        waterTargetMl: 3000,
        updatedAt: new Date().toISOString(),
      }));

      expect(userUpdates).toHaveLength(2);
      expect(userUpdates[0].userId).toBe('vaibhav');
      expect(userUpdates[0].weightKg).toBe(78.0);
      expect(userUpdates[1].userId).toBe('manav');
      expect(userUpdates[1].weightKg).toBe(78.0);
    });

    it('properly cleans user prefix from date keys for timeline analysis', () => {
      const keys = ['vaibhav_2026-09-01', 'manav_2026-09-01', '2026-09-01'];
      const cleaned = keys.map((k) => k.replace(/^(vaibhav_|manav_)/, ''));

      expect(cleaned[0]).toBe('2026-09-01');
      expect(cleaned[1]).toBe('2026-09-01');
      expect(cleaned[2]).toBe('2026-09-01');
    });

    it('computes distance remaining and percentage to target weight', () => {
      const startingWeight = 80.2;
      const currentWeight = 78.4;
      const targetWeight = 68.0;

      const distRemaining = Number(Math.abs(currentWeight - targetWeight).toFixed(1));
      const totalSpan = Math.abs(startingWeight - targetWeight);
      const achieved = Math.abs(startingWeight - currentWeight);
      const progressPct = Math.round((achieved / totalSpan) * 100);

      expect(distRemaining).toBe(10.4); // 78.4 - 68.0 = 10.4 kg to go
      expect(progressPct).toBe(15); // 1.8 kg lost out of 12.2 kg goal = ~15%
    });
  });
});
