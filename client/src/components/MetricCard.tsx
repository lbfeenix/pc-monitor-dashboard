import './MetricCard.css';

interface MetricDetail {
	label: string;
	value: string;
}

interface MetricCardProps {
	title: string;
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

/**
 * MetricCard component displays a single metric (CPU, RAM, GPU, Disk, etc.)
 * with optional progress bar and color-coded percentage
 */
const MetricCard = ({ title, details, percentage }: MetricCardProps) => {
	return (
		<div className="metric-card">
			<div className="metric-header">
				<h3 className="metric-title">{title}</h3>
				{percentage !== null && percentage !== undefined && (
					<span className={`metric-percentage ${getColorClass(percentage)}`}>
						{percentage.toFixed(1)}%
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
				{details.map((detail, index) => (
					<div key={index} className="metric-detail-item">
						<span className="detail-label">{detail.label}:</span>
						<span className="detail-value">{detail.value}</span>
					</div>
				))}
			</div>
		</div>
	);
};

export { MetricCard };
export type { MetricDetail };
