import { useState, useEffect } from 'react';
import { ConfigContext } from './ConfigContext';
import { TConfigContextValue, TConfigData } from '../types';

const DEFAULT_INTERVAL_SECONDS_DYNAMIC = 2;
const DEFAULT_INTERVAL_SECONDS_STATIC = 60;

const normalizeInterval = (value: unknown, fallback: number): number => {
	const parsed = typeof value === 'number' ? value : Number(value);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

/**
 * ConfigProvider - Manages application configuration and update interval
 * Loads config once and shares it across the app via Context API
 */
export const ConfigProvider = ({ children }: { children: React.ReactNode }) => {
	const [intervalSecondsDynamic, setIntervalSecondsDynamic] = useState<number>(DEFAULT_INTERVAL_SECONDS_DYNAMIC);
	const [intervalSecondsStatic, setIntervalSecondsStatic] = useState<number>(DEFAULT_INTERVAL_SECONDS_STATIC);
	const [data, setData] = useState<TConfigData | null>(null);
	const [loading, setLoading] = useState<boolean>(true);
	const [error, setError] = useState<string | boolean>(false);

	// Load config and interval on mount
	useEffect(() => {
		const applyIntervals = (configData?: TConfigData) => {
			const savedDynamicInterval = localStorage.getItem('intervalSecondsDynamic');
			const savedStaticInterval = localStorage.getItem('intervalSecondsStatic');

			const resolvedDynamic = savedDynamicInterval !== null
				? normalizeInterval(savedDynamicInterval, DEFAULT_INTERVAL_SECONDS_DYNAMIC)
				: normalizeInterval(configData?.intervalSecondsDynamic, DEFAULT_INTERVAL_SECONDS_DYNAMIC);

			const resolvedStatic = savedStaticInterval !== null
				? normalizeInterval(savedStaticInterval, DEFAULT_INTERVAL_SECONDS_STATIC)
				: normalizeInterval(configData?.intervalSecondsStatic, DEFAULT_INTERVAL_SECONDS_STATIC);

			setIntervalSecondsDynamic(resolvedDynamic);
			setIntervalSecondsStatic(resolvedStatic);
		};

		const loadConfig = async () => {
			setLoading(true);
			setError(false);

			try {
				// Load config.json
				const response = await fetch('/api/config', { headers: { 'X-Dashboard-Request': '1' } });
				if (!response.ok) {
					throw new Error('Failed to load config');
				}
				const configData = await response.json();
				setData(configData);
				applyIntervals(configData);
			} catch (err) {
				console.error('Failed to load config:', err);
				setError(err instanceof Error ? err.message : 'Unknown error');

				// Try to use saved intervals even if config fails
				applyIntervals();
			} finally {
				setLoading(false);
			}
		};

		loadConfig();
	}, []);

	const handleDynamicIntervalChange = (interval: number) => {
		const normalizedInterval = normalizeInterval(interval, DEFAULT_INTERVAL_SECONDS_DYNAMIC);
		if (normalizedInterval === intervalSecondsDynamic) return; // No change
		setIntervalSecondsDynamic(normalizedInterval);
		localStorage.setItem('intervalSecondsDynamic', normalizedInterval.toString());
	};

	const handleStaticIntervalChange = (interval: number) => {
		const normalizedInterval = normalizeInterval(interval, DEFAULT_INTERVAL_SECONDS_STATIC);
		if (normalizedInterval === intervalSecondsStatic) return; // No change
		setIntervalSecondsStatic(normalizedInterval);
		localStorage.setItem('intervalSecondsStatic', normalizedInterval.toString());
	};

	const value: TConfigContextValue = {
		intervalSecondsDynamic,
		setIntervalSecondsDynamic: handleDynamicIntervalChange,
		intervalSecondsStatic,
		setIntervalSecondsStatic: handleStaticIntervalChange,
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
