import type { TDynamicMonitorData, TEndpointObject, TMonitorData, TMonitorDataData, TStaticMonitorData } from '../types.ts';

const isObjectRecord = (value: unknown): value is TEndpointObject => (
	typeof value === 'object' && value !== null && !Array.isArray(value)
);

const mergeArrayByKey = (key: string, staticItems: TEndpointObject[], dynamicItems: TEndpointObject[]): TEndpointObject[] => {
	const hasKey = (item: TEndpointObject) => (
		(typeof item[key] === 'string' && item[key] !== '' && item[key] !== 'Unknown') || typeof item[key] === 'number'
	);
	const dynamicByKey = new Map(dynamicItems.filter(hasKey).map(item => [item[key], item]));
	const staticKeys = new Set(staticItems.filter(hasKey).map(item => item[key]));
	return [
		...staticItems.map(item => ({ ...item, ...(hasKey(item) ? dynamicByKey.get(item[key]) : undefined) })),
		...dynamicItems.filter(item => hasKey(item) && !staticKeys.has(item[key])),
	];
};

const toMonitorDataData = (value: TEndpointObject): TMonitorDataData => value as unknown as TMonitorDataData;

export const mergeMonitorPayload = (staticPayload?: TStaticMonitorData, dynamicPayload?: TDynamicMonitorData): TMonitorData | null => {
	if (!staticPayload && !dynamicPayload) {
		return null;
	}

	const staticCpu = isObjectRecord(staticPayload?.cpu) ? staticPayload.cpu : {};
	const staticRam = isObjectRecord(staticPayload?.ram) ? staticPayload.ram : {};
	const staticGpu = Array.isArray(staticPayload?.gpu) ? staticPayload.gpu : [];
	const staticNetwork = Array.isArray(staticPayload?.network) ? staticPayload.network : [];
	const staticDisks = Array.isArray(staticPayload?.disks) ? staticPayload.disks : [];

	const dynamicCpu = isObjectRecord(dynamicPayload?.cpu) ? dynamicPayload.cpu : {};
	const dynamicRam = isObjectRecord(dynamicPayload?.ram) ? dynamicPayload.ram : {};
	const dynamicGpu = Array.isArray(dynamicPayload?.gpu) ? dynamicPayload.gpu : [];
	const dynamicNetwork = Array.isArray(dynamicPayload?.network) ? dynamicPayload.network : [];
	const dynamicDisks = Array.isArray(dynamicPayload?.disk) ? dynamicPayload.disk : [];

	const mergedData: TEndpointObject = {
		cpu: { ...staticCpu, ...dynamicCpu },
		ram: { ...staticRam, ...dynamicRam },
		gpu: mergeArrayByKey('pnpDeviceId', staticGpu, dynamicGpu),
		network: mergeArrayByKey('interfaceIndex', staticNetwork, dynamicNetwork),
		disk: mergeArrayByKey('name', staticDisks, dynamicDisks),
	};

	return {
		data: toMonitorDataData(mergedData),
		hostname: typeof staticPayload?.hostname === 'string' ? staticPayload.hostname : 'Unknown',
		osCaption: typeof staticPayload?.osCaption === 'string' ? staticPayload.osCaption : 'Unknown',
		timestampData: typeof dynamicPayload?.timestampData === 'string' ? dynamicPayload.timestampData : new Date().toISOString(),
		timestampServer: typeof dynamicPayload?.timestampServer === 'string' ? dynamicPayload.timestampServer : new Date().toISOString(),
	};
};
