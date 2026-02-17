/**
 * Shared TypeScript types for the monitoring application
 */

import { TFunction } from "i18next";

/**
 * Data structure for monitoring metrics
 * Can contain flat values or nested objects/arrays
 */
export type TMonitorDataData = Record<
	string,
	string | number | boolean | Record<string, string | number | boolean>[]
>;

/**
 * Complete monitoring data for a single system
 */
export type TMonitorData = {
	data: TMonitorDataData;
	osCaption: string;
	hostname: string;
	timestamp: string;
};

/**
 * Configuration for a single monitored client/server
 */
export type TConfigDataClient = {
	host: string;
	port: number;
	password: string;
};

/**
 * Application configuration structure
 */
export type TConfigData = {
	clients: TConfigDataClient[];
	updateIntervalSeconds?: number;
};

/**
 * Context value for ConfigContext
 */
export type TConfigContextValue = {
	updateIntervalSeconds: number;
	setUpdateIntervalSeconds: (interval: number) => void;
	data: TConfigData | null;
	loading: boolean;
	error: string | null;
};

/**
 * Transform function types for different value types
 */
export type TTransformFunction = (value: string | number | boolean, t: TFunction) => string;

/**
 * Configuration for metric card property transformation
 */
export type TMetricCardConfig = Record<
	string,
	Record<string, 
		{
			transform?: TTransformFunction;
			extended?: boolean;
			position?: number;
			hidden?: boolean;
		}
	>
>;
