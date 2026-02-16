import { useTranslation } from 'react-i18next';

const LanguageSwitcher = () => {
	const { i18n } = useTranslation();

	const changeLanguage = (lng: string) => {
		i18n.changeLanguage(lng);
	};

	return (
		<div style={{ display: 'flex', gap: '5px' }}>
			<button 
				onClick={() => changeLanguage('cs')}
				disabled={i18n.language === 'cs'}
			>
				🇨🇿 Čeština
			</button>
			<button 
				onClick={() => changeLanguage('en')}
				disabled={i18n.language === 'en'}
			>
				🇬🇧 English
			</button>
		</div>
	);
};

export { LanguageSwitcher };
