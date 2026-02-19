import { TTransformFunctionParams } from "../types";
import { ReactNode } from "react";
import { useTranslation } from 'react-i18next';

const numberToTemperature = ({value}: TTransformFunctionParams): string | ReactNode => {
	const { t } = useTranslation()
	// Convert to number if needed
	const number = typeof value === 'number' ? value : Number(value);
	
	// Return as-is if not a valid number
	if (isNaN(number)) {
		return String(value);
	}

	return (
		<>
			<span className="units-metrics">
				{number.toFixed(0) + t('units.celsius')}
			</span>
			<span className="units-imperial">
				{(number * 9 / 5 + 32).toFixed(2) + t('units.fahrenheit')}
			</span>
		</>
	);
};

export default numberToTemperature;
