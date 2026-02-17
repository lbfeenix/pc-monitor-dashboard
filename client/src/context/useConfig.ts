import { useContext } from 'react';
import { ConfigContext } from './ConfigContext';
import type { TConfigContextValue } from '../types';

/**
 * Hook to use config context
 */
export const useConfig = (): TConfigContextValue => {
	const context = useContext(ConfigContext);
	if (!context) {
		throw new Error('useConfig must be used within ConfigProvider');
	}
	return context;
}
