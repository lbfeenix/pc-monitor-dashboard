import { useHistory } from '../../context/useHistory';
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
	clientIndex: number;
	metricPath: string;  // e.g., "data.cpuUsage" or "data.ramUsage"
	showHeader?: boolean;
	title?: string;
	maxPoints?: number;
	height?: number;
};

export const HistoryChart = ({ 
	clientIndex, 
	metricPath,
	showHeader = true,
	title = 'History Chart',
	maxPoints = 60,
	height = 150 
}: HistoryChartProps) => {
	const { getHistory } = useHistory();
	const [chartData, setChartData] = useState<{ time: Date; value: number }[]>([]);

	useEffect(() => {
		// Update chart data every second
		const updateChart = () => {
			const history = getHistory(clientIndex, maxPoints);
			
			const formatted = history
				.map((point: THistoryDataPoint) => ({
					time: new Date(point.timestampData),
					value: extractMetricValue(point, metricPath)
				}))
				.filter(item => item.value !== null && !isNaN(item.value));

			setChartData(formatted);
		};

		// Initial update
		updateChart();

		// Update every second
		const interval = setInterval(updateChart, 1000);

		return () => clearInterval(interval);
	}, [clientIndex, metricPath, maxPoints, getHistory]);

	/**
	 * Extract nested metric value from data point
	 * e.g., "data.cpuUsage" -> point.data.data.cpuUsage
	 */
	const extractMetricValue = (point: THistoryDataPoint, path: string): number => {
		const parts = path.split('.');
		let value: any = point.data;
		
		for (const part of parts) {
			value = value?.[part];
		}
		
		return typeof value === 'number' ? value : 0;
	};

	/**
	 * Calculate min/max for scaling
	 */
	const getMinMax = () => {
		if (chartData.length === 0) return { min: 0, max: 100 };
		
		const values = chartData.map(d => d.value);
		const min = Math.min(...values);
		const max = Math.max(...values);
		
		// Add 10% padding
		const padding = (max - min) * 0.1;
		return { 
			min: Math.max(0, min - padding), 
			max: max + padding 
		};
	};

	/**
	 * Convert data point to SVG coordinates
	 */
	const getPoint = (index: number, value: number, width: number, height: number) => {
		const { min, max } = getMinMax();
		const x = (index / (chartData.length - 1 || 1)) * width;
		const y = height - ((value - min) / (max - min || 1)) * height;
		return { x, y };
	};

	/**
	 * Generate SVG path from data points
	 */
	const generatePath = (width: number, height: number): string => {
		if (chartData.length === 0) return '';
		
		const points = chartData.map((d, i) => getPoint(i, d.value, width, height));
		
		let path = `M ${points[0].x} ${points[0].y}`;
		for (let i = 1; i < points.length; i++) {
			path += ` L ${points[i].x} ${points[i].y}`;
		}
		
		return path;
	};

	const { min, max } = getMinMax();
	const currentValue = chartData.length > 0 ? chartData[chartData.length - 1].value : null;

	return (
		<div className="history-chart">
			{showHeader && <div className="history-chart-header">
				<h3>{title}</h3>
				{currentValue !== null && (
					<span className="current-value">{currentValue.toFixed(1)}</span>
				)}
			</div>}
			
			<div className="history-chart-body" style={{ height: `${height}px` }}>
				{chartData.length === 0 ? (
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
						<path
							d={generatePath(400, height)}
							fill="none"
							stroke="var(--color-primary, #4285f4)"
							strokeWidth="2"
							vectorEffect="non-scaling-stroke"
						/>
						
						{/* Fill area under line */}
						<path
							d={`${generatePath(400, height)} L 400 ${height} L 0 ${height} Z`}
							fill="var(--color-primary, #4285f4)"
							opacity="0.1"
						/>
					</svg>
				)}
			</div>
			
			<div className="history-chart-footer">
				<span className="min-value">{min.toFixed(1)}</span>
				<span className="data-points">{chartData.length} points</span>
				<span className="max-value">{max.toFixed(1)}</span>
			</div>
		</div>
	);
};
