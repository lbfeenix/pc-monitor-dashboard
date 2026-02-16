import { useEffect, useState } from "react";
import { useTranslation } from 'react-i18next';
import { RefreshIntervalSelector } from './RefreshIntervalSelector';

type MonitorProps = {};

type MonitorRequest = {
	host: string;
	port: number;
	password: string;
};

type MonitorDataData = Record<string, string | number | boolean | Record<string, string | number | boolean>[]>;

type MonitorData = {
	data: MonitorDataData;
	osCaption: string;
	hostname: string;
	timestamp: string;
};

const Monitor = ({}: MonitorProps) => {
	const { t } = useTranslation();
	const [config, setConfig] = useState<MonitorRequest[]>();
	const [loadingConfig, setLoadingConfig] = useState<boolean>();
	const [errorConfig, setErrorConfig] = useState<(string | boolean)>();
	const [data, setData] = useState<MonitorData[]>();
	const [loadings, setLoadings] = useState<boolean[]>();
	const [errors, setErrors] = useState<(string | boolean)[]>();
	const [updateIntervalSeconds, setUpdateIntervalSeconds] = useState<number>(2);

	useEffect(() => {
		const loadConfig = async () => {
			setLoadingConfig(true);
			setErrorConfig(false);

			try {
				const response = await fetch('/config.json');
				if (!response.ok) {
					throw new Error('Failed to load config');
				}
				const configData = await response.json();
				setConfig(configData.clients || []);
				
				// Load interval - localStorage takes precedence over config.json
				const savedInterval = localStorage.getItem('updateIntervalSeconds');
				if (savedInterval) {
					setUpdateIntervalSeconds(Number(savedInterval));
				} else {
					setUpdateIntervalSeconds(configData.updateIntervalSeconds || 2);
				}
			} catch (err) {
				setErrorConfig('Failed to load configuration: ' + (err instanceof Error ? err.message : 'Unknown error'));
			} finally {
				setLoadingConfig(false);
			}
		};

		loadConfig();
	}, []);

	const fetchNewData = async ({ host, port, password, index }: MonitorRequest & { index: number }) => {
		setLoadings(prev => {
			const newLoading = [...(prev || [])];
			newLoading[index] = true;
			return newLoading;
		});
		setErrors(prev => {
			const newError = [...(prev || [])];
			newError[index] = false;
			return newError;
		});
		
		try {
			const response = await fetch(`http://${host}:${port}/status`, {
				method: 'GET',
				headers: {
					'Content-Type': 'application/json',
					'X-Auth': password,
				},
			});
			
			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`)
			}
			
			const result = await response.json();
			console.log(result);
			setData(prev => {
				const newData = [...(prev || [])];
				newData[index] = result;
				return newData;
			});
		} catch (err) {
			setErrors(prev => {
				const newError = [...(prev || [])];
				newError[index] = err instanceof Error ? err.message : 'Unknown error occurred';
				return newError;
			});
		} finally {
			setLoadings(prev => {
				const newLoading = [...(prev || [])];
				newLoading[index] = false;
				return newLoading;
			});
		}
  	};

	useEffect(() => {
		if (!config) return;

		config.forEach((client, index) => {
			fetchNewData({ ...client, index });
		});

		const interval = setInterval(() => {
			config.forEach((client, index) => {
				fetchNewData({ ...client, index });
			});
		}, updateIntervalSeconds * 1000);

		return () => clearInterval(interval);
	}, [config, updateIntervalSeconds]);

	const postRefreshInterval = async ({ host, port, password, index, interval }: MonitorRequest & { index: number, interval: number }) => {
		setErrors(prev => {
			const newError = [...(prev || [])];
			newError[index] = false;
			return newError;
		});

		try {
			await fetch(`http://${host}:${port}/config`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'X-Auth': password
				},
				body: JSON.stringify({ updateIntervalSeconds: interval }),
			});
		} catch (err) {
			setErrors(prev => {
				const newError = [...(prev || [])];
				newError[index] = err instanceof Error ? err.message : 'Unknown error occurred';
				return newError;
			});
		}
	};

	const handleRefreshIntervalChange = (interval: number) => {
		setUpdateIntervalSeconds(interval);
		localStorage.setItem('updateIntervalSeconds', interval.toString());

		if (!config) return;

		config.forEach((client, index) => {
			postRefreshInterval({ ...client, index, interval });
		});
	};

	return (
		<div className="monitor">
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
				<h2 style={{ margin: 0 }}>{t('app.title')}</h2>
				<RefreshIntervalSelector 
					interval={updateIntervalSeconds} 
					onChange={handleRefreshIntervalChange}
				/>
			</div>
			{loadingConfig && <p>{t('app.loadingConfig')}</p>}
			{errorConfig && <p style={{ color: 'red' }}>{t('app.errorConfig')}: {errorConfig}</p>}
			{!data && !loadingConfig && !errorConfig && <p>{t('app.noData')}</p>}
			{data && data?.map((entry, index) => (
				<div key={index}>
					<p>
						{t('config.hostname')}: <b>{entry.hostname}</b>,&nbsp;
						{t('config.operationSystem')}: {entry.osCaption},&nbsp;
						{t('config.timestamp')}: {loadings && loadings[index] ? t('app.loading') : new Date(entry.timestamp).toLocaleString()}
						{errors && errors[index] && <span style={{ color: 'red', paddingLeft: '10px' }}>{t('app.error')}: {errors[index]}</span>}
					</p>
					<div>
						{Object.entries(entry.data).map(([key, value]) => !Array.isArray(value) ? (
							<div key={key}>
								<b>{t(`data.${key}`)}</b>: {Object.entries(value).map(([subKey, subValue]) => (<span key={subKey}>{subKey}: <b>{subValue.toString()}</b>, </span>))}
							</div>
						) : (
							value.map((item, i) => (
								<div key={key+i}>
									<b>{t(`data.${key}`)} {i}</b>: {Object.entries(item).map(([subKey, subValue]) => (<span key={subKey}>{subKey}: <b>{subValue.toString()}</b>, </span>))}
								</div>
							))
						))}
					</div>
					<br />
				</div>
			))}
		</div>
	);
};

export { Monitor };
