import { useContext } from 'react';
import { HistoryContext } from './HistoryContext';
import type { THistoryContextValue } from '../types';

/**
 * Hook to use history context
 * Provides access to historical monitoring data
 */
export const useHistory = (): THistoryContextValue => {
	const context = useContext(HistoryContext);
	if (!context) {
		throw new Error('useHistory must be used within HistoryProvider');
	}
	return context;
};
