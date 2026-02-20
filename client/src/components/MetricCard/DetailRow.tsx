import { useTranslation } from 'react-i18next';
import './DetailRow.css';
import { TMetricDetail } from '../../types';
import RamModules from './RamModules';
import { MetricCardConfig } from '../MetricCardConfig';

interface IDetailRow {
	type: string;
	detail: TMetricDetail;
}

/**
 * DetailRow component displays a single detail row for a metric
 */
const DetailRow = ({ type, detail }: IDetailRow) => {
	const { t } = useTranslation()
	const configItem = MetricCardConfig[type]?.[detail.label];
	const isZeroMarked = configItem?.zeroMark && Number(detail.value) === 0;

	return (
		<>
			<div className={`detail-item${isZeroMarked ? ' zero-mark' : ''}`}>
				<span className="detail-label">{t(`metric.${type}.${detail.label}`, { defaultValue: detail.label })}:</span>
				<span className="detail-value">{configItem?.transform?.({ value: detail.value }) ?? detail.value}</span>
			</div>
			{type === 'ram' && detail.label === 'modules' && (
				<RamModules value={detail.value} />
			)}
		</>
	);
};

export { DetailRow };
