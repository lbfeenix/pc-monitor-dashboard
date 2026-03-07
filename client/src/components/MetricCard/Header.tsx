import './Header.css';
import { MetricCardConfig, MetricCardHeaderPrimary, MetricCardHeaderSecondary } from '../MetricCardConfig';
import { TMetricDetail } from '../../types';
import { getColorClass } from '../../helpers/getColorClass';
import Tippy from '@tippyjs/react';
import { useTranslation } from 'react-i18next';

interface IHeader {
	title: string;
	type: string;
	details: TMetricDetail[];
	showChart: boolean;
	onShowChart: (e: React.MouseEvent) => void;
}

/**
 * Extract primary from various value formats
 */
const extractHeaderData = (details: TMetricDetail[], key: string | undefined): number | null => {
	if (!key) return null;
	const detail = details.find(detail => detail.label === key);
	const value = detail ? detail.value : null;
	if (typeof value === 'number') return value;
	if (typeof value === 'string') {
		const parsed = parseFloat(value);
		return isNaN(parsed) ? null : parsed;
	}
	return null;
};

/**
 * Header component displays a single metric header with optional progress bar and color-coded primary
 * It is used inside MetricCard to separate header logic from details rendering
 */
const Header = ({ title, type, details, showChart, onShowChart }: IHeader) => {
	const { t } = useTranslation();
	let titleArr = [title];
	const primaryValue = extractHeaderData(details, MetricCardHeaderPrimary[type]);
	const secondaryValue = extractHeaderData(details, MetricCardHeaderSecondary[type]);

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
				{MetricCardHeaderSecondary[type] && (
					<Tippy content={t(`metric.${type}.${MetricCardHeaderSecondary[type]}`)}>
						<span className="metric-primary">
							{MetricCardConfig[type]?.[MetricCardHeaderSecondary[type]]?.transform?.({ value: secondaryValue }) ?? secondaryValue}
						</span>
					</Tippy>
				)}
				{MetricCardHeaderPrimary[type] && (
					<Tippy content={t(`metric.${type}.${MetricCardHeaderPrimary[type]}`)}>
						<span className={`metric-primary ${getColorClass(primaryValue!)}`}>
							{MetricCardConfig[type]?.[MetricCardHeaderPrimary[type]]?.transform?.({ value: primaryValue }) ?? primaryValue}
						</span>
					</Tippy>
				)}
			</div>
			<Tippy content={showChart ? t('app.hideChart') : t('app.showChart')}>
				<i className={`metric-toggle fa-solid fa-toggle-${showChart ? 'on' : 'off'}`} onClick={onShowChart}></i>
			</Tippy>
			<div className="progress-bar-container">
				<div className={`progress-bar ${getColorClass(primaryValue!)}`} style={{ width: `${Math.min(primaryValue!, 100)}%` }}></div>
			</div>
		</>
	);
};

export { Header };
