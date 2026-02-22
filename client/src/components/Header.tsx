import { useTranslation } from 'react-i18next'
import { ThemeSwitcher } from './Header/ThemeSwitcher'
import { RefreshIntervalSelector } from './Header/RefreshIntervalSelector'
import { useConfig } from '../context/useConfig'
import './Header.css'
import { LanguageSelector } from './Header/LanguageSelector'
import { UnitsSwitcher } from './Header/UnitsSwitcher'

const Header = () => {
  const { t } = useTranslation()
  const { intervalSecondsDynamic, setIntervalSecondsDynamic } = useConfig()

  return (
	<header className="header">
		<div className="header-content">
			<h1 className="header-title"><i className="fa-solid fa-computer"></i> {t('app.title')}</h1>
			<div className="header-controls">
			<RefreshIntervalSelector 
				interval={intervalSecondsDynamic} 
				onChange={setIntervalSecondsDynamic}
			/>
			<UnitsSwitcher />
			<ThemeSwitcher />
			<LanguageSelector />
			</div>
		</div>
	</header>
  )
}

export { Header };
