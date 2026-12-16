const ProjectTemplate = require('../../models/admin/projectTemplateModel');
const HttpError = require('../../utils/httpError');

const DEFAULT_PROJECT_TEMPLATES = [
    { discipline: 'Civil', title: 'Site development', description: 'Prepare grading and site-access plans, coordinate levels, and define the external works package.' },
    { discipline: 'Civil', title: 'Road design', description: 'Develop the road geometry, pavement structure, and drainage interfaces for the proposed route.' },
    { discipline: 'Civil', title: 'Drainage design', description: 'Assess catchments and prepare hydraulic calculations, pipe layouts, and structure schedules.' },
    { discipline: 'Civil', title: 'Water supply', description: 'Estimate demand and develop the distribution network, including pump and storage requirements.' },
    { discipline: 'Civil', title: 'Sewer design', description: 'Calculate flows and design gravity or rising mains, with a coordinated manhole schedule.' },
    { discipline: 'Civil', title: 'Quantity takeoff', description: 'Measure work items from the supplied drawings and identify the measurement basis used.' },
    { discipline: 'Civil', title: 'BOQ', description: 'Prepare an itemised bill of quantities with pricing assumptions, exclusions, and rate references.' },
    { discipline: 'Civil', title: 'Estimation', description: 'Build a project cost estimate with documented assumptions, exclusions, and an uncertainty range.' },
    { discipline: 'Structural', title: 'RCC building', description: 'Analyse the reinforced-concrete frame and provide member sizing, detailing, and design calculations.' },
    { discipline: 'Structural', title: 'Steel building', description: 'Design the steel frame or trusses, connections, base plates, and material takeoff.' },
    { discipline: 'Structural', title: 'Industrial structure', description: 'Assess platforms, equipment supports, and crane structures, including relevant dynamic effects.' },
    { discipline: 'Structural', title: 'Foundation design', description: 'Compare foundation options and document bearing, settlement, and ground-model assumptions.' },
    { discipline: 'Structural', title: 'Connection design', description: 'Design bolted and welded joints and provide capacity checks and connection details.' },
    { discipline: 'Structural', title: 'Structural audit', description: 'Review the as-built structure, compare demand with capacity, and outline repair or strengthening options.' },
    { discipline: 'Structural', title: 'Seismic analysis', description: 'Evaluate seismic performance using the applicable code method and report key capacity shortfalls.' },
    { discipline: 'Mechanical', title: 'Machine design', description: 'Develop a machine concept into production-ready CAD, drawings, a bill of materials, and a DFM review.' },
    { discipline: 'Mechanical', title: 'HVAC', description: 'Calculate room-level heating and cooling loads and prepare equipment schedules and system layouts.' },
    { discipline: 'Mechanical', title: 'Piping', description: 'Develop piping routes, code-based stress checks, support locations, and equipment nozzle loads.' },
    { discipline: 'Mechanical', title: 'Pressure vessel', description: 'Design a pressure vessel to the selected code and provide calculations and general-arrangement drawings.' },
    { discipline: 'Mechanical', title: 'DFM', description: 'Review the design for manufacturability and rank proposed changes by expected cost and production impact.' },
    { discipline: 'Mechanical', title: 'Thermal analysis', description: 'Model steady-state or transient heat transfer and record boundary conditions and assumptions.' },
    { discipline: 'Mechanical', title: 'FEA', description: 'Complete structural or fatigue simulation with a documented model, convergence checks, and engineering findings.' },
    { discipline: 'Electrical', title: 'Load schedule', description: 'Prepare connected and demand-load calculations and state the factors applied to each load group.' },
    { discipline: 'Electrical', title: 'Single-line diagram', description: 'Create a coordinated single-line diagram following the project drafting standard.' },
    { discipline: 'Electrical', title: 'Cable sizing', description: 'Select cable sizes using current capacity, voltage-drop limits, and fault withstand requirements.' },
    { discipline: 'Electrical', title: 'Protection', description: 'Coordinate protective devices and provide time-current curves and relay setting schedules.' },
    { discipline: 'Electrical', title: 'Power system study', description: 'Build an auditable model for load flow, short-circuit, and arc-flash evaluations.' },
    { discipline: 'Electrical', title: 'Lighting', description: 'Plan lighting levels and provide calculation results and a luminaire schedule.' },
    { discipline: 'Electrical', title: 'Solar', description: 'Develop the array layout, energy-yield estimate, grid interface, and electrical design package.' },
    { discipline: 'Electronics', title: 'Circuit design', description: 'Create the circuit schematic and review power sequencing, component selection, and sourcing constraints.' },
    { discipline: 'Electronics', title: 'PCB', description: 'Prepare the stack-up and PCB layout, then deliver fabrication outputs and assembly documentation.' },
    { discipline: 'Electronics', title: 'Embedded', description: 'Develop firmware for the target platform with drivers, interface documentation, and verification tests.' },
    { discipline: 'Electronics', title: 'IoT', description: 'Design the device-to-cloud data flow, including edge processing, gateway setup, and ingestion.' },
    { discipline: 'Electronics', title: 'Firmware', description: 'Deliver production firmware with reproducible build steps, implementation notes, and test coverage.' },
    { discipline: 'Electronics', title: 'EMC/EMI support', description: 'Review the design for EMC risks and recommend practical layout, grounding, and filtering changes.' },
    { discipline: 'Chemical', title: 'Process simulation', description: 'Build and validate a process model, documenting convergence criteria and property-method choices.' },
    { discipline: 'Chemical', title: 'Mass balance', description: 'Prepare a stream-by-stream material balance and record assumptions and closure checks.' },
    { discipline: 'Chemical', title: 'Energy balance', description: 'Quantify process utility needs and identify heat-recovery and integration opportunities.' },
    { discipline: 'Chemical', title: 'Process design', description: 'Define the process basis and develop equipment and operating requirements for the proposed units.' },
    { discipline: 'Chemical', title: 'PFD / P&ID', description: 'Prepare tagged process drawings coordinated with equipment, line, and instrument registers.' },
    { discipline: 'Chemical', title: 'Equipment sizing', description: 'Size process equipment using documented thermal and hydraulic design assumptions.' },
    { discipline: 'Chemical', title: 'Safety study', description: 'Facilitate a process hazard review or relief-sizing study and document actions and design basis.' },
];

async function listAll() {
    return ProjectTemplate.find({}).sort({ discipline: 1, title: 1 }).lean();
}

async function listActive() {
    return ProjectTemplate.find({ isActive: true }).sort({ discipline: 1, title: 1 }).lean();
}

async function findActiveById(id) {
    const template = await ProjectTemplate.findOne({ _id: id, isActive: true }).lean();
    if (!template) throw new HttpError(404, 'Project template not found');
    return template;
}

async function create({ title, discipline, description, isActive = true }) {
    return ProjectTemplate.create({ title, discipline, description, isActive });
}

async function update(id, updates) {
    const template = await ProjectTemplate.findById(id);
    if (!template) throw new HttpError(404, 'Project template not found');

    ['title', 'discipline', 'description', 'isActive'].forEach((field) => {
        if (updates[field] !== undefined) template[field] = updates[field];
    });
    return template.save();
}

async function remove(id) {
    const deleted = await ProjectTemplate.findByIdAndDelete(id);
    if (!deleted) throw new HttpError(404, 'Project template not found');
    return deleted;
}

async function seedDefaults() {
    await ProjectTemplate.bulkWrite(
        DEFAULT_PROJECT_TEMPLATES.map((template) => ({
            updateOne: {
                filter: { title: template.title, discipline: template.discipline },
                update: { $setOnInsert: { ...template, isActive: true } },
                upsert: true,
            },
        })),
    );
}

module.exports = {
    DEFAULT_PROJECT_TEMPLATES,
    listAll,
    listActive,
    findActiveById,
    create,
    update,
    remove,
    seedDefaults,
};
