import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from './LanguageSwitcher'
import { ThemeSwitcher } from './ThemeSwitcher'
import { RefreshIntervalSelector } from './RefreshIntervalSelector'
import { useConfig } from '../context/useConfig'
import './Header.css'

const Header = () => {
  const { t } = useTranslation()
  const { updateIntervalSeconds, setUpdateIntervalSeconds } = useConfig()

  return (
	<header className="header">
	<div className="header-content">
		<h1 className="header-title">🖥️ {t('app.title')}</h1>
		<div className="header-controls">
		<RefreshIntervalSelector 
			interval={updateIntervalSeconds} 
			onChange={setUpdateIntervalSeconds}
		/>
		<ThemeSwitcher />
		<LanguageSwitcher />
		</div>
	</div>
	</header>
  )
}

export { Header };
