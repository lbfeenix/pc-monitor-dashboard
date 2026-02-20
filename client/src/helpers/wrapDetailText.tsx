import { ReactNode } from "react";
import Tippy from '@tippyjs/react';
import { TTransformFunctionParams } from "../types";

const wrapDetailText = ({ value }: TTransformFunctionParams): string | ReactNode => {
	if (typeof value === 'string' && value.length > 30) {
		let shortedValue = value.slice(0, 28);
		const lastSpaceIndex = shortedValue.lastIndexOf(' ');
		if (lastSpaceIndex > 0) {
			shortedValue = shortedValue.slice(0, lastSpaceIndex);
		}
		return (
			<Tippy content={value}>
				<span>{shortedValue} …</span>
			</Tippy>
		);
	}
	return value?.toString() ?? '';
}

export default wrapDetailText;
