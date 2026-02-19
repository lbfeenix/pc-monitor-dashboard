import Tippy from '@tippyjs/react';
import { useTranslation } from 'react-i18next';

interface ILanguage {
	code: string;
	name: string;
	flag: string;
}

const languages: ILanguage[] = [
	{ code: 'cs', name: 'Čeština', flag: '🇨🇿' },
	{ code: 'en', name: 'English', flag: '🇬🇧' },
	{ code: 'de', name: 'Deutsch', flag: '🇩🇪' },
];

const LanguageSelector = () => {
	const { t, i18n } = useTranslation();

	const changeLanguage = (event: React.ChangeEvent<HTMLSelectElement>) => {
		i18n.changeLanguage(event.target.value);
	};

	return (
		<Tippy content={t('settings.toggleLanguage')}>
			<select value={i18n.language} onChange={changeLanguage}>
				{languages.map(lang => (
					<option key={lang.code} value={lang.code}>
						{lang.flag} {lang.name}
					</option>
				))}
			</select>
		</Tippy>
	);
};

export { LanguageSelector };
