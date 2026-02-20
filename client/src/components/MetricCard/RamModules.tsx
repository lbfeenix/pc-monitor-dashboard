import { TMetricDetail } from "../../types";
import { metricDetailsSort } from "../MetricCard";
import { MetricCardConfig } from "../MetricCardConfig";
import { DetailRow } from "./DetailRow";
import './RamModules.css';

const RamModules = ({ value }: {value: string}) => {
	let parsedValue: any;
	try {
		parsedValue = JSON.parse(value?.toString() ?? '[]');
	} catch (error) {
		console.error('Error parsing JSON in jsonMemoryModules:', error);
		return null;
	}

	const count = Array.isArray(parsedValue) ? parsedValue.length : 0;
	const countElement = document.getElementById('ramModulesCount');
	if (countElement) {
		countElement.textContent = count.toString();
	}

	const type = 'ramModules';
	const allDetails = Array.isArray(parsedValue) ? parsedValue.map((module: any) => Object.keys(module).map((key) => ({ label: key, value: module[key] }))) : [];

	const configuredDetails = (details: TMetricDetail[]) => details.filter(detail => MetricCardConfig[type]?.[detail.label]).sort(metricDetailsSort(type));
	const newlyAddedDetails = (details: TMetricDetail[]) => details.filter(detail => !MetricCardConfig[type]?.[detail.label]).sort(metricDetailsSort(type));

	return (
		<>
			{allDetails.map((details: TMetricDetail[], index: number) => (
				<div key={index} className="ram-modules-card">
					{configuredDetails(details).map((detail) => (
						<DetailRow key={detail.label} type={type} detail={detail} />
					))}
					{newlyAddedDetails(details).length > 0 ? (
					<>
						<hr className="metric-divider" />
						{newlyAddedDetails(details).map((detail) => (
							<DetailRow key={detail.label} type={type} detail={detail} />
						))}
					</>
				) : null}
				</div>
			))}
		</>
	);
}

export default RamModules;
