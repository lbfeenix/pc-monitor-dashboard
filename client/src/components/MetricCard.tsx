import './MetricCard.css';
import { MetricCardConfig, MetricCardHeaderPrimary } from './MetricCardConfig';
import { TMetricDetail } from '../types';
import { DetailRow } from './MetricCard/DetailRow';
import { useState, useEffect } from 'react';
import { Header } from './MetricCard/Header';
import { HistoryChart } from './MetricCard/HistoryChart';
import Tippy from '@tippyjs/react';
import { useTranslation } from 'react-i18next';

interface IMetricCard {
	title: string;
	type: string;
	metricIndex: number;
	clientIndex: number;
	details: TMetricDetail[];
}

export const metricDetailsSort = (type: string) => (a: TMetricDetail, b: TMetricDetail) => (
	(MetricCardConfig[type]?.[a.label]?.position ?? 0) - (MetricCardConfig[type]?.[b.label]?.position ?? 0)
);
export const metricDetailsFilter = (type: string, showExtended: boolean) => (detail: TMetricDetail) => (
	!detail.label.startsWith('_') && !MetricCardConfig[type]?.[detail.label]?.hidden && (showExtended || !MetricCardConfig[type]?.[detail.label]?.extended)
);

const STORAGE_KEY_EXTENDED = 'metricCard-extended';
const STORAGE_KEY_CHART = 'metricCard-chart';

/**
 * MetricCard component displays a single metric (CPU, RAM, GPU, Disk, etc.)
 */
const MetricCard = ({ title, type, metricIndex, clientIndex, details }: IMetricCard) => {
	const { t } = useTranslation();
	// Initialize state from localStorage
	const [showExtended, setShowExtended] = useState<boolean>(() => {
		try {
			const stored = localStorage.getItem(STORAGE_KEY_EXTENDED);
			if (stored) {
				const allStates = JSON.parse(stored);
				return allStates[clientIndex]?.[type]?.[metricIndex] ?? false;
			}
			return false;
		} catch {
			return false;
		}
	});

	const [showChart, setShowChart] = useState<boolean>(() => {
		try {
			const stored = localStorage.getItem(STORAGE_KEY_CHART);
			if (stored) {
				const allStates = JSON.parse(stored);
				return allStates[type]?.[metricIndex] ?? false;
			}
			return false;
		} catch {
			return false;
		}
	});

	// Save to localStorage whenever showExtended changes
	useEffect(() => {
		try {
			const stored = localStorage.getItem(STORAGE_KEY_EXTENDED);
			const allStates = stored ? JSON.parse(stored) : {};
			if (!Array.isArray(allStates[clientIndex])) {
				allStates[clientIndex] = {};
			}
			if (!Array.isArray(allStates[clientIndex][type])) {
				allStates[clientIndex][type] = [];
			}
			allStates[clientIndex][type][metricIndex] = showExtended;
			localStorage.setItem(STORAGE_KEY_EXTENDED, JSON.stringify(allStates));
		} catch (error) {
			console.error('Failed to save metric card state to localStorage:', error);
		}
	}, [showExtended, type, metricIndex]);

	// Save to localStorage whenever showChart changes
	useEffect(() => {
		try {
			const stored = localStorage.getItem(STORAGE_KEY_CHART);
			const allStates = stored ? JSON.parse(stored) : {};
			if (!Array.isArray(allStates[clientIndex])) {
				allStates[clientIndex] = {};
			}
			if (!Array.isArray(allStates[clientIndex][type])) {
				allStates[clientIndex][type] = [];
			}
			allStates[clientIndex][type][metricIndex] = showChart;
			localStorage.setItem(STORAGE_KEY_CHART, JSON.stringify(allStates));
		} catch (error) {
			console.error('Failed to save metric card chart state to localStorage:', error);
		}
	}, [showChart, type, metricIndex]);

	const isExtendedAvailable = details.some(detail => !MetricCardConfig[type]?.[detail.label] || MetricCardConfig[type]?.[detail.label]?.extended);

	const configuredDetails = details.filter(detail => MetricCardConfig[type]?.[detail.label] && metricDetailsFilter(type, showExtended)(detail)).sort(metricDetailsSort(type));
	const newlyAddedDetails = details.filter(detail => !MetricCardConfig[type]?.[detail.label] && metricDetailsFilter(type, showExtended)(detail)).sort(metricDetailsSort(type));

	return (
		<div className="metric-card">
			<Header title={title} type={type} details={details} showChart={showChart} onShowChart={() => setShowChart(prev => !prev)} />
			{showChart && (
				<HistoryChart
					metricIndex={metricIndex}
					clientIndex={clientIndex}
					metricPath={`data.${type}.${MetricCardHeaderPrimary[type]}`}
					showHeader={false}
					showGapsAsDots
				/>
			)}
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
				<Tippy content={showExtended ? t('app.showLessInformations') : t('app.showMoreInformations')}>
					<div className="extended-toggle" onClick={() => setShowExtended(prev => !prev)}>
						<i className={`fa-solid ${showExtended ? 'fa-chevron-up' : 'fa-chevron-down'}`}></i>
					</div>
				</Tippy>
			)}
		</div>
	);
};

export { MetricCard };
