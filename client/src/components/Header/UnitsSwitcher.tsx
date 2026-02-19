import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Tippy from '@tippyjs/react';
import './Switcher.css';

const UnitsSwitcher = () => {
	const { t } = useTranslation();
	const [units, setUnits] = useState<'metrics' | 'imperial'>('metrics');

	// Load units from localStorage on first load
	useEffect(() => {
		const savedUnits = localStorage.getItem('units') as 'metrics' | 'imperial' | null;
		if (savedUnits) {
			setUnits(savedUnits);
			document.documentElement.setAttribute('data-units', savedUnits);
		} else {
			// Detect system preference
			const prefersMetric = !['en-US', 'en-LR', 'my-MM'].includes(navigator.language || 'en-US');
			const initialUnits = prefersMetric ? 'metrics' : 'imperial';
			setUnits(initialUnits);
			document.documentElement.setAttribute('data-units', initialUnits);
		}
	}, []);

	const toggleUnits = () => {
		const newUnits = units === 'metrics' ? 'imperial' : 'metrics';
		setUnits(newUnits);
		document.documentElement.setAttribute('data-units', newUnits);
		localStorage.setItem('units', newUnits);
	};

	return (
		<Tippy content={t('settings.toggleUnits')}>
			<button
				onClick={toggleUnits}
				className="button-switcher"
			>
				{units === 'metrics' ? <i className="fa-solid fa-ruler"></i> : <i className="fa-solid fa-shoe-prints"></i>}
				<span>{units === 'metrics' ? t('settings.metrics') : t('settings.imperial')}</span>
			</button>
		</Tippy>
	);
};

export { UnitsSwitcher };
