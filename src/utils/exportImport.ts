import { db } from '../database/db';
import { getPastNDays, getTodayDateString } from './dateUtils';
import { calculateFoodNutrition } from './nutritionMath';

export async function exportUserDataAsJSON(): Promise<void> {
  const [foods, mealLogs, dailyMetrics, workouts, strengthPRs, profile, targets, settings] =
    await Promise.all([
      db.foods.toArray(),
      db.mealLogs.toArray(),
      db.dailyMetrics.toArray(),
      db.workouts.toArray(),
      db.strengthPRs.toArray(),
      db.profile.toArray(),
      db.targets.toArray(),
      db.settings.toArray(),
    ]);

  const backupData = {
    version: 1,
    exportTimestamp: new Date().toISOString(),
    appName: 'HealthForge Health & Nutrition Tracker',
    data: {
      foods,
      mealLogs,
      dailyMetrics,
      workouts,
      strengthPRs,
      profile,
      targets,
      settings,
    },
  };

  const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(backupData, null, 2))}`;
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', jsonString);
  downloadAnchor.setAttribute('download', `healthforge-backup-${getTodayDateString()}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export async function importUserDataFromJSON(fileContent: string): Promise<{ success: boolean; message: string }> {
  try {
    const parsed = JSON.parse(fileContent);
    if (!parsed.data) {
      return { success: false, message: 'Invalid backup file format.' };
    }

    const { foods, mealLogs, dailyMetrics, workouts, strengthPRs, profile, targets, settings } = parsed.data;

    await db.transaction('rw', [db.foods, db.mealLogs, db.dailyMetrics, db.workouts, db.strengthPRs, db.profile, db.targets, db.settings], async () => {
      if (Array.isArray(foods) && foods.length > 0) {
        await db.foods.clear();
        await db.foods.bulkPut(foods);
      }
      if (Array.isArray(mealLogs)) {
        await db.mealLogs.clear();
        await db.mealLogs.bulkPut(mealLogs);
      }
      if (Array.isArray(dailyMetrics)) {
        await db.dailyMetrics.clear();
        await db.dailyMetrics.bulkPut(dailyMetrics);
      }
      if (Array.isArray(workouts)) {
        await db.workouts.clear();
        await db.workouts.bulkPut(workouts);
      }
      if (Array.isArray(strengthPRs)) {
        await db.strengthPRs.clear();
        await db.strengthPRs.bulkPut(strengthPRs);
      }
      if (Array.isArray(profile) && profile.length > 0) {
        await db.profile.clear();
        await db.profile.bulkPut(profile);
      }
      if (Array.isArray(targets) && targets.length > 0) {
        await db.targets.clear();
        await db.targets.bulkPut(targets);
      }
      if (Array.isArray(settings) && settings.length > 0) {
        await db.settings.clear();
        await db.settings.bulkPut(settings);
      }
    });

    return { success: true, message: 'Data imported successfully!' };
  } catch (err: any) {
    return { success: false, message: `Failed to import: ${err.message}` };
  }
}

export async function resetPersonalLogsOnly(): Promise<void> {
  await db.transaction('rw', [db.mealLogs, db.dailyMetrics, db.workouts, db.strengthPRs], async () => {
    await db.mealLogs.clear();
    await db.dailyMetrics.clear();
    await db.workouts.clear();
    await db.strengthPRs.clear();
  });
}

/**
 * Generates realistic historical demo data for demonstration/testing.
 * Clearly labeled as demo data per Section 77.
 */
export async function seedDemoData(): Promise<void> {
  const today = getTodayDateString();
  const pastDates = getPastNDays(today, 21); // 3 weeks
  const allFoods = await db.foods.toArray();

  const eggWhite = allFoods.find((f) => f.id === 'staple_egg_white') || allFoods[0];
  const wholeEgg = allFoods.find((f) => f.id === 'staple_boiled_egg_whole') || allFoods[0];
  const whey = allFoods.find((f) => f.id === 'staple_whey_protein') || allFoods[0];
  const roti = allFoods.find((f) => f.id === 'staple_roti_plain') || allFoods[0];
  const dal = allFoods.find((f) => f.id === 'mon_dal_tadka') || allFoods[0];
  const rice = allFoods.find((f) => f.id === 'staple_rice_plain') || allFoods[0];
  const curd = allFoods.find((f) => f.id === 'staple_curd') || allFoods[0];
  const banana = allFoods.find((f) => f.id === 'staple_banana') || allFoods[0];

  const mealLogsToAdd: any[] = [];
  const metricsToAdd: any[] = [];
  const workoutsToAdd: any[] = [];

  let currentWeight = 81.5;

  pastDates.forEach((dateStr, dayIndex) => {
    // Slight downward weight trend with realistic natural scale fluctuations
    currentWeight -= 0.07 + (Math.random() * 0.2 - 0.1);
    const weightVal = Number(currentWeight.toFixed(1));

    // Daily metrics
    metricsToAdd.push({
      date: dateStr,
      weightKg: weightVal,
      waistInches: Number((33.5 - dayIndex * 0.03).toFixed(1)),
      steps: 8500 + Math.floor(Math.random() * 3500),
      waterMl: 2500 + Math.floor(Math.random() * 1000),
      waterTargetMl: 3000,
      updatedAt: new Date().toISOString(),
    });

    // Meal items for the day
    // Breakfast
    const b1Nutrition = calculateFoodNutrition(eggWhite, 4, 'egg_white');
    mealLogsToAdd.push({
      id: `demo_${dateStr}_b1`,
      date: dateStr,
      mealType: 'BREAKFAST',
      foodId: eggWhite.id,
      foodName: eggWhite.name,
      dietType: eggWhite.dietType,
      quantity: 4,
      unit: 'egg_white',
      grams: 132,
      nutrition: b1Nutrition,
      loggedAt: '08:15',
    });

    const b2Nutrition = calculateFoodNutrition(banana, 1, 'piece');
    mealLogsToAdd.push({
      id: `demo_${dateStr}_b2`,
      date: dateStr,
      mealType: 'BREAKFAST',
      foodId: banana.id,
      foodName: banana.name,
      dietType: banana.dietType,
      quantity: 1,
      unit: 'piece',
      grams: 100,
      nutrition: b2Nutrition,
      loggedAt: '08:20',
    });

    // Lunch
    const l1Nutrition = calculateFoodNutrition(roti, 3, 'roti');
    mealLogsToAdd.push({
      id: `demo_${dateStr}_l1`,
      date: dateStr,
      mealType: 'LUNCH',
      foodId: roti.id,
      foodName: roti.name,
      dietType: roti.dietType,
      quantity: 3,
      unit: 'roti',
      grams: 105,
      nutrition: l1Nutrition,
      loggedAt: '13:10',
    });

    const l2Nutrition = calculateFoodNutrition(dal, 2, 'ladle');
    mealLogsToAdd.push({
      id: `demo_${dateStr}_l2`,
      date: dateStr,
      mealType: 'LUNCH',
      foodId: dal.id,
      foodName: dal.name,
      dietType: dal.dietType,
      quantity: 2,
      unit: 'ladle',
      grams: 260,
      nutrition: l2Nutrition,
      loggedAt: '13:15',
    });

    const l3Nutrition = calculateFoodNutrition(curd, 1, 'bowl');
    mealLogsToAdd.push({
      id: `demo_${dateStr}_l3`,
      date: dateStr,
      mealType: 'LUNCH',
      foodId: curd.id,
      foodName: curd.name,
      dietType: curd.dietType,
      quantity: 1,
      unit: 'bowl',
      grams: 150,
      nutrition: l3Nutrition,
      loggedAt: '13:20',
    });

    // Tiffin / Snack
    const s1Nutrition = calculateFoodNutrition(whey, 1, 'scoop');
    mealLogsToAdd.push({
      id: `demo_${dateStr}_s1`,
      date: dateStr,
      mealType: 'TIFFIN',
      foodId: whey.id,
      foodName: whey.name,
      dietType: whey.dietType,
      quantity: 1,
      unit: 'scoop',
      grams: 33,
      nutrition: s1Nutrition,
      loggedAt: '17:30',
    });

    // Dinner
    const d1Nutrition = calculateFoodNutrition(roti, 2, 'roti');
    mealLogsToAdd.push({
      id: `demo_${dateStr}_d1`,
      date: dateStr,
      mealType: 'DINNER',
      foodId: roti.id,
      foodName: roti.name,
      dietType: roti.dietType,
      quantity: 2,
      unit: 'roti',
      grams: 70,
      nutrition: d1Nutrition,
      loggedAt: '20:30',
    });

    const d2Nutrition = calculateFoodNutrition(rice, 1, 'bowl');
    mealLogsToAdd.push({
      id: `demo_${dateStr}_d2`,
      date: dateStr,
      mealType: 'DINNER',
      foodId: rice.id,
      foodName: rice.name,
      dietType: rice.dietType,
      quantity: 1,
      unit: 'bowl',
      grams: 150,
      nutrition: d2Nutrition,
      loggedAt: '20:35',
    });

    const d3Nutrition = calculateFoodNutrition(wholeEgg, 2, 'egg');
    mealLogsToAdd.push({
      id: `demo_${dateStr}_d3`,
      date: dateStr,
      mealType: 'DINNER',
      foodId: wholeEgg.id,
      foodName: wholeEgg.name,
      dietType: wholeEgg.dietType,
      quantity: 2,
      unit: 'egg',
      grams: 100,
      nutrition: d3Nutrition,
      loggedAt: '20:40',
    });

    // Workouts (4-5 days/week)
    if (dayIndex % 7 !== 0 && dayIndex % 7 !== 4) {
      const workoutTypes: any[] = ['PUSH', 'PULL', 'LEGS', 'UPPER', 'LOWER'];
      const wType = workoutTypes[dayIndex % workoutTypes.length];
      workoutsToAdd.push({
        id: `demo_${dateStr}_workout`,
        date: dateStr,
        type: wType,
        title: `${wType.charAt(0) + wType.slice(1).toLowerCase()} Session`,
        durationMinutes: 65,
        exercises: [
          {
            id: 'ex1',
            exerciseName: wType === 'PUSH' ? 'Incline Dumbbell Press' : wType === 'PULL' ? 'Lat Pulldown' : 'Barbell Squat',
            sets: [
              { setNumber: 1, weightKg: 28, reps: 10 },
              { setNumber: 2, weightKg: 30, reps: 8 },
              { setNumber: 3, weightKg: 32, reps: 6 },
            ],
            estimatedOneRepMaxKg: 38,
          },
        ],
        notes: 'Felt energetic. Good progressive overload.',
      });
    }
  });

  await db.transaction('rw', [db.mealLogs, db.dailyMetrics, db.workouts], async () => {
    await db.mealLogs.bulkPut(mealLogsToAdd);
    await db.dailyMetrics.bulkPut(metricsToAdd);
    await db.workouts.bulkPut(workoutsToAdd);
  });
}
