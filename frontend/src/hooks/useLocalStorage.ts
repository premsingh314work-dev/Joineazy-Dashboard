import { useState, useEffect, useCallback, type Dispatch, type SetStateAction } from 'react';

/**
 * Custom hook for persisting state in localStorage with safe JSON handling.
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, Dispatch<SetStateAction<T>>, string | null] {
  const [storageError, setStorageError] = useState<string | null>(null);

  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item !== null ? (JSON.parse(item) as T) : initialValue;
    } catch (err) {
      console.error(`Failed to read localStorage key "${key}":`, err);
      setStorageError(`Unable to read saved data for "${key}".`);
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
      setStorageError(null);
    } catch (err) {
      console.error(`Failed to write localStorage key "${key}":`, err);
      setStorageError('Unable to save changes to local storage.');
    }
  }, [key, storedValue]);

  const setValue: Dispatch<SetStateAction<T>> = useCallback((value) => {
    setStoredValue((prev) =>
      typeof value === 'function' ? (value as (prevState: T) => T)(prev) : value
    );
  }, []);

  return [storedValue, setValue, storageError];
}
