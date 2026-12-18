import { useEffect, useState, useRef } from "react";
import { useConfig } from '../context/useConfig';
import { useHistory } from '../context/useHistory';
import { useDiagnostics } from '../context/useDiagnostics';
import { SystemCard } from './SystemCard';
import type {
	TConfigDataClient,
	TDynamicMonitorData,
	TEndpointObject,
	TMonitorData,
	TStaticMonitorData,
} from '../types.ts';
import './Monitor.css';
import StatusMessage from "./StatusMessage.tsx";
import { mergeMonitorPayload } from "../helpers/mergeMonitorPayload.ts";

const isObjectRecord = (value: unknown): value is TEndpointObject => (
	typeof value === 'object' && value !== null && !Array.isArray(value)
);


/**
 * Monitor component - main orchestrator for PC monitoring dashboard
 * Manages data fetching and displays system cards
 */
const Monitor = () => {
	const {
		data: config,
		error: errorConfig,
		loading: loadingConfig,
		intervalSecondsDynamic,
		intervalSecondsStatic,
	} = useConfig();
	const { addDataPoint } = useHistory();
	const { addDiagnosticsPoint } = useDiagnostics();
	const [clients, setClients] = useState<TConfigDataClient[]>();
	const [data, setData] = useState<TMonitorData[]>();
	const [staticData, setStaticData] = useState<TStaticMonitorData[]>();
	const [dynamicData, setDynamicData] = useState<TDynamicMonitorData[]>();
	const [loadings, setLoadings] = useState<boolean[]>();
	const [errors, setErrors] = useState<(string | boolean)[]>();
	const prevIntervalRef = useRef<number | undefined>(undefined);
	const staticDataRef = useRef<TStaticMonitorData[] | undefined>(undefined);
	const dynamicTimeoutsRef = useRef<Array<ReturnType<typeof setTimeout> | undefined>>([]);
	const staticTimeoutsRef = useRef<Array<ReturnType<typeof setTimeout> | undefined>>([]);
	const dynamicConsecutiveErrorsRef = useRef<number[]>([]);
	const staticConsecutiveErrorsRef = useRef<number[]>([]);
	const dynamicBackoffRef = useRef<boolean[]>([]);
	const staticBackoffRef = useRef<boolean[]>([]);

	// Extract clients from config when it loads
	useEffect(() => {
		if (config) {
			setClients(config.clients || []);
		}
	}, [config]);

	useEffect(() => {
		staticDataRef.current = staticData;
	}, [staticData]);

	useEffect(() => {
		if (!clients) return;

		setData(prev => {
			const mergedData = [...(prev || [])];
			for (let i = 0; i < clients.length; i++) {
				const merged = mergeMonitorPayload(staticData?.[i], dynamicData?.[i]);
				if (merged) {
					mergedData[i] = merged;
				}
			}
			return mergedData;
		});
	}, [clients, staticData, dynamicData]);

	const fetchStaticData = async ({ index }: TConfigDataClient & { index: number }): Promise<boolean> => {
		setLoadings(prev => {
			const newLoading = [...(prev || [])];
			newLoading[index] = true;
			return newLoading;
		});

		try {
			const response = await fetch(`/api/clients/${index}/static`, {
				method: 'GET',
				headers: { 'X-Dashboard-Request': '1' },
			});

			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`);
			}

			const result = await response.json() as TStaticMonitorData;
			setStaticData(prev => {
				const next = [...(prev || [])];
				next[index] = result;
				return next;
			});
			setErrors(prev => {
				const newError = [...(prev || [])];
				newError[index] = false;
				return newError;
			});
			return true;
		} catch (err) {
			setErrors(prev => {
				const newError = [...(prev || [])];
				newError[index] = err instanceof Error ? err.message : 'Unknown error occurred';
				return newError;
			});
			return false;
		} finally {
			setLoadings(prev => {
				const newLoading = [...(prev || [])];
				newLoading[index] = false;
				return newLoading;
			});
		}
	};

	const fetchNewData = async ({ index }: TConfigDataClient & { index: number }): Promise<boolean> => {
		setLoadings(prev => {
			const newLoading = [...(prev || [])];
			newLoading[index] = true;
			return newLoading;
		});
		
		try {
			const response = await fetch(`/api/clients/${index}/status`, {
				method: 'GET',
				headers: { 'X-Dashboard-Request': '1' },
			});
			
			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`)
			}
			
			const result = await response.json() as TDynamicMonitorData;
			if (isObjectRecord(result.diagnostics)) {
				addDiagnosticsPoint(index, result.diagnostics, result.timestampData, result.timestampServer);
			}
			setDynamicData(prev => {
				const next = [...(prev || [])];
				next[index] = result;
				return next;
			});

			const merged = mergeMonitorPayload(staticDataRef.current?.[index], result);
			if (merged) {
				addDataPoint(index, merged);
			}
			setErrors(prev => {
				const newError = [...(prev || [])];
				newError[index] = false;
				return newError;
			});
			return true;
		} catch (err) {
			setErrors(prev => {
				const newError = [...(prev || [])];
				newError[index] = err instanceof Error ? err.message : 'Unknown error occurred';
				return newError;
			});
			return false;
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

		let disposed = false;

		const clearTimeouts = (timeouts: Array<ReturnType<typeof setTimeout> | undefined>) => {
			timeouts.forEach(timeoutId => {
				if (timeoutId !== undefined) {
					clearTimeout(timeoutId);
				}
			});
		};

		const ensurePollingState = (index: number) => {
			if (dynamicConsecutiveErrorsRef.current[index] === undefined) {
				dynamicConsecutiveErrorsRef.current[index] = 0;
			}
			if (staticConsecutiveErrorsRef.current[index] === undefined) {
				staticConsecutiveErrorsRef.current[index] = 0;
			}
			if (dynamicBackoffRef.current[index] === undefined) {
				dynamicBackoffRef.current[index] = false;
			}
			if (staticBackoffRef.current[index] === undefined) {
				staticBackoffRef.current[index] = false;
			}
		};

		const getNextDelayMs = (seconds: number, isBackoff: boolean) => {
			const multiplier = isBackoff ? 10 : 1;
			return seconds * multiplier * 1000;
		};

		const scheduleDynamicPoll = (index: number, delayMs: number) => {
			dynamicTimeoutsRef.current[index] = setTimeout(async () => {
				if (disposed) return;

				const client = clients[index];
				if (!client) return;

				const isSuccess = await fetchNewData({ ...client, index });
				if (disposed) return;

				if (isSuccess) {
					dynamicConsecutiveErrorsRef.current[index] = 0;
					dynamicBackoffRef.current[index] = false;
				} else {
					dynamicConsecutiveErrorsRef.current[index] += 1;
					if (dynamicConsecutiveErrorsRef.current[index] >= 2) {
						dynamicBackoffRef.current[index] = true;
					}
				}

				scheduleDynamicPoll(index, getNextDelayMs(intervalSecondsDynamic, dynamicBackoffRef.current[index]));
			}, delayMs);
		};

		const scheduleStaticPoll = (index: number, delayMs: number) => {
			staticTimeoutsRef.current[index] = setTimeout(async () => {
				if (disposed) return;

				const client = clients[index];
				if (!client) return;

				const isSuccess = await fetchStaticData({ ...client, index });
				if (disposed) return;

				if (isSuccess) {
					staticConsecutiveErrorsRef.current[index] = 0;
					staticBackoffRef.current[index] = false;
				} else {
					staticConsecutiveErrorsRef.current[index] += 1;
					if (staticConsecutiveErrorsRef.current[index] >= 2) {
						staticBackoffRef.current[index] = true;
					}
				}

				scheduleStaticPoll(index, getNextDelayMs(intervalSecondsStatic, staticBackoffRef.current[index]));
			}, delayMs);
		};

		clearTimeouts(dynamicTimeoutsRef.current);
		clearTimeouts(staticTimeoutsRef.current);

		clients.forEach((_, index) => {
			ensurePollingState(index);
			scheduleStaticPoll(index, 0);
			scheduleDynamicPoll(index, 0);
		});

		// Send interval to servers only when it actually changes (not on initial mount)
		if (prevIntervalRef.current !== undefined && prevIntervalRef.current !== intervalSecondsDynamic) {
			clients.forEach((client, index) => {
				postRefreshInterval({ ...client, index, interval: intervalSecondsDynamic });
			});
		}
		prevIntervalRef.current = intervalSecondsDynamic;

		return () => {
			disposed = true;
			clearTimeouts(dynamicTimeoutsRef.current);
			clearTimeouts(staticTimeoutsRef.current);
		};
	}, [clients, intervalSecondsDynamic, intervalSecondsStatic]);

	const postRefreshInterval = async ({ index, interval }: TConfigDataClient & { index: number, interval: number }) => {
		try {
			const response = await fetch(`/api/clients/${index}/config`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'X-Dashboard-Request': '1'
				},
				body: JSON.stringify({ intervalSecondsDynamic: interval }),
			});
			if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
			setErrors(prev => {
				const newError = [...(prev || [])];
				newError[index] = false;
				return newError;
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
			<StatusMessage config={config} data={data} loadings={loadings} errors={errors} loadingConfig={loadingConfig} errorConfig={errorConfig} />
			<div className="systems-container">
				{data && data?.map((entry, index) => (
					!!entry && <SystemCard
						key={index}
						clientIndex={index}
						hostname={entry.hostname}
						osCaption={entry.osCaption}
						timestampData={entry.timestampData}
						timestampServer={entry.timestampServer}
						data={entry.data}
						loading={loadings ? loadings[index] : false}
						error={errors ? errors[index] : undefined}
						intervalSecondsDynamic={intervalSecondsDynamic}
					/>
				))}
			</div>
		</div>
	);
};

export { Monitor };
