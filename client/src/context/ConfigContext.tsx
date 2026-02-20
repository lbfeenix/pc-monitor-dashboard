import { useState, useEffect } from 'react';
import { ConfigContext } from './ConfigContext';
import { TConfigContextValue, TConfigData } from '../types';

/**
 * ConfigProvider - Manages application configuration and update interval
 * Loads config once and shares it across the app via Context API
 */
export const ConfigProvider = ({ children }: { children: React.ReactNode }) => {
	const [updateIntervalSeconds, setUpdateIntervalSeconds] = useState<number>(2);
	const [data, setData] = useState<TConfigData | null>(null);
	const [loading, setLoading] = useState<boolean>(true);
	const [error, setError] = useState<string | null>(null);

	const checkBeforeLoadConfigSetUpdateIntervalSeconds = (interval: number) => {
		if (interval === updateIntervalSeconds) return; // No change
		setUpdateIntervalSeconds(interval);
	};

	// Load config and interval on mount
	useEffect(() => {
		const loadConfig = async () => {
			setLoading(true);
			setError(null);

			try {
				// Load config.json
				const response = await fetch('/config.json');
				if (!response.ok) {
					throw new Error('Failed to load config');
				}
				const configData = await response.json();
				setData(configData);

				// Check localStorage first
				// Set interval: localStorage > config.json > default (2)
				const savedInterval = localStorage.getItem('updateIntervalSeconds');
				if (savedInterval) {
					checkBeforeLoadConfigSetUpdateIntervalSeconds(Number(savedInterval) || 2);
				} else {
					checkBeforeLoadConfigSetUpdateIntervalSeconds(configData.updateIntervalSeconds || 2);
				}
			} catch (err) {
				console.error('Failed to load config:', err);
				setError(err instanceof Error ? err.message : 'Unknown error');
				
				// Try to use saved interval even if config fails
				const savedInterval = localStorage.getItem('updateIntervalSeconds');
				if (savedInterval) {
					checkBeforeLoadConfigSetUpdateIntervalSeconds(Number(savedInterval) || 2);
				}
			} finally {
				setLoading(false);
			}
		};

		loadConfig();
	}, []);

	const handleIntervalChange = (interval: number) => {
		if (interval === updateIntervalSeconds) return; // No change
		setUpdateIntervalSeconds(interval);
		localStorage.setItem('updateIntervalSeconds', interval.toString());
	};

	const value: TConfigContextValue = {
		updateIntervalSeconds,
		setUpdateIntervalSeconds: handleIntervalChange,
		data,
		loading,
		error,
	};

	return (
		<ConfigContext.Provider value={value}>
			{children}
		</ConfigContext.Provider>
	);
}
