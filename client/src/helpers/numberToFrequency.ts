import { useTranslation } from "react-i18next";
import { TTransformFunctionParams } from "../types";

const numberToFrequency = ({value}: TTransformFunctionParams): string => {
	const { t } = useTranslation()
	// Convert to number if needed
	const number = typeof value === 'number' ? value : Number(value);
	
	// Return as-is if not a valid number
	if (isNaN(number)) {
		return String(value);
	}
	
	if (number >= 1e9) {
		return (number / 1e9).toFixed(2) + t('units.gigahertz');
	} else if (number >= 1e6) {
		return (number / 1e6).toFixed(2) + t('units.megahertz');
	} else if (number >= 1e3) {
		return (number / 1e3).toFixed(2) + t('units.kilohertz');
	} else {
		return number + t('units.hertz');
	}
};

export default numberToFrequency;
