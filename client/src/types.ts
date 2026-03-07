import { ReactNode } from 'react';

/**
 * Shared TypeScript types for the monitoring application
 */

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
	timestampData: string;
	timestampServer: string;
};

export type TEndpointObject = Record<string, unknown>;

export type TStaticMonitorData = {
	cpu?: TEndpointObject;
	ram?: TEndpointObject;
	gpu?: TEndpointObject[];
	network?: TEndpointObject[];
	disks?: TEndpointObject[];
	osCaption?: string;
	hostname?: string;
};

export type TDynamicMonitorData = {
	cpu?: TEndpointObject;
	ram?: TEndpointObject;
	disk?: TEndpointObject[];
	gpu?: TEndpointObject[];
	network?: TEndpointObject[];
	diagnostics?: TEndpointObject;
	timestampData?: string;
	timestampServer?: string;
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
	intervalSecondsDynamic?: number;
	intervalSecondsStatic?: number;
};

/**
 * Context value for ConfigContext
 */
export type TConfigContextValue = {
	intervalSecondsDynamic: number;
	setIntervalSecondsDynamic: (interval: number) => void;
	intervalSecondsStatic: number;
	setIntervalSecondsStatic: (interval: number) => void;
	data: TConfigData | null;
	loading: boolean;
	error: string | boolean;
};

export type TTransformFunctionParams = { value: string | number | boolean | null | unknown };

/**
 * Transform function types for different value types
 */
export type TTransformFunction = ({ value }: TTransformFunctionParams) => string | ReactNode;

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
			zeroMark?: boolean;
		}
	>
>;

export type TMetricDetail = {
	label: string;
	value: string;
};

export type TMetricCardHeaderData = Record<string, string | undefined>;

/**
 * Single point in historical data with timestamp
 */
export type THistoryDataPoint = {
	timestampData: number;
	timestampServer: number;
	data: TMonitorData;
};

/**
 * Context value for HistoryContext
 */
export type THistoryContextValue = {
	addDataPoint: (clientIndex: number, data: TMonitorData) => void;
	getHistory: (clientIndex: number, maxPoints?: number) => THistoryDataPoint[];
	clearHistory: (clientIndex: number) => void;
	clearAllHistory: () => void;
};

/**
 * Single diagnostics snapshot from /status endpoint
 */
export type TDiagnosticsDataPoint = {
	timestampData: number;
	timestampServer: number;
	data: TEndpointObject;
};

/**
 * Context value for DiagnosticsContext
 */
export type TDiagnosticsContextValue = {
	addDiagnosticsPoint: (
		clientIndex: number,
		diagnostics: TEndpointObject,
		timestampData?: string,
		timestampServer?: string,
	) => void;
	getDiagnosticsHistory: (clientIndex: number, maxPoints?: number) => TDiagnosticsDataPoint[];
	clearDiagnosticsHistory: (clientIndex: number) => void;
	clearAllDiagnosticsHistory: () => void;
};
