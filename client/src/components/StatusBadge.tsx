import { useTranslation } from 'react-i18next';
import './StatusBadge.css';

type StatusType = 'online' | 'offline' | 'stale' | 'loading';

interface IStatusBadge {
	status: StatusType;
}

/**
 * StatusBadge component displays the current status of a system with color-coded badges
 */
const StatusBadge = ({ status }: IStatusBadge) => {
	const { t } = useTranslation();

	return (
		<span className={`status-badge ${status}`}>
			<i className="fa-solid fa-circle"></i> {t('status.' + status)}
		</span>
	);
};

export { StatusBadge };
export type { StatusType };
