/**
 * Get color class based on value
 */
export const getColorClass = (value: number): string => {
	if (value >= 86) return 'error';
	if (value >= 61) return 'warning';
	return 'success';
};
