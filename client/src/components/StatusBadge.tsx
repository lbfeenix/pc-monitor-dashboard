import './StatusBadge.css';

type StatusType = 'online' | 'offline' | 'warning' | 'loading';

interface StatusBadgeProps {
	status: StatusType;
	label?: string;
}

/**
 * StatusBadge component displays the current status of a system
 * with color-coded badges and emoji indicators
 */
const StatusBadge = ({ status, label }: StatusBadgeProps) => {
	const getStatusDisplay = () => {
		switch (status) {
			case 'online':
				return { emoji: '🟢', text: label || 'Online' };
			case 'offline':
				return { emoji: '🔴', text: label || 'Offline' };
			case 'warning':
				return { emoji: '🟡', text: label || 'Warning' };
			case 'loading':
				return { emoji: '⚪', text: label || 'Loading' };
			default:
				return { emoji: '⚪', text: label || 'Unknown' };
		}
	};

	const { emoji, text } = getStatusDisplay();

	return (
		<span className={`status-badge ${status}`}>
			{emoji} {text}
		</span>
	);
};

export { StatusBadge };
export type { StatusType };
