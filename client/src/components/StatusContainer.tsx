import { useTranslation } from 'react-i18next';
import './StatusContainer.css';
import { useEffect, useState } from 'react';
import Tippy from '@tippyjs/react';
import { useDiagnostics } from '../context/useDiagnostics';
import type { TEndpointObject } from '../types';
import { useConfig } from '../context/useConfig';

type StatusType = 'online' | 'offline' | 'stale' | 'loading';

interface IStatusContainer {
	clientIndex: number;
	error?: string | boolean;
	loading: boolean;
	timestampData: string;
	timestampServer: string;
	intervalSecondsDynamic: number;
}

const getNumberValue = (obj: TEndpointObject, key: string): number | null => {
	const value = obj[key];
	if (typeof value === 'number' && Number.isFinite(value)) {
		return value;
	}
	return null;
};

const getSectionTimes = (obj: TEndpointObject, key: string): Record<string, number> | null => {
	const value = obj[key];
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return null;
	}

	const result: Record<string, number> = {};
	for (const [section, sectionValue] of Object.entries(value)) {
		if (typeof sectionValue === 'number' && Number.isFinite(sectionValue)) {
			result[section] = sectionValue;
		}
	}

	return Object.keys(result).length > 0 ? result : null;
};

/**
 * StatusContainer component displays the current status of a system with color-coded badges
 */
const StatusContainer = ({ clientIndex, error, loading, timestampData, timestampServer, intervalSecondsDynamic }: IStatusContainer) => {
	const { t } = useTranslation();
	const { getDiagnosticsHistory } = useDiagnostics();
	const [lastServerTime, setLastServerTime] = useState<string>(timestampServer);
	const { data: config } = useConfig();

	useEffect(() => {
		setLastServerTime(timestampServer);
	}, [timestampServer]);

	// Calculate status
	// const timeSinceDynamicUpdate = (new Date().getTime() - new Date(timestampData).getTime()) / 1000; // in seconds
	const serverDataDifference = (new Date(timestampServer).getTime() - new Date(timestampData).getTime()) / 1000; // in seconds
	const serverResponseDifference = (new Date(timestampServer).getTime() - new Date(lastServerTime).getTime()) / 1000; // in seconds
	const isStale = (serverDataDifference > intervalSecondsDynamic * 2) || (serverResponseDifference > intervalSecondsDynamic * 2);
	
	let status: StatusType = 'online';
	if (!!error) {
		status = 'offline';
	} else if (isStale) {
		status = 'stale';
	}

	const latestDiagnostics = getDiagnosticsHistory(clientIndex, 1)[0]?.data;
	const collectionDurationMs = latestDiagnostics ? getNumberValue(latestDiagnostics, 'collectionDurationMs') : null;
	const sectionTimes = latestDiagnostics ? getSectionTimes(latestDiagnostics, 'sectionTimesMs') : null;
	const slowestSection = sectionTimes
		? Object.entries(sectionTimes).reduce(
			(prev, current) => current[1] > prev[1] ? current : prev,
			['', 0] as [string, number],
		)
		: null;

	const tooltipContent = (
		<div className="diagnostics-content">
			<b>{t('status.diagnosticsTitle')}</b>
			{collectionDurationMs !== null && (
				<div>{t('status.diagnosticsCollection')}: <b>{Math.round(collectionDurationMs)}ms</b></div>
			)}
			{slowestSection && slowestSection[0] && (
				<div>{t('status.diagnosticsSlowestSection')}: <b>{slowestSection[0]}</b> (<b>{Math.round(slowestSection[1])}ms</b>)</div>
			)}
			{collectionDurationMs === null && !slowestSection && (
				<div>{t('status.diagnosticsUnavailable')}</div>
			)}
		</div>
	);

	const isDiagnosticsWarning = collectionDurationMs !== null && collectionDurationMs > 1000;

	const restartServer = (e: React.MouseEvent<HTMLAnchorElement, MouseEvent>) => {
		e.preventDefault();

		const { host = '', port = '', password = '' } = config?.clients?.[clientIndex] || {};

		fetch(`http://${host}:${port}/restart?auth=${encodeURIComponent(password)}`, { method: 'GET' })
			.then(response => {
				if (!response.ok) {
					throw new Error('Failed to restart server');
				}

				console.log('Server restarted successfully');
			})
			.catch(error => {
				console.error('Error restarting server:', error);
			});
	};

	return (
		<div className="system-status-container">
			<div className="system-status-row">
				<Tippy content={t('status.restartServerTooltip')}>
					<a className="diagnostics-icon" onClick={restartServer}>
						<i className="fa-solid fa-rotate"></i>
					</a>
				</Tippy>
				<Tippy content={tooltipContent}>
					<span className={`diagnostics-icon ${isDiagnosticsWarning ? 'important' : ''}`}>
						<i className={`fa-solid ${isDiagnosticsWarning ? 'fa-triangle-exclamation' : 'fa-circle-info'}`}></i>
					</span>
				</Tippy>
				<span className={`status-badge ${status}`}>
					<i className={`fa-solid ${loading ? 'fa-spinner fa-spin-pulse' : 'fa-circle'}`}></i> {t('status.' + status)}
				</span>
			</div>
			<p className="system-timestamp">
				{t('config.timestampData')}: {new Date(timestampData).toLocaleString()}
			</p>
		</div>
	);
};

export { StatusContainer };
