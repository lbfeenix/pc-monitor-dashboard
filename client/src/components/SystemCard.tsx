import { useTranslation } from 'react-i18next';
import { MetricCard } from './MetricCard';
import { StatusContainer } from './StatusContainer.tsx';
import type { TMetricDetail, TMonitorDataData } from '../types.ts';
import './SystemCard.css';

interface ISystemCard {
	clientIndex: number;
	hostname: string;
	osCaption: string;
	timestampData: string;
	timestampServer: string;
	data: TMonitorDataData;
	loading: boolean;
	error?: string | boolean;
	intervalSecondsDynamic: number;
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
	clientIndex,
	hostname, 
	osCaption, 
	timestampData, 
	timestampServer, 
	data, 
	loading, 
	error, 
	intervalSecondsDynamic 
}: ISystemCard) => {
	const { t } = useTranslation();

	return (
		<div className="system-card">
			{/* System Card Header */}
			<div className="system-card-header">
				<div className="system-info">
					<h2 className="system-hostname"><i className="fa-solid fa-computer"></i> {hostname}</h2>
					<p className="system-os">{osCaption}</p>
				</div>
				<StatusContainer clientIndex={clientIndex} error={error} loading={loading} timestampData={timestampData} timestampServer={timestampServer} intervalSecondsDynamic={intervalSecondsDynamic} />
			</div>

			{/* Error Display */}
			{!!error && (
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
								metricIndex={0}
								clientIndex={clientIndex}
								title={t(`metricTitle.${key}`)}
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
									metricIndex={i}
									clientIndex={clientIndex}
									title={`${t(`metricTitle.${key}`)}${value.length > 1 ? ` ${i + 1}` : ''}`}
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
