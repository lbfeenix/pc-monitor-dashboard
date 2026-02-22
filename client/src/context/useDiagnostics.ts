import { useContext } from 'react';
import { DiagnosticsContext } from './DiagnosticsContext';
import type { TDiagnosticsContextValue } from '../types';

/**
 * Hook to use diagnostics context
 */
export const useDiagnostics = (): TDiagnosticsContextValue => {
	const context = useContext(DiagnosticsContext);
	if (!context) {
		throw new Error('useDiagnostics must be used within DiagnosticsProvider');
	}
	return context;
};
