import Tippy from '@tippyjs/react';
import { useTranslation } from 'react-i18next';

interface IRefreshIntervalSelector {
	interval: number;
	onChange: (interval: number) => void;
	type: 'dynamic' | 'static';
};

const IntervalOptions = {
	dynamic: [1, 2, 3, 5, 8, 10, 15, 20, 30],
	static: [10, 20, 30, 60, 120, 300, 600],
};

const RefreshIntervalSelector = ({ type, interval, onChange }: IRefreshIntervalSelector) => {
	const { t } = useTranslation();
	const Intervals = IntervalOptions[type].map(value => ({ value: value, label: `${value} ${t('units.second')}` }));

	const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
		const newInterval = Number(e.target.value);
		onChange(newInterval);
	};

	return (
		<Tippy content={t(type === 'dynamic' ? 'settings.toggleRefreshIntervalDynamic' : 'settings.toggleRefreshIntervalStatic')}>
			<div style={{ display: 'inline-block' }}>
				{/* <label htmlFor="refresh-interval" style={{ marginRight: '8px' }}>
					{t(type === 'dynamic' ? 'settings.intervalSecondsDynamic' : 'settings.intervalSecondsStatic')}:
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
