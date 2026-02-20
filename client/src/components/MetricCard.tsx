import './MetricCard.css';
import { MetricCardConfig } from './MetricCardConfig';
import { TMetricDetail } from '../types';
import { DetailRow } from './MetricCard/DetailRow';
import { useState, useEffect } from 'react';
import { Header } from './MetricCard/Header';
import { HistoryChart } from './MetricCard/HistoryChart';

interface IMetricCard {
	title: string;
	type: string;
	index: number;
	details: TMetricDetail[];
}

export const metricDetailsSort = (type: string) => (a: TMetricDetail, b: TMetricDetail) => (
	(MetricCardConfig[type]?.[a.label]?.position ?? 0) - (MetricCardConfig[type]?.[b.label]?.position ?? 0)
);
export const metricDetailsFilter = (type: string, showExtended: boolean) => (detail: TMetricDetail) => (
	!detail.label.startsWith('_') && !MetricCardConfig[type]?.[detail.label]?.hidden && (showExtended || !MetricCardConfig[type]?.[detail.label]?.extended)
);

const STORAGE_KEY = 'metricCard-extended';

/**
 * MetricCard component displays a single metric (CPU, RAM, GPU, Disk, etc.)
 */
const MetricCard = ({ title, type, index, details }: IMetricCard) => {
	// Initialize state from localStorage
	const [showExtended, setShowExtended] = useState<boolean>(() => {
		try {
			const stored = localStorage.getItem(STORAGE_KEY);
			if (stored) {
				const allStates = JSON.parse(stored);
				return allStates[type]?.[index] ?? false;
			}
			return false;
		} catch {
			return false;
		}
	});
	
	// Save to localStorage whenever showExtended changes
	useEffect(() => {
		try {
			const stored = localStorage.getItem(STORAGE_KEY);
			const allStates = stored ? JSON.parse(stored) : {};
			if (!Array.isArray(allStates[type])) {
				allStates[type] = [];
			}
			allStates[type][index] = showExtended;
			localStorage.setItem(STORAGE_KEY, JSON.stringify(allStates));
		} catch (error) {
			console.error('Failed to save metric card state to localStorage:', error);
		}
	}, [showExtended, type, index]);

	const isExtendedAvailable = details.some(detail => !MetricCardConfig[type]?.[detail.label] || MetricCardConfig[type]?.[detail.label]?.extended);

	const configuredDetails = details.filter(detail => MetricCardConfig[type]?.[detail.label] && metricDetailsFilter(type, showExtended)(detail)).sort(metricDetailsSort(type));
	const newlyAddedDetails = details.filter(detail => !MetricCardConfig[type]?.[detail.label] && metricDetailsFilter(type, showExtended)(detail)).sort(metricDetailsSort(type));

	return (
		<div className="metric-card" onClick={() => setShowExtended(prev => !prev)}>
			<Header title={title} type={type} details={details} />
			{type === 'cpu' && <HistoryChart clientIndex={index} metricPath={`data.${type}.usedPercent`} showHeader={false} />}
			<div className="metric-details">
				{configuredDetails.map((detail) => (
					<DetailRow key={detail.label} type={type} detail={detail} />
				))}
				{showExtended && newlyAddedDetails.length > 0 ? (
					<>
						<hr className="metric-divider" />
						{newlyAddedDetails.map((detail) => (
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
