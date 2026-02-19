import { useTranslation } from "react-i18next";
import { TTransformFunctionParams } from "../types";

const booleanToString = ({value}: TTransformFunctionParams): string => {
	const { t } = useTranslation()
	
	// Convert to boolean if needed
	let booleanValue: boolean;
	
	if (typeof value === 'boolean') {
		booleanValue = value;
	} else if (typeof value === 'string') {
		// Handle string values explicitly
		const lowerValue = value.toLowerCase().trim();
		booleanValue = lowerValue === 'true' || lowerValue === '1' || lowerValue === 'yes';
	} else if (typeof value === 'number') {
		booleanValue = value !== 0;
	} else {
		// For other types, use standard boolean conversion
		booleanValue = Boolean(value);
	}

	return booleanValue ? t('boolean.true') : t('boolean.false');
};

export default booleanToString;
