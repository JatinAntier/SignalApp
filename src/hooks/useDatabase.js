// ─── FILE: src/hooks/useDatabase.js ──────────────────────────────────

/**
 * Custom hook for database-related health checks and status monitoring.
 * @module hooks/useDatabase
 */

import { useEffect, useState } from 'react';

import Database from '../db/Database';

/**
 * Hook providing database initialization status and simple query methods.
 * @returns {Object} Database status and query helpers
 */
export const useDatabase = () => {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const init = async () => {
      try {
        await Database.open();
        setIsReady(true);
      } catch (err) {
        setError(err.message || 'Database failed to open');
        setIsReady(false);
      }
    };
    init();

    return () => {
      // Database is a singleton, closing may affect other parts
      // Database.close();
    };
  }, []);

  const clearAllData = async () => {
    try {
      await Database.clearAll();
      return true;
    } catch (err) {
      setError(err.message || 'Failed to clear database');
      return false;
    }
  };

  const checkHealth = async () => {
    try {
      const result = await Database.executeSql('SELECT 1;');
      return result.rows.length > 0;
    } catch (err) {
      return false;
    }
  };

  return {
    isReady,
    error,
    clearAllData,
    checkHealth,
  };
};

export default useDatabase;
