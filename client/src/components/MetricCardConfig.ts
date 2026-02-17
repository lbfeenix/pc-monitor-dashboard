import { TFunction } from "i18next";
import numberToFrequency from "../helpers/numberToFrequency";
import { TMetricCardConfig } from "../types";
import numberToBytes from "../helpers/numberToBytes";

export const MetricCardConfig: TMetricCardConfig = {
	cpu: {
		name: {
			position: 1
		},
		clockSpeedMax: {
			transform: numberToFrequency,
			position: 4
		},
		clockSpeedCurrent: {
			transform: numberToFrequency,
			position: 3
		},
		numberOfCores: {
			position: 5
		},
		numberOfLogicalProcessors: {
			position: 6
		},
		usedPercent: {
			transform: (value: string | number | boolean, _t: TFunction) => `${Number(value).toFixed(0)}%`,
			position: 2
		}
	},
	ram: {
		usedPercent: {
			transform: (value: string | number | boolean, _t: TFunction) => `${Number(value).toFixed(0)}%`,
			position: 1
		},
		total: {
			transform: numberToBytes,
			position: 2
		},
		used: {
			transform: numberToBytes,
			position: 3
		},
		free: {
			transform: numberToBytes,
			position: 4
		}
	},
	gpu: {
		name: {
			position: 1
		},
		driverVersion: {
			position: 2
		},
		isNvidia: {
			transform: (value: string | number | boolean, t: TFunction) => value ? t('boolean.true') : t('boolean.false'),
			position: 3
		},
		usedPercent: {
			transform: (value: string | number | boolean, _t: TFunction) => `${Number(value).toFixed(0)}%`,
			position: 4
		},
		memoryUsedPercent: {
			transform: (value: string | number | boolean, _t: TFunction) => `${Number(value).toFixed(0)}%`,
			position: 5
		},
		temperature: {
			transform: (value: string | number | boolean, _t: TFunction) => `${Number(value).toFixed(0)}°C`,
			position: 6
		},
		status: {
			position: 7
		},
		memoryTotal: {
			transform: numberToBytes,
			position: 8
		},
		memoryUsed: {
			transform: numberToBytes,
			position: 9
		}
	},
	disk: {
		name: {
			position: 1
		},
		description: {
			position: 2
		},
		mediaType: {
			position: 3
		},
		model: {
			position: 4
		},
		interfaceType: {
			position: 5
		},
		physicalSize: {
			transform: numberToBytes,
			position: 6
		},
		usedPercent: {
			transform: (value: string | number | boolean, _t: TFunction) => `${Number(value).toFixed(0)}%`,
			position: 7
		},
		busyPercent: {
			transform: (value: string | number | boolean, _t: TFunction) => `${Number(value).toFixed(0)}%`,
			position: 8
		},
		readBps: {
			transform: numberToBytes,
			position: 9
		},
		writeBps: {
			transform: numberToBytes,
			position: 10
		},
		total: {
			transform: numberToBytes,
			position: 11
		},
		used: {
			transform: numberToBytes,
			position: 12
		},
		free: {
			transform: numberToBytes,
			position: 13
		}
	}
} as const;
