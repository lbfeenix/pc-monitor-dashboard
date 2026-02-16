/**
 * Shared TypeScript types for the monitoring application
 */

/**
 * Data structure for monitoring metrics
 * Can contain flat values or nested objects/arrays
 */
export type MonitorDataData = Record<
	string,
	string | number | boolean | Record<string, string | number | boolean>[]
>;

/**
 * Complete monitoring data for a single system
 */
export type MonitorData = {
	data: MonitorDataData;
	osCaption: string;
	hostname: string;
	timestamp: string;
};

/**
 * Configuration for a single monitored client/server
 */
export type ConfigDataClient = {
	host: string;
	port: number;
	password: string;
};

/**
 * Application configuration structure
 */
export type ConfigData = {
	clients: ConfigDataClient[];
	updateIntervalSeconds?: number;
};

/**
 * Context value for ConfigContext
 */
export type ConfigContextValue = {
	updateIntervalSeconds: number;
	setUpdateIntervalSeconds: (interval: number) => void;
	data: ConfigData | null;
	loading: boolean;
	error: string | null;
};
