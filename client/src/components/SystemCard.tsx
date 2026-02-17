import { useTranslation } from 'react-i18next';
import { MetricCard, type MetricDetail } from './MetricCard';
import { StatusBadge, type StatusType } from './StatusBadge';
import type { TMonitorDataData } from '../types.ts';
import './SystemCard.css';

interface SystemCardProps {
	hostname: string;
	osCaption: string;
	timestamp: string;
	data: TMonitorDataData;
	isLoading: boolean;
	error?: string | boolean;
	updateIntervalSeconds: number;
}

/**
 * Extract percentage from various value formats
 */
const extractPercentage = (value: any): number | null => {
	if (typeof value === 'number') return value;
	if (typeof value === 'string') {
		const match = value.match(/(\d+(?:\.\d+)?)\s*%/);
		if (match) return parseFloat(match[1]);
	}
	return null;
};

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
}: SystemCardProps) => {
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
					<h2 className="system-hostname"><i className="fas fa-computer"></i> {hostname}</h2>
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
						const entries = Object.entries(value);
						const percentageEntry = entries.find(([k]) => 
							k.toLowerCase().includes('usage') || k.toLowerCase().includes('percent')
						);
						const percentage = percentageEntry ? extractPercentage(percentageEntry[1]) : null;

						const details: MetricDetail[] = entries.map(([subKey, subValue]) => ({
							label: subKey,
							value: valueToString(subValue)
						}));

						return (
							<MetricCard
								key={key}
								type={key}
								title={t(`data.${key}`)}
								details={details}
								percentage={percentage}
							/>
						);
					}
					
					// Handle array values (like GPUs, disks, network adapters)
					if (Array.isArray(value)) {
						return value.map((item, i) => {
							const entries = Object.entries(item);
							const percentageEntry = entries.find(([k]) => 
								k.toLowerCase().includes('usage') || k.toLowerCase().includes('percent')
							);
							const percentage = percentageEntry ? extractPercentage(percentageEntry[1]) : null;

							const details: MetricDetail[] = entries.map(([subKey, subValue]) => ({
								label: subKey,
								value: valueToString(subValue)
							}));

							return (
								<MetricCard
									key={`${key}-${i}`}
									type={key}
									title={`${t(`data.${key}`)}${value.length > 1 ? ` ${i + 1}` : ''}`}
									details={details}
									percentage={percentage}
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
