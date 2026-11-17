import React, { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { BottomNav } from './components/layout/BottomNav';
import { DashboardView } from './components/dashboard/DashboardView';
import { MealLoggerView } from './components/diary/MealLoggerView';
import { HostelMenuView } from './components/menu/HostelMenuView';
import { WhatShouldIEatView } from './components/suggestions/WhatShouldIEatView';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { BodyTrackingView } from './components/body/BodyTrackingView';
import { MicronutrientsView } from './components/micros/MicronutrientsView';
import { FoodDatabaseView } from './components/database/FoodDatabaseView';
import { CalendarView } from './components/calendar/CalendarView';
import { SettingsView } from './components/settings/SettingsView';
import { CalorieDeficitView } from './components/calculator/CalorieDeficitView';
import { LogWeightModal } from './components/body/LogWeightModal';
import { MealTemplatesModal } from './components/diary/MealTemplatesModal';
import { initNativeMobile } from './utils/nativeMobile';

const AppContent: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    isLoading,
    theme,
    isLogWeightModalOpen,
    closeLogWeightModal,
    logWeightModalParams,
    isTemplatesModalOpen,
    templatesModalMeal,
    closeTemplatesModal,
    addFoodModalMeal,
    closeAddFoodModal,
  } = useApp();

  // Initialize native status bar on mount and theme change
  useEffect(() => {
    initNativeMobile(theme);
  }, [theme]);

  // Handle native Android hardware back button
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let backListenerHandle: any;

    const setupListener = async () => {
      backListenerHandle = await CapApp.addListener('backButton', () => {
        if (isLogWeightModalOpen) {
          closeLogWeightModal();
        } else if (isTemplatesModalOpen) {
          closeTemplatesModal();
        } else if (addFoodModalMeal) {
          closeAddFoodModal();
        } else if (activeTab !== 'dashboard') {
          setActiveTab('dashboard');
        } else {
          CapApp.exitApp();
        }
      });
    };

    setupListener();

    return () => {
      if (backListenerHandle && typeof backListenerHandle.remove === 'function') {
        backListenerHandle.remove();
      }
    };
  }, [isLogWeightModalOpen, isTemplatesModalOpen, addFoodModalMeal, activeTab, closeLogWeightModal, closeTemplatesModal, closeAddFoodModal, setActiveTab]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100">
        <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-xl animate-bounce mb-3">
          ⚡
        </div>
        <div className="text-sm font-extrabold tracking-tight">Initializing HealthForge...</div>
        <p className="text-xs text-slate-500 mt-1">Loading hostel nutrition database and local records.</p>
      </div>
    );
  }

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView />;
      case 'diary':
        return <MealLoggerView />;
      case 'menu':
        return <HostelMenuView />;
      case 'suggestions':
        return <WhatShouldIEatView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'body':
        return <BodyTrackingView />;
      case 'micros':
        return <MicronutrientsView />;
      case 'database':
        return <FoodDatabaseView />;
      case 'calendar':
        return <CalendarView />;
      case 'settings':
        return <SettingsView />;
      case 'calculator':
        return <CalorieDeficitView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Navbar />

      <div className="flex-1 flex w-full">
        <Sidebar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-full pb-24 lg:pb-8">
          {renderActiveTab()}
        </main>
      </div>

      <BottomNav />
      <LogWeightModal
        isOpen={isLogWeightModalOpen}
        onClose={closeLogWeightModal}
        initialDate={logWeightModalParams?.date}
        initialUserId={logWeightModalParams?.userId}
      />
      <MealTemplatesModal
        isOpen={isTemplatesModalOpen}
        onClose={closeTemplatesModal}
        defaultMealType={templatesModalMeal}
      />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
