import { TTransformFunctionParams } from "../types";
import { ReactNode } from "react";
import { useTranslation } from 'react-i18next';
import { getColorClass } from "./getColorClass";

const numberToPercent = ({value}: TTransformFunctionParams): string | ReactNode => {
	const { t } = useTranslation()
	// Convert to number if needed
	const number = typeof value === 'number' ? value : Number(value);
	
	// Return as-is if not a valid number
	if (isNaN(number)) {
		return String(value);
	}

	return (
		<span className={`number-to-percent ${getColorClass(number)}`}>
			{Number(value).toFixed(0) + t('units.percent')}
		</span>
	);
};

export default numberToPercent;
