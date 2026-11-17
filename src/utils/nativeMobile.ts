import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';

/**
 * Configure native mobile features when running inside an Android/Capacitor environment
 */
export const initNativeMobile = async (theme: 'light' | 'dark') => {
  if (!Capacitor.isNativePlatform()) {
    return;
  }

  try {
    // Configure Status Bar
    if (theme === 'dark') {
      await StatusBar.setStyle({ style: Style.Dark });
      await StatusBar.setBackgroundColor({ color: '#020617' });
    } else {
      await StatusBar.setStyle({ style: Style.Light });
      await StatusBar.setBackgroundColor({ color: '#F8FAFC' });
    }
  } catch (err) {
    console.warn('Native status bar initialization note:', err);
  }
};

/**
 * Update native status bar when theme changes
 */
export const updateNativeStatusBar = async (theme: 'light' | 'dark') => {
  if (!Capacitor.isNativePlatform()) return;

  try {
    if (theme === 'dark') {
      await StatusBar.setStyle({ style: Style.Dark });
      await StatusBar.setBackgroundColor({ color: '#020617' });
    } else {
      await StatusBar.setStyle({ style: Style.Light });
      await StatusBar.setBackgroundColor({ color: '#F8FAFC' });
    }
  } catch (err) {
    // ignore in unsupported environments
  }
};
