import { useHistory } from '../../context/useHistory';
import { useConfig } from '../../context/useConfig';
import { useEffect, useState } from 'react';
import type { THistoryDataPoint } from '../../types';
import './HistoryChart.css';

/**
 * HistoryChart - Example component showing how to use historical data
 * Displays a simple line chart of CPU usage over time
 * 
 * This is a demonstration component - for production, use a proper charting library:
 * - recharts: https://recharts.org/
 * - chart.js: https://www.chartjs.org/
 * - visx: https://airbnb.io/visx/
 */

type HistoryChartProps = {
	metricIndex: number;
	clientIndex: number;
	metricPath: string;  // e.g., "data.cpuUsage" or "data.ramUsage"
	showHeader?: boolean;
	showGapsAsDots?: boolean;
	title?: string;
	maxPoints?: number;
	height?: number;
};

export const HistoryChart = ({
	metricIndex,
	clientIndex, 
	metricPath,
	showHeader = true,
	showGapsAsDots = false,
	title = 'History Chart',
	maxPoints = 60,
	height = 150 
}: HistoryChartProps) => {
	const { getHistory } = useHistory();
	const { intervalSecondsDynamic } = useConfig();
	const [chartData, setChartData] = useState<{ time: Date; value: number | null }[]>([]);

	useEffect(() => {
		// Update chart data every second
		const updateChart = () => {
			const history = getHistory(clientIndex, maxPoints);
			const slotMs = Math.max(250, intervalSecondsDynamic * 1000);
			const historyTimestamps = history.map(p => p.timestampData).sort((a, b) => a - b);
			const totalSlots = Math.max(1, maxPoints);
			const latestTs = historyTimestamps.length > 0 ? historyTimestamps[historyTimestamps.length - 1] : Date.now();
			const lastSlotTs = Math.floor(latestTs / slotMs) * slotMs;
			const firstSlotTs = lastSlotTs - (totalSlots - 1) * slotMs;

			// For each slot, find the closest history point within ±slotMs/2
			const slotValues: (number | null)[] = [];
			for (let i = 0; i < totalSlots; i++) {
				const slotCenter = firstSlotTs + i * slotMs;
				let best: { value: number; dt: number; ts: number } | undefined = undefined;
				history.forEach((point: THistoryDataPoint) => {
					const value = extractMetricValue(point, metricPath, metricIndex);
					if (value === null || Number.isNaN(value)) return;
					const dt = Math.abs(point.timestampData - slotCenter);
					if (dt <= slotMs) {
						if (!best || dt < best.dt || (dt === best.dt && point.timestampData > best.ts)) {
							best = { value, dt, ts: point.timestampData };
						}
					}
				});
				slotValues.push(best !== undefined ? (best as { value: number; dt: number; ts: number }).value : null);
			}

			const formatted = slotValues.map((value, index) => ({
				time: new Date(firstSlotTs + index * slotMs),
				value,
			}));

			setChartData(formatted);
		};

		// Initial update
		updateChart();

		// Update every second
		const interval = setInterval(updateChart, 1000);

		return () => clearInterval(interval);
	}, [metricIndex, clientIndex, metricPath, maxPoints, getHistory, intervalSecondsDynamic]);

	/**
	 * Extract nested metric value from data point
	 * e.g., "data.cpuUsage" -> point.data.data.cpuUsage
	 */
	const extractMetricValue = (point: THistoryDataPoint, path: string, metricIndex: number): number | null => {
		const parts = path.split('.');
		let value: any = point.data;
		
		for (const part of parts) {
			value = value?.[part];

			if (Array.isArray(value)) { // If we encounter an array, use metricIndex to select the correct item
				value = value[metricIndex]
			}
		}
		
		return typeof value === 'number' && Number.isFinite(value) ? value : null;
	};

	/**
	 * Calculate min/max for scaling
	 */
	const getMinMax = () => ({ min: 0, max: 100 });

	/**
	 * Convert data point to SVG coordinates
	 */
	const getPoint = (index: number, value: number, width: number, heightValue: number) => {
		const { min, max } = getMinMax();
		const x = (index / (chartData.length - 1 || 1)) * width;
		const y = heightValue - ((value - min) / (max - min || 1)) * heightValue;
		return { x, y };
	};

	/**
	 * Generate SVG paths from continuous data segments (break on null values)
	 */
	const generateLinePaths = (width: number, heightValue: number): string[] => {
		const paths: string[] = [];
		let currentSegment: { x: number; y: number }[] = [];

		chartData.forEach((dataPoint, index) => {
			if (dataPoint.value === null) {
				if (currentSegment.length > 0) {
					const segmentPath = currentSegment
						.map((point, pointIndex) => `${pointIndex === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
						.join(' ');
					paths.push(segmentPath);
					currentSegment = [];
				}
				return;
			}

			currentSegment.push(getPoint(index, dataPoint.value, width, heightValue));
		});

		if (currentSegment.length > 0) {
			const segmentPath = currentSegment
				.map((point, pointIndex) => `${pointIndex === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
				.join(' ');
			paths.push(segmentPath);
		}

		return paths;
	};

	const getGapBoundaryDots = (width: number, heightValue: number): { x: number; y: number }[] => {
		const dots: { x: number; y: number }[] = [];

		chartData.forEach((dataPoint, index) => {
			if (dataPoint.value === null) {
				return;
			}

			const previousIsNull = index > 0 && chartData[index - 1]?.value === null;
			const nextIsNull = index < chartData.length - 1 && chartData[index + 1]?.value === null;

			if (previousIsNull || nextIsNull) {
				dots.push(getPoint(index, dataPoint.value, width, heightValue));
			}
		});

		return dots;
	};

	const { min, max } = getMinMax();
	const currentValue = [...chartData].reverse().find(point => point.value !== null)?.value ?? null;
	const dataPointsCount = chartData.filter(point => point.value !== null).length;
	const linePaths = generateLinePaths(400, height);
	const gapBoundaryDots = showGapsAsDots ? getGapBoundaryDots(400, height) : [];

	return (
		<div className="history-chart">
			{showHeader && <div className="history-chart-header">
				<h3>{title}</h3>
				{currentValue !== null && (
					<span className="current-value">{currentValue.toFixed(1)}</span>
				)}
			</div>}
			
			<div className="history-chart-body" style={{ height: `${height}px` }}>
				{linePaths.length === 0 ? (
					<div className="no-data">Waiting for data...</div>
				) : (
					<svg 
						width="100%" 
						height="100%" 
						viewBox={`0 0 400 ${height}`}
						preserveAspectRatio="none"
					>
						{/* Background grid */}
						<line x1="0" y1={height/2} x2="400" y2={height/2} 
							stroke="#e0e0e0" strokeWidth="1" strokeDasharray="5,5" />
						
						{/* Chart line */}
						{linePaths.map((path, index) => (
							<path
								key={`segment-${index}`}
								d={path}
								fill="none"
								stroke="var(--color-primary, #4285f4)"
								strokeWidth="2"
								vectorEffect="non-scaling-stroke"
							/>
						))}

						{gapBoundaryDots.map((dot, index) => (
							<circle
								key={`gap-dot-${index}`}
								cx={dot.x}
								cy={dot.y}
								r={2.5}
								fill="var(--color-primary, #4285f4)"
							/>
						))}
					</svg>
				)}
			</div>
			
			<div className="history-chart-footer">
				<span className="min-value">{min.toFixed(1)}</span>
				<span className="data-points">{dataPointsCount} points</span>
				<span className="max-value">{max.toFixed(1)}</span>
			</div>
		</div>
	);
};
