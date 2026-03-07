import { useTranslation } from "react-i18next";
import { TConfigData, TMonitorData } from "../types";
import './StatusMessage.css';

interface IMonitorFirstMessages {
	config: TConfigData | null;
	data: TMonitorData[] | undefined;
	loadings: boolean[] | undefined;
	errors: (string | boolean)[] | undefined;
	loadingConfig: boolean;
	errorConfig: string | boolean;
}

/* Loading / Error States */
const StatusMessage = ({ config, data, loadings, errors, loadingConfig, errorConfig }: IMonitorFirstMessages) => {
	const { t } = useTranslation();
	const isDataEmpty = data && data.length === 0;
	const isConfigEmpty = !config || !config.clients || config.clients.length === 0;

	const getClassNameForStatus = (index: number): string => {
		if (errors && errors[index]) {
			return 'error';
		}
		if (loadings && loadings[index]) {
			return 'loading';
		}
		return 'info';
	};

	const getIconForStatus = (index: number): string => {
		if (loadings && loadings[index]) {
			return 'fa-solid fa-spinner fa-spin-pulse';
		}
		if (errors && errors[index]) {
			return 'fa-solid fa-triangle-exclamation';
		}
		return 'fa-solid fa-circle-info';
	};

	return (
		<>
			{loadingConfig && (
				<div className="status-message loading">
					<i className="fa-solid fa-spinner fa-spin-pulse"></i>
					{t('app.loadingConfig')}
				</div>
			)}
			{errorConfig && (
				<div className="status-message error">
					<i className="fa-solid fa-triangle-exclamation"></i>
					{t('app.errorConfig')}: {errorConfig}
				</div>
			)}
			{!loadingConfig && !errorConfig && isConfigEmpty && (
				<div className="status-message info">
					<i className="fa-solid fa-triangle-exclamation"></i>
					{t('app.noDataConfig')}
				</div>
			)}
			{!loadingConfig && !errorConfig && !isConfigEmpty && isDataEmpty && config?.clients?.map((client, index) => (
				<>
					<div key={index} className={`status-message ${getClassNameForStatus(index)}`}>
						<i className={getIconForStatus(index)}></i>
						{client.host}:{client.port}
						{errors && errors[index] ? ` ${t('app.error')}: ${errors[index]}` : loadings && loadings[index] ? ` ${t('app.loading')}` : t('app.noData')}
					</div>
				</>
			))}
		</>
	);
}

export default StatusMessage;