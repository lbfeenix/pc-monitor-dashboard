import { useTranslation } from 'react-i18next';
import './DetailRow.css';
import { MetricCardConfig } from '../MetricCardConfig';
import { TMetricDetail } from '../../types';

interface IDetailRow {
	type: string;
	detail: TMetricDetail;
}

/**
 * DetailRow component displays a single detail row for a metric
 */
const DetailRow = ({ type, detail }: IDetailRow) => {
	const { t } = useTranslation()

	return (
		<div className="detail-item">
			<span className="detail-label">{t(`metric.${type}.${detail.label}`, { defaultValue: detail.label })}:</span>
			<span className="detail-value">{MetricCardConfig[type]?.[detail.label]?.transform?.({ value: detail.value }) ?? detail.value}</span>
		</div>
	);
};

export { DetailRow };
