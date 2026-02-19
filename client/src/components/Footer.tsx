import { Trans } from "react-i18next";
import './Footer.css'

const Footer = () => {
	return (
		<footer className="footer">
			<div className="footer-content">
				<div className="footer-title">
					<Trans
						i18nKey="app.copyright"
						components={[
							<a href="https://ladislav.brychta.info" target="_blank" rel="noopener noreferrer" />,
							<a href="https://github.com/lbfeenix/pc-monitoring-dashboard" target="_blank" rel="noopener noreferrer" />
						]}
					/>
				</div>
			</div>
		</footer>
	)
}

export { Footer };
