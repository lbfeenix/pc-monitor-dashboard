import './MetricCard.css';
import { MetricCardConfig } from './MetricCardConfig';
import { TMetricDetail } from '../types';
import { DetailRow } from './MetricCard/DetailRow';
import { useState } from 'react';
import { Header } from './MetricCard/Header';

interface IMetricCard {
	title: string;
	type: string;
	details: TMetricDetail[];
}

const metricDetailsSort = (type: string) => (a: TMetricDetail, b: TMetricDetail) => (
	(MetricCardConfig[type]?.[a.label]?.position ?? 0) - (MetricCardConfig[type]?.[b.label]?.position ?? 0)
);
const metricDetailsFilter = (type: string, showExtended: boolean) => (detail: TMetricDetail) => (
	!MetricCardConfig[type]?.[detail.label]?.hidden && (showExtended || !MetricCardConfig[type]?.[detail.label]?.extended)
);

/**
 * MetricCard component displays a single metric (CPU, RAM, GPU, Disk, etc.)
 */
const MetricCard = ({ title, type, details }: IMetricCard) => {
	const [showExtended, setShowExtended] = useState<boolean>(false);
	const isExtendedAvailable = details.some(detail => MetricCardConfig[type]?.[detail.label]?.extended);

	return (
		<div className="metric-card" onClick={() => setShowExtended(prev => !prev)}>
			<Header title={title} type={type} details={details} />
			<div className="metric-details">
				{details.filter(detail => MetricCardConfig[type]?.[detail.label] && metricDetailsFilter(type, showExtended)(detail)).sort(metricDetailsSort(type)).map((detail) => (
					<DetailRow key={detail.label} type={type} detail={detail} />
				))}
				{showExtended ? (
					<>
						<hr className="metric-divider" />
						{details.filter(detail => !MetricCardConfig[type]?.[detail.label] && metricDetailsFilter(type, showExtended)(detail)).sort(metricDetailsSort(type)).map((detail) => (
							<DetailRow key={detail.label} type={type} detail={detail} />
						))}
					</>
				) : null}
			</div>
			{isExtendedAvailable && (
				<div className="extended-toggle">
					<i className={`fa-solid ${showExtended ? 'fa-chevron-up' : 'fa-chevron-down'}`}></i>
				</div>
			)}
		</div>
	);
};

export { MetricCard };
