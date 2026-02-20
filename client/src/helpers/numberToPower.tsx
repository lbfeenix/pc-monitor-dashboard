import { TTransformFunctionParams } from "../types";
import { ReactNode } from "react";
import { useTranslation } from 'react-i18next';

const numberToPower = ({value}: TTransformFunctionParams): string | ReactNode => {
	const { t } = useTranslation()
	// Convert to number if needed
	const number = typeof value === 'number' ? value : Number(value);
	
	// Return as-is if not a valid number
	if (isNaN(number)) {
		return String(value);
	}

	let displayValue: string;
	
	if (number >= 1e6) { // 1 MW
		displayValue = (number / 1e6).toFixed(2) + t('units.megawatt');
	} else if (number >= 1e3) { // 1 kW
		displayValue = (number / 1e3).toFixed(2) + t('units.kilowatt');
	} else {
		displayValue = number.toFixed(2) + t('units.watt');
	}

	return (
		<span>
			{displayValue}
		</span>
	);
};

export default numberToPower;
