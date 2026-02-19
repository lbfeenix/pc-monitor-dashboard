import { useTranslation } from "react-i18next";
import { TTransformFunctionParams } from "../types";

const numberToBytes = ({value}: TTransformFunctionParams): string => {
	const { t } = useTranslation()
	// Convert to number if needed
	const number = typeof value === 'number' ? value : Number(value);
	
	// Return as-is if not a valid number
	if (isNaN(number)) {
		return String(value);
	}
	
	// Binary conversion: 1 KB = 1024 B
	if (number >= (1024 ** 4)) { // 1 TB
		return (number / (1024 ** 4)).toFixed(2) + t('units.terabyte');
	} else if (number >= (1024 ** 3)) { // 1 GB
		return (number / (1024 ** 3)).toFixed(2) + t('units.gigabyte');
	} else if (number >= (1024 ** 2)) { // 1 MB
		return (number / (1024 ** 2)).toFixed(2) + t('units.megabyte');
	} else if (number >= 1024) { // 1 KB
		return (number / 1024).toFixed(2) + t('units.kilobyte');
	} else {
		return number + t('units.byte');
	}
};

export default numberToBytes;
