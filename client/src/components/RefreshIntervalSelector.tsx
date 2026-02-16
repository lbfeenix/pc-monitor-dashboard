import { useTranslation } from 'react-i18next';

type RefreshIntervalSelectorProps = {
	interval: number;
	onChange: (interval: number) => void;
};

const Intervals = [1, 2, 3, 5, 8, 10, 15, 20, 30].map(value => ({ value: value, label: `${value}s` }));

const RefreshIntervalSelector = ({ interval, onChange }: RefreshIntervalSelectorProps) => {
	const { t } = useTranslation();

	return (
		<div style={{ display: 'inline-block' }}>
			<label htmlFor="refresh-interval" style={{ marginRight: '8px' }}>
				{t('settings.updateIntervalSeconds')}:
			</label>
			<select
				id="refresh-interval"
				value={interval}
				onChange={(e) => onChange(Number(e.target.value))}
			>
				{Intervals.map(({ value, label }) => (
					<option key={value} value={value}>
						{label}
					</option>
				))}
			</select>
		</div>
	);
};

export { RefreshIntervalSelector };
