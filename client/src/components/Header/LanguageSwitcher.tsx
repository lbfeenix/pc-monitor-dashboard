import { useTranslation } from 'react-i18next';

interface Language {
	code: string;
	name: string;
	flag: string;
}

const languages: Language[] = [
	{ code: 'cs', name: 'Čeština', flag: '🇨🇿' },
	{ code: 'en', name: 'English', flag: '🇬🇧' },
	{ code: 'de', name: 'Deutsch', flag: '🇩🇪' },
];

const LanguageSwitcher = () => {
	const { i18n } = useTranslation();

	const changeLanguage = (event: React.ChangeEvent<HTMLSelectElement>) => {
		i18n.changeLanguage(event.target.value);
	};

	return (
		<select value={i18n.language} onChange={changeLanguage}>
			{languages.map(lang => (
				<option key={lang.code} value={lang.code}>
					{lang.flag} {lang.name}
				</option>
			))}
		</select>
	);
};

export { LanguageSwitcher };
