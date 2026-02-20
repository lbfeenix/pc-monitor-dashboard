import { useTranslation } from 'react-i18next';
import { MetricCard } from './MetricCard';
import { StatusBadge, type StatusType } from './StatusBadge';
import type { TMetricDetail, TMonitorDataData } from '../types.ts';
import './SystemCard.css';

interface ISystemCard {
	hostname: string;
	osCaption: string;
	timestamp: string;
	data: TMonitorDataData;
	isLoading: boolean;
	error?: string | boolean;
	updateIntervalSeconds: number;
}

/**
 * Safely convert value to string
 */
const valueToString = (value: unknown): string => {
	if (value === null || value === undefined) return '';
	if (typeof value === 'string') return value;
	if (typeof value === 'number' || typeof value === 'boolean') return String(value);
	if (typeof value === 'object') return JSON.stringify(value);
	return String(value);
};

const metricCardSortArr = ['cpu', 'ram', 'gpu', 'disk', 'network'];
const metricCardSort = (a: unknown[], b: unknown[]) => metricCardSortArr.indexOf(a[0] as string) - metricCardSortArr.indexOf(b[0] as string);

/**
 * SystemCard component displays monitoring data for a single PC system
 * including status, metrics, and detailed information
 */
const SystemCard = ({ 
	hostname, 
	osCaption, 
	timestamp, 
	data, 
	isLoading, 
	error,
	updateIntervalSeconds 
}: ISystemCard) => {
	const { t } = useTranslation();

	// Calculate status
	const isOnline = !error;
	const timeSinceUpdate = new Date().getTime() - new Date(timestamp).getTime();
	const isStale = timeSinceUpdate > updateIntervalSeconds * 2000;
	
	let status: StatusType = 'online';
	if (isLoading) {
		status = 'loading';
	} else if (!isOnline) {
		status = 'offline';
	} else if (isStale) {
		status = 'stale';
	}

	return (
		<div className="system-card">
			{/* System Card Header */}
			<div className="system-card-header">
				<div className="system-info">
					<h2 className="system-hostname"><i className="fa-solid fa-computer"></i> {hostname}</h2>
					<p className="system-os">{osCaption}</p>
				</div>
				<div className="system-status-container">
					<StatusBadge status={status} />
					<p className="system-timestamp">
						{t('config.timestamp')}: {new Date(timestamp).toLocaleString()}
					</p>
				</div>
			</div>

			{/* Error Display */}
			{error && (
				<div className="system-error">
					<i className="fa-solid fa-triangle-exclamation"></i> {t('app.error')}: {error}
				</div>
			)}

			{/* Metrics Grid */}
			<div className="metrics-grid">
				{Object.entries(data).sort(metricCardSort).map(([key, value]) => {
					// Handle object values (like CPU, RAM, etc.)
					if (!Array.isArray(value) && typeof value === 'object') {
						const details: TMetricDetail[] = Object.entries(value).map(([subKey, subValue]) => ({
							label: subKey,
							value: valueToString(subValue)
						}));

						return (
							<MetricCard
								key={key}
								type={key}
								index={0}
								title={t(`data.${key}`)}
								details={details}
							/>
						);
					}
					
					// Handle array values (like GPUs, disks, network adapters)
					if (Array.isArray(value)) {
						return value.map((item, i) => {
							const details: TMetricDetail[] = Object.entries(item).map(([subKey, subValue]) => ({
								label: subKey,
								value: valueToString(subValue)
							}));

							return (
								<MetricCard
									key={`${key}-${i}`}
									type={key}
									index={i}
									title={`${t(`data.${key}`)}${value.length > 1 ? ` ${i + 1}` : ''}`}
									details={details}
								/>
							);
						});
					}

					return null;
				})}
			</div>
		</div>
	);
};

export { SystemCard };
