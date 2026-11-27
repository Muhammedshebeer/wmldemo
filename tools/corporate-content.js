const images = {
  'industry-oil-and-gas': ['industries/oil-and-gas.webp', 'Oil pumpjacks at a desert production site'],
  'industry-petrochemical': ['industries/petrochemical.webp', 'Distillation columns and pipework at a petrochemical plant'],
  'industry-power-utilities': ['industries/power-utilities.webp', 'Turbine generator assemblies inside a power station'],
  'industry-water-wastewater': ['industries/water-wastewater.webp', 'Circular clarifiers and treatment basins at a wastewater plant'],
  'industry-marine-industrial': ['industries/marine-industrial.webp', 'Ship hull and dockside cranes at a shipyard'],
  'industry-aviation': ['industries/aviation.webp', 'Passenger aircraft and ground equipment inside a maintenance hangar'],
  'industry-manufacturing': ['industries/manufacturing.webp', 'Industrial robot arms on a factory production line'],
  'industry-construction-infrastructure': ['industries/construction-infrastructure.webp', 'Concrete bridge piers and a crane at an infrastructure site'],
  'industry-hospitality-hotels': ['industries/hospitality-hotels.webp', 'Modern hotel entrance with a covered drop-off'],
  'industry-facilities-management': ['industries/facilities-management.webp', 'Technician at a building controls panel in a mechanical room'],
  'industry-food-catering': ['industries/food-catering.webp', 'Catering staff preparing meals in a commercial kitchen'],
  'industry-epc': ['industries/epc.webp', 'Project engineers reviewing drawings at an industrial site'],
  'industry-commercial-buildings': ['industries/commercial-buildings.webp', 'Glazed office towers in a commercial district'],
  'calibration-services': ['photography/calibration-lab.webp', 'AI-generated photo-style image of a working calibration bench'],
  'instrumentation-industrial-supply': ['photography/industrial-instruments.webp', 'AI-generated photo-style image of pressure gauges and test instruments in a workshop'],
  'testing-inspection': ['services/testing-inspection.webp', 'Technician checking the condition of a steel process pipe'],
  'valve-services': ['services/valve-services.webp', 'Disassembled flanged industrial valve on a repair bench'],
  'bms-btu-meter-services': ['services/bms-btu-meter-services.webp', 'Thermal energy metering equipment on insulated chilled-water piping'],
  'electrical-instrumentation': ['services/electrical-instrumentation.webp', 'Technician with a multimeter inspecting an electrical control cabinet'],
  'hvac-mep-services': ['services/hvac-mep-services.webp', 'Technician beside a commercial air-handling unit and insulated ductwork'],
  'technical-manpower-amc': ['services/technical-manpower-amc.webp', 'Industrial maintenance personnel holding a site briefing'],
  'equipment-rental': ['services/equipment-rental.webp', 'Portable test instruments packed in protective transit cases'],
  'specialized-engineering': ['services/specialized-engineering.webp', 'Industrial hot-tapping equipment mounted on a steel pipeline'],
  power: ['hero-power-hd.webp', 'Industrial power plant at dusk'],
  water: ['hero-water-hd.webp', 'Water treatment tanks viewed from above'],
  metals: ['hero-metals-hd.webp', 'Steel coils on a production floor'],
  process: ['95504a_24ed39ffdeff4d54b9870a4ba920fa4e.jpg', 'Pipework and towers at a process plant'],
  food: ['95504a_cb84ca3c56104e6b8add651b9a98a844.png', 'Bottles moving through a production line'],
  aboutLab: ['photography/calibration-lab.webp', 'AI-generated photo-style image of a technician using a height gauge in a laboratory'],
  futureNetwork: ['photography/industrial-facility.webp', 'AI-generated photo-style image of an industrial water-treatment facility'],
  lab: ['95504a_14e28e2d0bd4465c82c8b67616c6a3e0.png', 'WML calibration and measurement equipment'],
  pressure: ['95504a_753344f4854f42bb87a181feaaf0ad51.png', 'Analogue pressure gauge'],
  temperature: ['95504a_85d8b0b73cea4f1f90541dffd3a28c26.png', 'Temperature reference equipment and portable instruments'],
  electrical: ['95504a_785bafd4757a4ddb9849b68ad7e9ea8c.png', 'Electrical reference and test instruments'],
  dimension: ['95504a_9f01417994a14385a1db6a4ccfb9bc8a.png', 'Dimensional measurement equipment'],
  flow: ['95504a_d9f496db9ad64516a3472b044f86e02a.png', 'Flow instrument product selection'],
  level: ['95504a_ac2802ad64b1421fac3fad21bb7809a3.png', 'Level measurement instruments'],
  weights: ['95504a_f91b67e6e74240559f2568400d5e6b18.png', 'Reference weights and weighing equipment']
};

const serviceReference = require('./service-reference.json');
const definitions = [
  ['calibration-services', 'Instrumentation & Calibration Services', 'Laboratory and on-site calibration, instrument testing and verification for industrial and facility applications.', ['Calibration Service Categories', 'Pressure Calibration', 'Temperature Calibration', 'Flow Calibration', 'Level Calibration', 'Electrical and Electronic Calibration', 'Weighing and Measurement', 'Other Calibration and Testing Support'], 'Calibration Process'],
  ['instrumentation-industrial-supply', 'Industrial Instruments Supply & Rental Services', 'Industrial instruments, measurement equipment and rental solutions matched to customer specifications and availability.', ['Instrumentation Supply', 'Testing and Measurement Equipment', 'Equipment Rental Services'], 'Supply and Rental Process'],
  ['technical-manpower-amc', 'Technical Manpower Supply', 'Technical personnel for industrial projects, maintenance, shutdowns, installation and site requirements.', ['Manpower Categories', 'Manpower Support Areas'], 'Our Manpower Coordination Process']
];
const services = definitions.map(([slug, title, summary, headings, processHeading], index) => {
  const {lines} = serviceReference[index];
  const firstHeading = lines.indexOf(headings[0]);
  const processIndex = lines.indexOf(processHeading);
  const groups = headings.map((heading, i) => {
    const start = lines.indexOf(heading);
    const end = i + 1 < headings.length ? lines.indexOf(headings[i + 1]) : processIndex;
    return {heading, items:lines.slice(start + 1, end)};
  });
  return {
    slug, title, summary, image:slug, tagline:lines[0],
    intro:lines[1], paragraphs:lines.slice(2, firstHeading), groups,
    processHeading, process:lines.slice(processIndex + 1, -1), note:lines.at(-1)
  };
});
const additionalLines = serviceReference[3].lines;
const additionalHeadings = ['BTU Meter Services', 'Testing and Inspection', 'HVAC, MEP and Facility Support', 'Industrial and Project Support'];
const additionalServices = {
  intro:additionalLines[0],
  groups:additionalHeadings.map((heading, i) => {
    const start = additionalLines.indexOf(heading);
    const end = i + 1 < additionalHeadings.length ? additionalLines.indexOf(additionalHeadings[i + 1]) : additionalLines.length - 1;
    return {heading, items:additionalLines.slice(start + 1, end)};
  }),
  note:additionalLines.at(-1)
};
const retiredServices = {
  'projects':'services.html',
  'resources':'contact.html#frequently-asked-questions',
  'consultancy':'services.html',
  'instrument-installation':'technical-manpower-amc.html',
  'rentals':'instrumentation-industrial-supply.html',
  'repair-services':'calibration-services.html',
  'testing-inspection':'services.html#additional-technical-services',
  'valve-services':'instrumentation-industrial-supply.html',
  'bms-btu-meter-services':'services.html#additional-technical-services',
  'electrical-instrumentation':'calibration-services.html',
  'hvac-mep-services':'services.html#additional-technical-services',
  'equipment-rental':'instrumentation-industrial-supply.html',
  'specialized-engineering':'services.html#additional-technical-services'
};
const oldServiceCategory = [0, 1, 0, 1, 0, 0, 2, 2, 1, 2];

const industries = [
  ['Oil & Gas', 'Pressure and flow measurement, valve inspection and testing for process and utility equipment.', 'industry-oil-and-gas', [0, 2, 3], 'oil-and-gas'],
  ['Petrochemical', 'Process instrumentation, pressure testing and valve service enquiries for chemical operations.', 'industry-petrochemical', [1, 2, 3], 'chemical-processing'],
  ['Power Generation & Utilities', 'Electrical testing enquiries, plant instrumentation and boiler or heat recovery requirements.', 'industry-power-utilities', [5, 7, 9], 'power'],
  ['Water & Wastewater', 'Flow and level instrumentation, pressure measurement and valve service enquiries.', 'industry-water-wastewater', [0, 2, 3], 'water-and-sewage'],
  ['Marine & Industrial Projects', 'Instrument calibration, valve testing enquiries and technical maintenance support.', 'industry-marine-industrial', [0, 3, 7]],
  ['Aviation', 'Calibration enquiries for ground-use measuring instruments within the applicable equipment scope.', 'industry-aviation', [0, 8]],
  ['Manufacturing', 'Weighing, dimensional, torque and process instrument calibration for production and maintenance.', 'industry-manufacturing', [0, 1, 7], 'metals-and-manufacturing'],
  ['Construction & Infrastructure', 'Instrument supply, testing enquiries and commissioning support for site systems.', 'industry-construction-infrastructure', [1, 2, 6]],
  ['Hospitality & Hotels', 'Kitchen temperature and weighing instrument enquiries, building controls and HVAC support.', 'industry-hospitality-hotels', [0, 4, 6]],
  ['Facilities Management', 'BMS inspection, BTU metering, electrical testing and planned maintenance enquiries.', 'industry-facilities-management', [4, 5, 7]],
  ['Commercial Buildings', 'Energy metering, BMS inspection and HVAC instrumentation enquiries.', 'industry-commercial-buildings', [4, 5, 6]]
];

for (const industry of industries) {
  industry[3] = [...new Set(industry[3].map(index => oldServiceCategory[index]))];
  industry[4] ||= industry[2].replace(/^industry-/, '');
}
module.exports = { images, services, industries, additionalServices, retiredServices };
