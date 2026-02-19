import { TMetricCardConfig, TMetricCardPrimary } from "../types";
import numberToFrequency from "../helpers/numberToFrequency";
import numberToBytes from "../helpers/numberToBytes";
import numberToTemperature from "../helpers/numberToTemperature";
import booleanToString from "../helpers/booleanToString";
import numberToPercent from "../helpers/numberToPercent";
import wrapDetailText from "../helpers/wrapDetailText";

export const MetricCardPrimary: TMetricCardPrimary = {
	cpu: ['clockSpeedCurrent', 'usedPercent'],
	ram: ['usedPercent'],
	gpu: ['temperature', 'usedPercent'],
	disk: ['usedPercent', 'busyPercent'],
	network: []
} as const;

export const MetricCardConfig: TMetricCardConfig = {
	cpu: {
		name: {
			transform: wrapDetailText,
			position: 1
		},
		clockSpeedMax: {
			transform: numberToFrequency,
			position: 4,
			extended: true
		},
		clockSpeedCurrent: {
			transform: numberToFrequency,
			position: 3
		},
		numberOfCores: {
			position: 5,
			extended: true
		},
		numberOfLogicalProcessors: {
			position: 6,
			extended: true
		},
		usedPercent: {
			transform: numberToPercent,
			position: 2
		}
	},
	ram: {
		usedPercent: {
			transform: numberToPercent,
			position: 1
		},
		total: {
			transform: numberToBytes,
			position: 2,
		},
		used: {
			transform: numberToBytes,
			position: 3,
		},
		free: {
			transform: numberToBytes,
			position: 4,
		}
	},
	gpu: {
		name: {
			transform: wrapDetailText,
			position: 1
		},
		driverVersion: {
			position: 2,
			extended: true
		},
		isNvidia: {
			transform: booleanToString,
			position: 3,
			hidden: true
		},
		usedPercent: {
			transform: numberToPercent,
			position: 4
		},
		memoryUsedPercent: {
			transform: numberToPercent,
			position: 5
		},
		temperature: {
			transform: numberToTemperature,
			position: 6
		},
		status: {
			position: 7,
			hidden: true
		},
		memoryTotal: {
			transform: numberToBytes,
			position: 8,
			extended: true
		},
		memoryUsed: {
			transform: numberToBytes,
			position: 9,
			extended: true
		}
	},
	disk: {
		name: {
			position: 1,
			hidden: true
		},
		description: {
			position: 2,
			hidden: true
		},
		mediaType: {
			position: 3,
			hidden: true
		},
		model: {
			transform: wrapDetailText,
			position: 4
		},
		interfaceType: {
			position: 5,
			hidden: true
		},
		physicalSize: {
			transform: numberToBytes,
			position: 6,
			hidden: true
		},
		usedPercent: {
			transform: numberToPercent,
			position: 7
		},
		busyPercent: {
			transform: numberToPercent,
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
			position: 11,
			extended: true
		},
		used: {
			transform: numberToBytes,
			position: 12,
			extended: true
		},
		free: {
			transform: numberToBytes,
			position: 13,
			extended: true
		}
	},
	network: {
	}
} as const;
