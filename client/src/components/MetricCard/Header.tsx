import './Header.css';
import { MetricCardConfig, MetricCardPrimary } from '../MetricCardConfig';
import { TMetricDetail } from '../../types';
import { getColorClass } from '../../helpers/getColorClass';
import Tippy from '@tippyjs/react';
import { use } from 'react';
import { useTranslation } from 'react-i18next';

interface IHeader {
	title: string;
	type: string;
	details: TMetricDetail[];
}

/**
 * Extract primary from various value formats
 */
const extractprimary = (details: TMetricDetail[], primary: string[]): { label: string; value: number | null }[] => {
	return primary.map(primaryKey => {
		const detail = details.find(detail => detail.label === primaryKey);
		const value = detail ? detail.value : null;
		if (typeof value === 'number') return { label: primaryKey, value };
		if (typeof value === 'string') {
			const parsed = parseFloat(value);
			return isNaN(parsed) ? { label: primaryKey, value: null } : { label: primaryKey, value: parsed };
		}
		return { label: primaryKey, value: null };
	});
};

/**
 * Header component displays a single metric header with optional progress bar and color-coded primary
 * It is used inside MetricCard to separate header logic from details rendering
 */
const Header = ({ title, type, details }: IHeader) => {
	const { t } = useTranslation();
	let titleArr = [title];
	const primaryEntries = extractprimary(details, MetricCardPrimary[type] || []);
	const primaryProgressValue = primaryEntries[primaryEntries.length - 1]?.value ?? 0;

	switch (type) {
		case 'disk':
			titleArr.push('(' + details.find(detail => detail.label === 'name')?.value + ')');
			titleArr.push(details.find(detail => detail.label === 'description')?.value || '');
			break;
		case 'gpu':
			if (details.some(detail => detail.label === 'isNvidia' && detail.value === 'true')) {
				titleArr.push('NVIDIA');
			}
			break;
		case 'network':
			titleArr.push(details.find(detail => detail.label === 'name')?.value || '');
			break;
	}

	return (
		<>
			<div className="metric-header">
				<h3 className="metric-title">{titleArr.join(' - ').trim()}</h3>
				{primaryEntries.map((entry, index) => (
					<Tippy content={t(`metric.${type}.${entry.label}`)} key={index}>
						<span className={`metric-primary ${index === primaryEntries.length - 1 ? getColorClass(entry.value!) : ''}`}>
							{MetricCardConfig[type]?.[entry.label]?.transform?.({ value: entry.value }) ?? entry.value}
						</span>
					</Tippy>
				))}
			</div>
			<div className="progress-bar-container">
				<div 
					className={`progress-bar ${getColorClass(primaryProgressValue)}`}
					style={{ width: `${Math.min(primaryProgressValue, 100)}%` }}
				></div>
			</div>
		</>
	);
};

export { Header };
