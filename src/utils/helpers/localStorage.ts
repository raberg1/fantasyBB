import { STORAGE_KEYS, APP_VERSION } from './constants';

interface StorageWrapper<T> {
  version: string;
  timestamp: string;
  data: T;
}

/**
 * Save data to localStorage with versioning
 */
export function saveToStorage<T>(key: string, data: T): void {
  try {
    const wrapper: StorageWrapper<T> = {
      version: APP_VERSION,
      timestamp: new Date().toISOString(),
      data,
    };
    localStorage.setItem(key, JSON.stringify(wrapper));
  } catch (error) {
    console.error(`Error saving to localStorage (${key}):`, error);
    // Check if quota exceeded
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      console.error('localStorage quota exceeded');
      // TODO: Show user warning
    }
  }
}

/**
 * Load data from localStorage
 */
export function loadFromStorage<T>(key: string): T | null {
  try {
    const item = localStorage.getItem(key);
    if (!item) return null;

    const wrapper: StorageWrapper<T> = JSON.parse(item);

    // TODO: Add version migration logic if needed
    if (wrapper.version !== APP_VERSION) {
      console.warn(`Storage version mismatch for ${key}: ${wrapper.version} vs ${APP_VERSION}`);
      // For now, still return the data
    }

    return wrapper.data;
  } catch (error) {
    console.error(`Error loading from localStorage (${key}):`, error);
    return null;
  }
}

/**
 * Remove data from localStorage
 */
export function removeFromStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(`Error removing from localStorage (${key}):`, error);
  }
}

/**
 * Clear all app data from localStorage
 */
export function clearAllStorage(): void {
  Object.values(STORAGE_KEYS).forEach((key) => {
    removeFromStorage(key);
  });
}

/**
 * Check localStorage usage
 */
export function getStorageUsage(): { used: number; total: number; percentage: number } {
  let used = 0;

  Object.values(STORAGE_KEYS).forEach((key) => {
    const item = localStorage.getItem(key);
    if (item) {
      used += item.length;
    }
  });

  // Most browsers have a 5-10MB limit
  // We'll assume 5MB as a conservative estimate
  const total = 5 * 1024 * 1024; // 5MB in bytes
  const percentage = (used / total) * 100;

  return { used, total, percentage };
}

/**
 * Check if localStorage is available
 */
export function isLocalStorageAvailable(): boolean {
  try {
    const test = '__localStorage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}
