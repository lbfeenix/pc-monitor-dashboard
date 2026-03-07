import { TMetricCardConfig, TMetricCardHeaderData } from "../types";
import numberToFrequency from "../helpers/numberToFrequency";
import numberToBytes from "../helpers/numberToBytes";
import numberToTemperature from "../helpers/numberToTemperature";
import booleanToString from "../helpers/booleanToString";
import numberToPercent from "../helpers/numberToPercent";
import wrapDetailText from "../helpers/wrapDetailText";
import numberToPower from "../helpers/numberToPower";

export const MetricCardHeaderPrimary: TMetricCardHeaderData = {
	cpu: 'usedPercent',
	ram: 'usedPercent',
	gpu: 'usedPercent',
	disk: 'busyPercent',
	network: 'usedPercent'
} as const;

export const MetricCardHeaderSecondary: TMetricCardHeaderData = {
	cpu: 'clockSpeedCurrent',
	ram: undefined,
	gpu: 'temperature',
	disk: 'usedPercent',
	network: undefined
} as const;

export const MetricCardConfig: TMetricCardConfig = {
	cpu: {
		name: {
			transform: wrapDetailText,
			position: 1
		},
		usedPercent: {
			transform: numberToPercent,
			position: 2,
			hidden: true
		},
		clockSpeedCurrent: {
			transform: numberToFrequency,
			position: 3,
			hidden: true
		},
		clockSpeedMax: {
			transform: numberToFrequency,
			position: 4,
			extended: true
		},
		processorId: {
			transform: wrapDetailText,
			position: 5,
			extended: true
		},
		manufacturer: {
			transform: wrapDetailText,
			position: 6,
			extended: true
		},
		socketDesignation: {
			position: 7,
			extended: true
		},
		architecture: {
			position: 8,
			extended: true
		},
		revision: {
			position: 9,
			extended: true
		},
		stepping: {
			position: 10,
			extended: true
		},
		numberOfCores: {
			position: 11,
			extended: true
		},
		numberOfLogicalProcessors: {
			position: 12,
			extended: true
		},
		l2CacheSize: {
			transform: numberToBytes,
			position: 13,
			extended: true
		},
		l3CacheSize: {
			transform: numberToBytes,
			position: 14,
			extended: true
		},
		virtualizationEnabled: {
			transform: booleanToString,
			position: 15,
			extended: true
		},
		temperature: {
			transform: numberToTemperature,
			position: 16,
			extended: true,
			zeroMark: true
		},
		fanSpeed: {
			transform: numberToPercent,
			position: 17,
			extended: true,
			zeroMark: true
		}
	},
	ram: {
		usedPercent: {
			transform: numberToPercent,
			position: 1,
			hidden: true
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
		},
		modules: {
			transform: () => (<span id="ramModulesCount"></span>), // No transformation, handled specially in RamModules component
			position: 5,
			extended: true
		}
	},
	ramModules: {
		bankLabel: {
			position: 1
		},
		capacity: {
			transform: numberToBytes,
			position: 2
		},
		speed: {
			transform: numberToFrequency,
			position: 3
		},
		configuredSpeed: {
			transform: numberToFrequency,
			position: 4
		},
		manufacturer: {
			transform: wrapDetailText,
			position: 5
		},
		partNumber: {
			transform: wrapDetailText,
			position: 6
		},
		serialNumber: {
			transform: wrapDetailText,
			position: 7
		},
		deviceLocator: {
			transform: wrapDetailText,
			position: 8
		},
		memoryType: {
			position: 9
		},
		formFactor: {
			position: 10
		}
	},
	gpu: {
		name: {
			transform: wrapDetailText,
			position: 1
		},
		videoProcessor: {
			transform: wrapDetailText,
			position: 2,
			extended: true
		},
		pnpDeviceId: {
			transform: wrapDetailText,
			position: 3,
			hidden: true
		},
		driverVersion: {
			position: 4,
			extended: true
		},
		nvidiaDriverVersion: {
			position: 5,
			extended: true
		},
		driverDate: {
			position: 6,
			extended: true
		},
		adapterCompatibility: {
			position: 7,
			extended: true
		},
		videoArchitecture: {
			position: 8,
			extended: true
		},
		computeCapability: {
			position: 9,
			extended: true
		},
		fanSpeed: {
			transform: numberToPercent,
			position: 10
		},
		powerDraw: {
			transform: numberToPower,
			position: 11,
		},
		pciBusId: {
			position: 12,
			hidden: true
		},
		isNvidia: {
			transform: booleanToString,
			position: 13,
			hidden: true
		},
		clockSpeed: {
			transform: numberToFrequency,
			position: 14,
			extended: true
		},
		usedPercent: {
			transform: numberToPercent,
			position: 15,
			hidden: true
		},
		memoryClockSpeed: {
			transform: numberToFrequency,
			position: 16,
			extended: true
		},
		memoryUsedPercent: {
			transform: numberToPercent,
			position: 17
		},
		temperature: {
			transform: numberToTemperature,
			position: 18,
			hidden: true
		},
		memoryTotal: {
			transform: numberToBytes,
			position: 19,
			extended: true
		},
		memoryUsed: {
			transform: numberToBytes,
			position: 20,
			extended: true
		},
		currentVerticalResolution: {
			position: 21,
			extended: true
		},
		currentHorizontalResolution: {
			position: 22,
			extended: true
		},
		currentRefreshRate: {
			position: 23,
			extended: true
		},
		status: {
			position: 24,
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
		serialNumber: {
			transform: wrapDetailText,
			position: 5,
			extended: true
		},
		firmwareRevision: {
			position: 6,
			extended: true
		},
		capabilityDescriptions: {
			transform: wrapDetailText,
			position: 7,
			extended: true
		},
		partitions: {
			position: 8,
			extended: true
		},
		temperature: {
			transform: numberToTemperature,
			position: 9,
			zeroMark: true
		},
		interfaceType: {
			position: 10,
			hidden: true
		},
		physicalSize: {
			transform: numberToBytes,
			position: 11,
			hidden: true
		},
		usedPercent: {
			transform: numberToPercent,
			position: 12,
			hidden: true
		},
		busyPercent: {
			transform: numberToPercent,
			position: 13,
			hidden: true
		},
		readBps: {
			transform: numberToBytes,
			position: 14
		},
		writeBps: {
			transform: numberToBytes,
			position: 15
		},
		total: {
			transform: numberToBytes,
			position: 16,
			extended: true
		},
		used: {
			transform: numberToBytes,
			position: 17,
			extended: true
		},
		free: {
			transform: numberToBytes,
			position: 18,
			extended: true
		},
		healthStatus: {
			position: 19,
			extended: true
		},
		predictFailure: {
			transform: booleanToString,
			position: 20,
			extended: true
		},
		status: {
			position: 21,
			extended: true
		}
	},
	network: {
		usedPercent: {
			transform: numberToPercent,
			position: 1,
			hidden: true
		},
		name: {
			transform: wrapDetailText,
			position: 2,
			hidden: true
		},
		description: {
			transform: wrapDetailText,
			position: 3,
		},
		physicalAdapter: {
			transform: booleanToString,
			position: 4,
			hidden: true
		},
		macAddress: {
			position: 5,
			extended: true
		},
		ipAddress: {
			position: 6,
			extended: true
		},
		mediaType: {
			position: 7,
			extended: true
		},
		linkSpeed: {
			transform: numberToBytes,
			position: 8
		},
		bytesReceivedPerSec: {
			transform: numberToBytes,
			position: 9
		},
		bytesSentPerSec: {
			transform: numberToBytes,
			position: 10
		},
		totalBytesPerSec: {
			transform: numberToBytes,
			position: 11,
			extended: true
		},
		prefixLength: {
			position: 12,
			hidden: true
		},
		status: {
			position: 13,
			extended: true
		}
	}
} as const;
