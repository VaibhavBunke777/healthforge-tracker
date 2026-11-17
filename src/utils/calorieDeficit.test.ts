import { describe, it, expect } from 'vitest';
import {
  calculateBMR,
  calculateTDEE,
  calculateAllDeficits,
  getActivityMultiplier,
} from './calorieDeficit';

describe('Calorie Deficit & Energy Expenditure Calculations', () => {
  it('calculates Mifflin-St Jeor BMR correctly for male and female', () => {
    // Male: 10 * 80 + 6.25 * 180 - 5 * 25 + 5 = 800 + 1125 - 125 + 5 = 1805
    const maleBmr = calculateBMR({
      weightKg: 80,
      heightCm: 180,
      age: 25,
      sex: 'MALE',
    });
    expect(maleBmr).toBe(1805);

    // Female: 10 * 60 + 6.25 * 165 - 5 * 28 - 161 = 600 + 1031.25 - 140 - 161 = 1330.25 -> 1330
    const femaleBmr = calculateBMR({
      weightKg: 60,
      heightCm: 165,
      age: 28,
      sex: 'FEMALE',
    });
    expect(femaleBmr).toBe(1330);
  });

  it('calculates TDEE using activity multipliers', () => {
    const bmr = 1800;
    expect(calculateTDEE(bmr, 'SEDENTARY')).toBe(Math.round(1800 * 1.2)); // 2160
    expect(calculateTDEE(bmr, 'MODERATE')).toBe(Math.round(1800 * 1.55)); // 2790
    expect(calculateTDEE(bmr, 'VERY_ACTIVE')).toBe(Math.round(1800 * 1.725)); // 3105
  });

  it('calculates exact daily deficits for 0.4, 0.6, 0.8, 1.0, and 1+ kg/week paces', () => {
    const summary = calculateAllDeficits({
      age: 21,
      sex: 'MALE',
      heightCm: 175,
      weightKg: 78.5,
      activityLevel: 'MODERATE',
      targetWeightKg: 72,
      customRateKgPerWeek: 1.2,
    });

    // 0.4 kg/wk = 0.4 * 7700 / 7 = 440 kcal/day deficit
    expect(summary.paces.p04.dailyDeficit).toBe(440);
    expect(summary.paces.p04.weeklyDeficit).toBe(3080);
    expect(summary.paces.p04.targetDailyCalories).toBe(summary.tdee - 440);

    // 0.5 kg/wk = 0.5 * 7700 / 7 = 550 kcal/day deficit
    expect(summary.paces.p05.dailyDeficit).toBe(550);
    expect(summary.paces.p05.weeklyDeficit).toBe(3850);
    expect(summary.paces.p05.targetDailyCalories).toBe(summary.tdee - 550);

    // 0.6 kg/wk = 0.6 * 7700 / 7 = 660 kcal/day deficit
    expect(summary.paces.p06.dailyDeficit).toBe(660);
    expect(summary.paces.p06.weeklyDeficit).toBe(4620);
    expect(summary.paces.p06.targetDailyCalories).toBe(summary.tdee - 660);

    // 0.8 kg/wk = 0.8 * 7700 / 7 = 880 kcal/day deficit
    expect(summary.paces.p08.dailyDeficit).toBe(880);
    expect(summary.paces.p08.weeklyDeficit).toBe(6160);
    expect(summary.paces.p08.targetDailyCalories).toBe(summary.tdee - 880);

    // 1.0 kg/wk = 1.0 * 7700 / 7 = 1100 kcal/day deficit
    expect(summary.paces.p10.dailyDeficit).toBe(1100);
    expect(summary.paces.p10.weeklyDeficit).toBe(7700);
    expect(summary.paces.p10.targetDailyCalories).toBe(summary.tdee - 1100);

    // 1+ kg/wk custom (1.2 kg/wk) = 1.2 * 7700 / 7 = 1320 kcal/day deficit
    expect(summary.paces.custom1Plus.dailyDeficit).toBe(1320);
    expect(summary.paces.custom1Plus.weeklyDeficit).toBe(9240);
    expect(summary.paces.custom1Plus.targetDailyCalories).toBe(summary.tdee - 1320);
  });

  it('correctly calculates timelines to target weight for each pace', () => {
    const summary = calculateAllDeficits({
      age: 21,
      sex: 'MALE',
      heightCm: 175,
      weightKg: 80,
      activityLevel: 'MODERATE',
      targetWeightKg: 74, // 6 kg to lose
    });

    // 6 kg / 0.4 kg/wk = 15 weeks
    expect(summary.paces.p04.timeline?.weeksNeeded).toBe(15);
    // 6 kg / 0.5 kg/wk = 12 weeks
    expect(summary.paces.p05.timeline?.weeksNeeded).toBe(12);
    // 6 kg / 0.6 kg/wk = 10 weeks
    expect(summary.paces.p06.timeline?.weeksNeeded).toBe(10);
    // 6 kg / 0.8 kg/wk = 7.5 weeks
    expect(summary.paces.p08.timeline?.weeksNeeded).toBe(7.5);
    // 6 kg / 1.0 kg/wk = 6 weeks
    expect(summary.paces.p10.timeline?.weeksNeeded).toBe(6);
  });

  it('preserves high protein in recommended macro distribution during deficits', () => {
    const summary = calculateAllDeficits({
      age: 21,
      sex: 'MALE',
      heightCm: 175,
      weightKg: 75,
      activityLevel: 'LIGHT',
    });

    // 75 kg * 2.0g/kg = 150g protein minimum
    expect(summary.paces.p04.recommendedMacros.protein).toBe(150);
    expect(summary.paces.p06.recommendedMacros.protein).toBe(150);
    // 1.0 kg/wk aggressive gets 2.2g/kg = 165g
    expect(summary.paces.p10.recommendedMacros.protein).toBe(165);
  });

  it('accurately recalculates energy expenditure when metabolic inputs & measurements are updated', () => {
    // Initial profile
    const initialInputs = {
      age: 21,
      sex: 'MALE' as const,
      heightCm: 175,
      weightKg: 78.5,
      activityLevel: 'MODERATE' as const,
      targetWeightKg: 72,
      bodyFatPct: 18,
    };
    const initialSummary = calculateAllDeficits(initialInputs);

    // User updates weight to 76.0 kg and body fat to 16.5%
    const updatedInputs = {
      ...initialInputs,
      weightKg: 76.0,
      bodyFatPct: 16.5,
    };
    const updatedSummary = calculateAllDeficits(updatedInputs);

    // BMR decreases slightly with weight drop
    expect(updatedSummary.bmr).toBeLessThan(initialSummary.bmr);
    // TDEE decreases proportionally
    expect(updatedSummary.tdee).toBeLessThan(initialSummary.tdee);
    // 0.5 kg/week deficit remains calibrated to 550 kcal
    expect(updatedSummary.paces.p05.dailyDeficit).toBe(550);
    // Remaining weight to lose dropped from 6.5 kg to 4.0 kg
    expect(updatedSummary.paces.p05.timeline?.weeksNeeded).toBe(8); // 4 kg / 0.5 kg/wk = 8 weeks
  });
});
