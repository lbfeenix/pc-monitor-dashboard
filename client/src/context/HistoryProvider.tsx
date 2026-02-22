import { useState, useCallback } from 'react';
import { HistoryContext } from './HistoryContext';
import { THistoryContextValue, THistoryDataPoint, TMonitorData } from '../types';

/**
 * HistoryProvider - Manages historical monitoring data in memory
 * Stores up to maxPoints data points per client for charting
 */
export const HistoryProvider = ({ 
	children,
	maxPoints = 100 
}: { 
	children: React.ReactNode;
	maxPoints?: number;
}) => {
	// Store history for each client by index
	// Key: clientIndex, Value: array of data points
	const [history, setHistory] = useState<Map<number, THistoryDataPoint[]>>(new Map());

	/**
	 * Add a new data point to a client's history
	 * Automatically maintains the maxPoints limit using a sliding window
	 */
	const addDataPoint = useCallback((clientIndex: number, data: TMonitorData) => {
		setHistory(prev => {
			const newHistory = new Map(prev);
			const clientHistory = newHistory.get(clientIndex) || [];
			
			// Add new point with current timestamp
			const newPoint: THistoryDataPoint = {
				timestampData: Date.now(),
				timestampServer: Date.now(),
				data
			};
			
			const updatedHistory = [...clientHistory, newPoint];
			
			// Keep only last maxPoints entries (sliding window)
			if (updatedHistory.length > maxPoints) {
				updatedHistory.shift(); // Remove oldest
			}
			
			newHistory.set(clientIndex, updatedHistory);
			return newHistory;
		});
	}, [maxPoints]);

	/**
	 * Get history for a specific client
	 * Optionally limit the number of returned points
	 */
	const getHistory = useCallback((clientIndex: number, maxPointsReturn?: number): THistoryDataPoint[] => {
		const clientHistory = history.get(clientIndex) || [];
		
		if (maxPointsReturn && maxPointsReturn < clientHistory.length) {
			// Return only the last N points
			return clientHistory.slice(-maxPointsReturn);
		}
		
		return clientHistory;
	}, [history]);

	/**
	 * Clear history for a specific client
	 */
	const clearHistory = useCallback((clientIndex: number) => {
		setHistory(prev => {
			const newHistory = new Map(prev);
			newHistory.delete(clientIndex);
			return newHistory;
		});
	}, []);

	/**
	 * Clear all history for all clients
	 */
	const clearAllHistory = useCallback(() => {
		setHistory(new Map());
	}, []);

	const value: THistoryContextValue = {
		addDataPoint,
		getHistory,
		clearHistory,
		clearAllHistory,
	};

	return (
		<HistoryContext.Provider value={value}>
			{children}
		</HistoryContext.Provider>
	);
};
