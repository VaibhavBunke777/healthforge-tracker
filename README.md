# HealthForge — Hostel Nutrition & Body Recomposition Dashboard

A modern, high-performance personal nutrition, workout, and body recomposition web & native Android application built specifically for hostel/canteen food tracking and long-term fitness tracking.

---

## 🌟 Key Features

### 1. Master Weekly Hostel Menu Database
- **Exact Weekly Mess Schedule (Monday to Sunday)**: Preloaded with all breakfast, lunch, tiffin, and dinner items.
- **Accurate Indian Food Composition**: Calories, Protein, Carbs, Total Fat, Fiber, Sugar, Saturated Fat.
- **Full Micronutrients**: Calcium, Iron, Magnesium, Potassium, Sodium, Zinc, Phosphorus, Vitamins A, C, D, B12, Folate.
- **Diet Filters**: Vegetarian, Egg, and Non-Vegetarian (e.g. Chicken Biryani, Chicken Chilly).
- **Independent Sides**: Onion, Cucumber, Carrot, Beetroot, Green Chilli, Lemon, Pickle, Roti, Butter.

### 2. HealthifyMe-Style Flexible Serving Calibration
- Calibrate custom hostel utensils:
  - `1 ladle = X grams` (configured for Dal, Sabzi)
  - `1 bowl = X grams` (configured for Rice, Curd)
  - `1 glass = X ml` / `1 cup = X ml`
  - `1 roti = X grams` / `1 paratha = X grams`
- Live portion scaling: `-` / `+` steppers, direct decimal inputs, piece, plate, ladle, bowl, gram conversions.
- **Oil Level Estimator**: Low (-4g), Normal, High (+6g) for fried/gravy foods like Bhindi Fry, Samosa, Pakoda, Chole Bhature.
- **Recipe Transparency**: Inspect breakdown ingredients and estimated contribution.

### 3. Fast Food Logging & 1-Click Batch Menu Logger
- **Batch Log Meal Flow**: Browse today's meal, check off what you ate, adjust portions, and batch log to diary in seconds.
- **4 Meal Diary**: Breakfast, Lunch, Tiffin, Dinner with time logging and live macro progress.
- **Copy Meal / Copy Day**: Duplicate any meal or entire day to another date.
- **Quick Macro Entry**: Direct manual logging for off-menu items.

### 4. "What Should I Eat Next?" Smart Solver
- Solves for remaining calories, protein, carbs, and fat.
- Ranks available foods from today's hostel menu or full database by **Protein Density** (protein / 100 kcal), fiber, or calorie budget.

### 5. Body Recomposition & Strength Tracking
- **7-Day & 30-Day Moving Averages**: Protects against daily water weight fluctuations.
- **Science-Based Recomposition Engine**: Contextual trend interpretation combining scale weight, protein adherence, waist measurements, and progressive overload.
- **Workout Logger**: Push, Pull, Legs, Upper, Lower, Cardio with sets, reps, and **Estimated 1RM** calculation (Epley formula).

### 6. Analytics & Monthly Reports
- **Weekly Breakdown**: Average calories, protein, carbs, fat, adherence percentage, best and weakest day.
- **Monthly Report (Section 75)**: Starting weight → current weight, recomp trends, "What's Working" & "What to Improve".
- **Interactive Recharts**: Weight vs 7-Day MA, Calorie Target comparison, Protein consistency bars.

### 7. Consistency & Streaks
- Monthly Calendar grid with daily calorie, protein, and workout badges.
- Positive streaks for Logging, Protein target, Workouts, and Hydration.

### 8. Local-First Data Privacy & Backup
- **Dexie / IndexedDB**: High performance local persistence surviving browser refreshes and restarts.
- **Export / Import**: Single-click JSON backup and restore.
- **Realistic Demo Data**: 3-week sample history toggle for instant analytics preview.
- **Danger Zone**: Reset personal diary without deleting the nutrition database.

---

## 📱 Android Native App

HealthForge includes a complete native Android project powered by **Capacitor**:
- **Hardware Back Button Handling**: Closes modals, navigates to Home tab, and cleanly exits when on Home.
- **Dynamic Native Status Bar**: Synchronizes light/dark status bar styling with the app theme.
- **Safe Area Insets**: Edge-to-edge support with bottom gesture-bar padding.
- **Offline First**: All Dexie IndexedDB databases persist natively on your Android device.

### Android Build Workflow

#### 1. Compile & Sync Web Assets to Android
```bash
npm run cap:sync
```

#### 2. Open Project in Android Studio
```bash
npm run cap:open
```

#### 3. Build the APK via Android Studio
1. In Android Studio, select **Build** > **Build Bundle(s) / APK(s)** > **Build APK(s)**.
2. Once complete, click the **locate** popup to get `app-debug.apk`.
3. Transfer `app-debug.apk` to your Android phone and install!

*(Or build directly from terminal if Android SDK / Command Line Tools are installed:)*
```bash
cd android && ./gradlew assembleDebug
```
The resulting APK will be at `android/app/build/outputs/apk/debug/app-debug.apk`.

---

## 🚀 Quick Start (Web Development)

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Local Development Server
```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### 3. Run Unit Tests
```bash
npm test
```

### 4. Build Production Bundle
```bash
npm run build
```

---

## 🛠️ Tech Stack
- **Framework**: React 19 + TypeScript + Vite
- **Mobile Native**: Capacitor 8 (Android)
- **Styling**: Tailwind CSS (Dark/Light mode, glassmorphic accents)
- **Local Persistence**: Dexie.js (IndexedDB)
- **Charts**: Recharts (Responsive Area, Line, Bar charts)
- **Icons**: Lucide React
- **Testing**: Vitest
- **Micro-Interactions**: Canvas-confetti
