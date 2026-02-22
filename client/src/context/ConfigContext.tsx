import { useState, useEffect } from 'react';
import { ConfigContext } from './ConfigContext';
import { TConfigContextValue, TConfigData } from '../types';

/**
 * ConfigProvider - Manages application configuration and update interval
 * Loads config once and shares it across the app via Context API
 */
export const ConfigProvider = ({ children }: { children: React.ReactNode }) => {
	const [intervalSecondsDynamic, setIntervalSecondsDynamic] = useState<number>(2);
	const [data, setData] = useState<TConfigData | null>(null);
	const [loading, setLoading] = useState<boolean>(true);
	const [error, setError] = useState<string | boolean>(false);

	const checkBeforeLoadConfigSetIntervalSecondsDynamic = (interval: number) => {
		if (interval === intervalSecondsDynamic) return; // No change
		setIntervalSecondsDynamic(interval);
	};

	// Load config and interval on mount
	useEffect(() => {
		const loadConfig = async () => {
			setLoading(true);
			setError(false);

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
				const savedInterval = localStorage.getItem('intervalSecondsDynamic');
				if (savedInterval) {
					checkBeforeLoadConfigSetIntervalSecondsDynamic(Number(savedInterval) || 2);
				} else {
					checkBeforeLoadConfigSetIntervalSecondsDynamic(configData.intervalSecondsDynamic || 2);
				}
			} catch (err) {
				console.error('Failed to load config:', err);
				setError(err instanceof Error ? err.message : 'Unknown error');
				
				// Try to use saved interval even if config fails
				const savedInterval = localStorage.getItem('intervalSecondsDynamic');
				if (savedInterval) {
					checkBeforeLoadConfigSetIntervalSecondsDynamic(Number(savedInterval) || 2);
				}
			} finally {
				setLoading(false);
			}
		};

		loadConfig();
	}, []);

	const handleIntervalChange = (interval: number) => {
		if (interval === intervalSecondsDynamic) return; // No change
		setIntervalSecondsDynamic(interval);
		localStorage.setItem('intervalSecondsDynamic', interval.toString());
	};

	const value: TConfigContextValue = {
		intervalSecondsDynamic,
		setIntervalSecondsDynamic: handleIntervalChange,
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
