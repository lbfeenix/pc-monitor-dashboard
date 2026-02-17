import { useTranslation } from 'react-i18next';
import './MetricCard.css';
import { MetricCardConfig } from './MetricCardConfig';

interface MetricDetail {
	label: string;
	value: string;
}

interface MetricCardProps {
	title: string;
	type: string;
	details: MetricDetail[];
	percentage?: number | null;
}

/**
 * Get color class based on percentage value
 */
const getColorClass = (value: number): string => {
	if (value >= 86) return 'error';
	if (value >= 61) return 'warning';
	return 'success';
};

const metricDetailsSort = (type: string) => (a: MetricDetail, b: MetricDetail) => (
	(MetricCardConfig[type]?.[a.label]?.position ?? 0) - (MetricCardConfig[type]?.[b.label]?.position ?? 0)
);
const metricDetailsFilter = (type: string) => (detail: MetricDetail) => (
	!MetricCardConfig[type]?.[detail.label]?.hidden
);

/**
 * MetricCard component displays a single metric (CPU, RAM, GPU, Disk, etc.)
 * with optional progress bar and color-coded percentage
 */
const MetricCard = ({ title, type, details, percentage }: MetricCardProps) => {
	const { t } = useTranslation()

	return (
		<div className="metric-card">
			<div className="metric-header">
				<h3 className="metric-title">{title}</h3>
				{percentage !== null && percentage !== undefined && (
					<span className={`metric-percentage ${getColorClass(percentage)}`}>
						{percentage.toFixed(0)}%
					</span>
				)}
			</div>
			{percentage !== null && percentage !== undefined && (
				<div className="progress-bar-container">
					<div 
						className={`progress-bar ${getColorClass(percentage)}`}
						style={{ width: `${Math.min(percentage, 100)}%` }}
					></div>
				</div>
			)}
			<div className="metric-details">
				{details.filter(metricDetailsFilter(type)).sort(metricDetailsSort(type)).map((detail, index) => (
					<div key={index} className="metric-detail-item">
						<span className="detail-label">{t(`metric.${type}.${detail.label}`, { defaultValue: detail.label })}:</span>
						<span className="detail-value">{MetricCardConfig[type]?.[detail.label]?.transform?.(detail.value, t) ?? detail.value}</span>
					</div>
				))}
			</div>
		</div>
	);
};

export { MetricCard };
export type { MetricDetail };
