import { describe, it, expect } from 'vitest';
import { DBMealLogItem } from '../../database/db';
import { aggregateNutrition } from '../../utils/nutritionMath';
import { ActiveUserId } from '../../types/goals';

describe('Multi-User Distinct Food Log Spaces (Vaibhav & Manav)', () => {
  const sampleVaibhavLogs: DBMealLogItem[] = [
    {
      id: 'log_v1',
      date: '2026-09-03',
      userId: 'vaibhav',
      foodId: 'staple_roti_plain',
      foodName: 'Roti (Tawa Plain)',
      dietType: 'VEG',
      mealType: 'LUNCH',
      quantity: 3,
      unit: 'piece',
      grams: 105,
      oilLevel: 'Normal',
      nutrition: { calories: 255, protein: 7.5, carbs: 48, fat: 3.6, fiber: 6 },
      loggedAt: '12:30 PM',
    },
    {
      id: 'log_v2',
      date: '2026-09-03',
      userId: 'vaibhav',
      foodId: 'mon_dal_tadka',
      foodName: 'Dal Tadka',
      dietType: 'VEG',
      mealType: 'LUNCH',
      quantity: 2,
      unit: 'ladle',
      grams: 240,
      oilLevel: 'Normal',
      nutrition: { calories: 280, protein: 14, carbs: 36, fat: 8, fiber: 8 },
      loggedAt: '12:32 PM',
    },
  ];

  const sampleManavLogs: DBMealLogItem[] = [
    {
      id: 'log_m1',
      date: '2026-09-03',
      userId: 'manav',
      foodId: 'staple_egg_white',
      foodName: 'Boiled Egg White',
      dietType: 'EGG',
      mealType: 'BREAKFAST',
      quantity: 4,
      unit: 'piece',
      grams: 132,
      oilLevel: 'Normal',
      nutrition: { calories: 68, protein: 14.4, carbs: 0.8, fat: 0.4, fiber: 0 },
      loggedAt: '08:45 AM',
    },
    {
      id: 'log_m2',
      date: '2026-09-03',
      userId: 'manav',
      foodId: 'staple_whey_protein',
      foodName: 'Whey Protein Scoop',
      dietType: 'VEG',
      mealType: 'BREAKFAST',
      quantity: 1,
      unit: 'scoop',
      grams: 33,
      oilLevel: 'Normal',
      nutrition: { calories: 125, protein: 25, carbs: 2.5, fat: 1.5, fiber: 0 },
      loggedAt: '09:00 AM',
    },
  ];

  const legacyUnassignedLog: DBMealLogItem = {
    id: 'log_legacy_1',
    date: '2026-09-03',
    // userId is undefined (legacy log before multi-user)
    foodId: 'fruit_apple',
    foodName: 'Apple',
    dietType: 'VEG',
    mealType: 'TIFFIN',
    quantity: 1,
    unit: 'piece',
    grams: 150,
    oilLevel: 'Normal',
    nutrition: { calories: 78, protein: 0.4, carbs: 20.7, fat: 0.2, fiber: 3.6 },
    loggedAt: '05:00 PM',
  };

  const combinedDatabaseLogs: DBMealLogItem[] = [
    ...sampleVaibhavLogs,
    ...sampleManavLogs,
    legacyUnassignedLog,
  ];

  it('filters food logs strictly by active user space', () => {
    const filterByUser = (logs: DBMealLogItem[], activeUser: ActiveUserId) => {
      return logs.filter((m) => (m.userId || 'vaibhav') === activeUser);
    };

    const vaibhavDiary = filterByUser(combinedDatabaseLogs, 'vaibhav');
    const manavDiary = filterByUser(combinedDatabaseLogs, 'manav');

    // Vaibhav has 2 logs + 1 legacy unassigned log (which defaults to vaibhav)
    expect(vaibhavDiary.length).toBe(3);
    expect(vaibhavDiary.map((m) => m.foodName)).toEqual([
      'Roti (Tawa Plain)',
      'Dal Tadka',
      'Apple',
    ]);

    // Manav has strictly his 2 logs
    expect(manavDiary.length).toBe(2);
    expect(manavDiary.map((m) => m.foodName)).toEqual([
      'Boiled Egg White',
      'Whey Protein Scoop',
    ]);
  });

  it('calculates independent nutrition totals for Vaibhav vs Manav', () => {
    const vaibhavTotals = aggregateNutrition(
      combinedDatabaseLogs.filter((m) => (m.userId || 'vaibhav') === 'vaibhav')
    );

    const manavTotals = aggregateNutrition(
      combinedDatabaseLogs.filter((m) => (m.userId || 'vaibhav') === 'manav')
    );

    // Vaibhav: (255 + 280 + 78) = 613 kcal, (7.5 + 14 + 0.4) = 21.9g protein
    expect(vaibhavTotals.calories).toBe(613);
    expect(vaibhavTotals.protein).toBe(21.9);

    // Manav: (68 + 125) = 193 kcal, (14.4 + 25) = 39.4g protein
    expect(manavTotals.calories).toBe(193);
    expect(manavTotals.protein).toBe(39.4);
  });

  it('logging a new food item as Manav does not pollute Vaibhav diary', () => {
    let dbState = [...combinedDatabaseLogs];

    // Manav logs a Chicken Breast dinner
    const newManavItem: DBMealLogItem = {
      id: 'log_m3',
      date: '2026-09-03',
      userId: 'manav',
      foodId: 'staple_chicken_breast',
      foodName: 'Grilled Chicken Breast',
      dietType: 'NON-VEG',
      mealType: 'DINNER',
      quantity: 1,
      unit: 'bowl',
      grams: 180,
      oilLevel: 'Low',
      nutrition: { calories: 297, protein: 55.8, carbs: 0, fat: 6.5, fiber: 0 },
      loggedAt: '08:30 PM',
    };

    dbState.push(newManavItem);

    // Verify Vaibhav diary remains unchanged
    const vaibhavDiaryAfter = dbState.filter((m) => (m.userId || 'vaibhav') === 'vaibhav');
    expect(vaibhavDiaryAfter.length).toBe(3);
    expect(vaibhavDiaryAfter.some((m) => m.id === 'log_m3')).toBe(false);

    // Verify Manav diary has the new item
    const manavDiaryAfter = dbState.filter((m) => (m.userId || 'vaibhav') === 'manav');
    expect(manavDiaryAfter.length).toBe(3);
    expect(manavDiaryAfter.some((m) => m.id === 'log_m3')).toBe(true);
  });

  it('editing a food item in one space does not modify the other space', () => {
    let dbState = [...combinedDatabaseLogs];

    // Vaibhav edits Roti quantity from 3 to 4
    const updatedVaibhavRoti: DBMealLogItem = {
      ...sampleVaibhavLogs[0],
      quantity: 4,
      grams: 140,
      nutrition: { calories: 340, protein: 10, carbs: 64, fat: 4.8, fiber: 8 },
    };

    dbState = dbState.map((m) => (m.id === updatedVaibhavRoti.id ? updatedVaibhavRoti : m));

    // Vaibhav's updated item reflected
    const vaibhavRoti = dbState.find((m) => m.id === 'log_v1');
    expect(vaibhavRoti?.quantity).toBe(4);
    expect(vaibhavRoti?.nutrition.calories).toBe(340);

    // Manav's items untouched
    const manavItems = dbState.filter((m) => m.userId === 'manav');
    expect(manavItems.length).toBe(2);
    expect(manavItems[0].nutrition.calories).toBe(68);
  });

  it('deleting an item for Vaibhav leaves Manav items completely intact', () => {
    let dbState = [...combinedDatabaseLogs];

    // Vaibhav deletes Dal Tadka (log_v2)
    dbState = dbState.filter((m) => m.id !== 'log_v2');

    const vaibhavRemaining = dbState.filter((m) => (m.userId || 'vaibhav') === 'vaibhav');
    const manavRemaining = dbState.filter((m) => (m.userId || 'vaibhav') === 'manav');

    expect(vaibhavRemaining.length).toBe(2);
    expect(vaibhavRemaining.some((m) => m.id === 'log_v2')).toBe(false);

    expect(manavRemaining.length).toBe(2);
    expect(manavRemaining.map((m) => m.id)).toEqual(['log_m1', 'log_m2']);
  });

  it('copies an entire meal from Vaibhav into Manav database', () => {
    let dbState = [...combinedDatabaseLogs];

    // Vaibhav's lunch items
    const vaibhavLunch = dbState.filter(
      (m) => (m.userId || 'vaibhav') === 'vaibhav' && m.mealType === 'LUNCH'
    );
    expect(vaibhavLunch.length).toBe(2);

    // Copy Vaibhav's lunch into Manav's database for the same date
    const copiedItemsForManav: DBMealLogItem[] = vaibhavLunch.map((item) => ({
      ...item,
      id: `copy_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      date: '2026-09-03',
      userId: 'manav',
      mealType: 'LUNCH',
      loggedAt: '01:15 PM',
    }));

    dbState = [...dbState, ...copiedItemsForManav];

    // Manav's database now contains his previous breakfast items + the copied lunch items
    const manavLogsAfter = dbState.filter((m) => m.userId === 'manav');
    expect(manavLogsAfter.length).toBe(4);

    const manavLunchLogs = manavLogsAfter.filter((m) => m.mealType === 'LUNCH');
    expect(manavLunchLogs.length).toBe(2);
    expect(manavLunchLogs.map((m) => m.foodName)).toEqual([
      'Roti (Tawa Plain)',
      'Dal Tadka',
    ]);
    expect(manavLunchLogs.every((m) => m.userId === 'manav')).toBe(true);

    // Vaibhav's logs are completely unchanged
    const vaibhavLogsAfter = dbState.filter((m) => (m.userId || 'vaibhav') === 'vaibhav');
    expect(vaibhavLogsAfter.length).toBe(3);
  });

  it('copies a single food item from Manav into Vaibhav database', () => {
    let dbState = [...combinedDatabaseLogs];

    // Manav has Whey Protein Scoop
    const wheyItem = dbState.find((m) => m.id === 'log_m2');
    expect(wheyItem).toBeDefined();

    // Copy Whey Protein from Manav into Vaibhav's breakfast
    const copiedWheyForVaibhav: DBMealLogItem = {
      ...wheyItem!,
      id: `single_copy_${Date.now()}`,
      date: '2026-09-03',
      userId: 'vaibhav',
      mealType: 'BREAKFAST',
      loggedAt: '09:15 AM',
    };

    dbState = [...dbState, copiedWheyForVaibhav];

    const vaibhavLogsAfter = dbState.filter((m) => (m.userId || 'vaibhav') === 'vaibhav');
    expect(vaibhavLogsAfter.length).toBe(4);
    expect(vaibhavLogsAfter.some((m) => m.foodName === 'Whey Protein Scoop' && m.userId === 'vaibhav')).toBe(true);

    // Nutrition total for Vaibhav increases by Whey Protein (125 kcal, 25g protein)
    const vaibhavNewTotals = aggregateNutrition(vaibhavLogsAfter);
    expect(vaibhavNewTotals.calories).toBe(613 + 125);
    expect(vaibhavNewTotals.protein).toBe(21.9 + 25);
  });

  it('copies a meal across users to a different date and meal slot', () => {
    let dbState = [...combinedDatabaseLogs];

    const vaibhavRoti = sampleVaibhavLogs[0];
    const targetDate = '2026-09-04';

    // Copy Vaibhav's Lunch Roti into Manav's Dinner for tomorrow
    const customCopiedItem: DBMealLogItem = {
      ...vaibhavRoti,
      id: `custom_transfer_${Date.now()}`,
      date: targetDate,
      userId: 'manav',
      mealType: 'DINNER',
      loggedAt: '08:00 PM',
    };

    dbState.push(customCopiedItem);

    // Verify item in Manav's database for 2026-09-04 DINNER
    const manavDinnerTomorrow = dbState.filter(
      (m) => m.userId === 'manav' && m.date === targetDate && m.mealType === 'DINNER'
    );
    expect(manavDinnerTomorrow.length).toBe(1);
    expect(manavDinnerTomorrow[0].foodName).toBe('Roti (Tawa Plain)');
    expect(manavDinnerTomorrow[0].quantity).toBe(3);
    expect(manavDinnerTomorrow[0].nutrition.calories).toBe(255);
  });
});
