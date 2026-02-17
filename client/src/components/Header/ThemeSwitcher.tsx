import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const ThemeSwitcher = () => {
	const { t } = useTranslation();
	const [theme, setTheme] = useState<'light' | 'dark'>('dark');

	// Load theme from localStorage on first load
	useEffect(() => {
		const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
		if (savedTheme) {
			setTheme(savedTheme);
			document.documentElement.setAttribute('data-theme', savedTheme);
		} else {
			// Detect system preference
			const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
			const initialTheme = prefersDark ? 'dark' : 'light';
			setTheme(initialTheme);
			document.documentElement.setAttribute('data-theme', initialTheme);
		}
	}, []);

	const toggleTheme = () => {
		const newTheme = theme === 'light' ? 'dark' : 'light';
		setTheme(newTheme);
		document.documentElement.setAttribute('data-theme', newTheme);
		localStorage.setItem('theme', newTheme);
	};

	return (
		<button
			onClick={toggleTheme}
			style={{
				padding: '3px 8px',
				cursor: 'pointer',
				display: 'flex',
				alignItems: 'center',
				borderRadius: '3px',
				gap: '8px',
			}}
			title={t('settings.toggleTheme')}
		>
			{theme === 'light' ? <i className="fa-solid fa-moon"></i> : <i className="fa-solid fa-sun"></i>}
			<span>{theme === 'light' ? t('settings.darkMode') : t('settings.lightMode')}</span>
		</button>
	);
};

export { ThemeSwitcher };
