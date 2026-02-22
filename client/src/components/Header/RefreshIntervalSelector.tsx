import Tippy from '@tippyjs/react';
import { useTranslation } from 'react-i18next';

interface IRefreshIntervalSelector {
	interval: number;
	onChange: (interval: number) => void;
};

const RefreshIntervalSelector = ({ interval, onChange }: IRefreshIntervalSelector) => {
	const { t } = useTranslation();
	const Intervals = [1, 2, 3, 5, 8, 10, 15, 20, 30].map(value => ({ value: value, label: `${value} ${t('units.second')}` }));

	const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
		const newInterval = Number(e.target.value);
		onChange(newInterval);
	};

	return (
		<Tippy content={t('settings.toggleRefreshInterval')}>
			<div style={{ display: 'inline-block' }}>
				{/* <label htmlFor="refresh-interval" style={{ marginRight: '8px' }}>
					{t('settings.intervalSecondsDynamic')}:
				</label> */}
				<select id="refresh-interval" value={interval} onChange={handleChange}>
					{Intervals.map(({ value, label }) => (
						<option key={value} value={value}>
							{label}
						</option>
					))}
				</select>
			</div>
		</Tippy>
	);
};

export { RefreshIntervalSelector };
