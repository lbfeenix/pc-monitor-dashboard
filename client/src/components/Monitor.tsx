import { useEffect, useState, useRef } from "react";
import { useTranslation } from 'react-i18next';
import { useConfig } from '../context/useConfig';
import { useHistory } from '../context/useHistory';
import { SystemCard } from './SystemCard';
import type { TConfigDataClient, TMonitorData } from '../types.ts';
import './Monitor.css';

/**
 * Monitor component - main orchestrator for PC monitoring dashboard
 * Manages data fetching and displays system cards
 */
const Monitor = () => {
	const { t } = useTranslation();
	const { data: config, error: errorConfig, loading: loadingConfig, updateIntervalSeconds } = useConfig();
	const { addDataPoint } = useHistory();
	const [clients, setClients] = useState<TConfigDataClient[]>();
	const [data, setData] = useState<TMonitorData[]>();
	const [loadings, setLoadings] = useState<boolean[]>();
	const [errors, setErrors] = useState<(string | boolean)[]>();
	const prevIntervalRef = useRef<number | undefined>(undefined);

	// Extract clients from config when it loads
	useEffect(() => {
		if (config) {
			setClients((config as any).clients || []);
		}
	}, [config]);

	const fetchNewData = async ({ host, port, password, index }: TConfigDataClient & { index: number }) => {
		setLoadings(prev => {
			const newLoading = [...(prev || [])];
			newLoading[index] = true;
			return newLoading;
		});
		setErrors(prev => {
			const newError = [...(prev || [])];
			newError[index] = false;
			return newError;
		});
		
		try {
			const response = await fetch(`http://${host}:${port}/status`, {
				method: 'GET',
				headers: {
					'Content-Type': 'application/json',
					'X-Auth': password,
				},
			});
			
			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`)
			}
			
			const result = await response.json();
			console.log(result);
			setData(prev => {
				const newData = [...(prev || [])];
				newData[index] = result;
				return newData;
			});
			
			// Add data point to history for charting
			addDataPoint(index, result);
		} catch (err) {
			setErrors(prev => {
				const newError = [...(prev || [])];
				newError[index] = err instanceof Error ? err.message : 'Unknown error occurred';
				return newError;
			});
		} finally {
			setLoadings(prev => {
				const newLoading = [...(prev || [])];
				newLoading[index] = false;
				return newLoading;
			});
		}
  	};

	useEffect(() => {
		if (!clients) return;

		clients.forEach((client, index) => {
			fetchNewData({ ...client, index });
		});

		const interval = setInterval(() => {
			clients.forEach((client, index) => {
				fetchNewData({ ...client, index });
			});
		}, updateIntervalSeconds * 1000);

		// Send interval to servers only when it actually changes (not on initial mount)
		if (prevIntervalRef.current !== undefined && prevIntervalRef.current !== updateIntervalSeconds) {
			clients.forEach((client, index) => {
				postRefreshInterval({ ...client, index, interval: updateIntervalSeconds });
			});
		}
		prevIntervalRef.current = updateIntervalSeconds;

		return () => clearInterval(interval);
	}, [clients, updateIntervalSeconds]);

	const postRefreshInterval = async ({ host, port, password, index, interval }: TConfigDataClient & { index: number, interval: number }) => {
		setErrors(prev => {
			const newError = [...(prev || [])];
			newError[index] = false;
			return newError;
		});

		try {
			await fetch(`http://${host}:${port}/config`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'X-Auth': password
				},
				body: JSON.stringify({ updateIntervalSeconds: interval }),
			});
		} catch (err) {
			setErrors(prev => {
				const newError = [...(prev || [])];
				newError[index] = err instanceof Error ? err.message : 'Unknown error occurred';
				return newError;
			});
		}
	};

	return (
		<div className="monitor">
			{/* Loading / Error States */}
			{loadingConfig && (
				<div className="status-message loading">
					<div className="loading-spinner"></div>
					<p>{t('app.loadingConfig')}</p>
				</div>
			)}
			{errorConfig && (
				<div className="status-message error">
					<p><i className="fa-solid fa-triangle-exclamation"></i> {t('app.errorConfig')}: {errorConfig}</p>
				</div>
			)}
			{!data && !loadingConfig && !errorConfig && (
				<div className="status-message info">
					<p>{t('app.noData')}</p>
				</div>
			)}
			{/* System Cards */}
			<div className="systems-container">
				{data && data?.map((entry, index) => (
					<SystemCard
						key={index}
						hostname={entry.hostname}
						osCaption={entry.osCaption}
						timestamp={entry.timestamp}
						data={entry.data}
						isLoading={loadings ? loadings[index] : false}
						error={errors ? errors[index] : undefined}
						updateIntervalSeconds={updateIntervalSeconds}
					/>
				))}
			</div>
		</div>
	);
};

export { Monitor };
