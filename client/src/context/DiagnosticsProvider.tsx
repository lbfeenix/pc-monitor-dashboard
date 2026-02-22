import { useState, useCallback } from 'react';
import { DiagnosticsContext } from './DiagnosticsContext';
import type { TDiagnosticsContextValue, TDiagnosticsDataPoint, TEndpointObject } from '../types';

const parseTimestamp = (value?: string): number => {
	if (!value) return Date.now();
	const parsed = Date.parse(value);
	return Number.isNaN(parsed) ? Date.now() : parsed;
};

/**
 * DiagnosticsProvider - Manages diagnostics data from /status endpoint in memory
 * Stores up to maxPoints data points per client for later rendering
 */
export const DiagnosticsProvider = ({
	children,
	maxPoints = 100,
}: {
	children: React.ReactNode;
	maxPoints?: number;
}) => {
	const [history, setHistory] = useState<Map<number, TDiagnosticsDataPoint[]>>(new Map());

	const addDiagnosticsPoint = useCallback((
		clientIndex: number,
		diagnostics: TEndpointObject,
		timestampData?: string,
		timestampServer?: string,
	) => {
		setHistory(prev => {
			const newHistory = new Map(prev);
			const clientHistory = newHistory.get(clientIndex) || [];

			const newPoint: TDiagnosticsDataPoint = {
				timestampData: parseTimestamp(timestampData),
				timestampServer: parseTimestamp(timestampServer),
				data: diagnostics,
			};

			const updatedHistory = [...clientHistory, newPoint];
			if (updatedHistory.length > maxPoints) {
				updatedHistory.shift();
			}

			newHistory.set(clientIndex, updatedHistory);
			return newHistory;
		});
	}, [maxPoints]);

	const getDiagnosticsHistory = useCallback((clientIndex: number, maxPointsReturn?: number): TDiagnosticsDataPoint[] => {
		const clientHistory = history.get(clientIndex) || [];

		if (maxPointsReturn && maxPointsReturn < clientHistory.length) {
			return clientHistory.slice(-maxPointsReturn);
		}

		return clientHistory;
	}, [history]);

	const clearDiagnosticsHistory = useCallback((clientIndex: number) => {
		setHistory(prev => {
			const newHistory = new Map(prev);
			newHistory.delete(clientIndex);
			return newHistory;
		});
	}, []);

	const clearAllDiagnosticsHistory = useCallback(() => {
		setHistory(new Map());
	}, []);

	const value: TDiagnosticsContextValue = {
		addDiagnosticsPoint,
		getDiagnosticsHistory,
		clearDiagnosticsHistory,
		clearAllDiagnosticsHistory,
	};

	return (
		<DiagnosticsContext.Provider value={value}>
			{children}
		</DiagnosticsContext.Provider>
	);
};
