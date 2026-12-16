const path = require('node:path');

const INSURANCE_DOCUMENT_FIELDS = new Set([
    'personalInsuranceDocument',
    'professionalInsuranceDocument',
]);
const INSURANCE_DOCUMENT_MIME_TYPES = new Set([
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
]);
const INPUT_DOCUMENT_EXTENSIONS = new Set([
    '.pdf', '.doc', '.docx', '.odt', '.rtf', '.txt', '.log', '.json', '.xml', '.yaml', '.yml',
    '.csv', '.xls', '.xlsx', '.ppt', '.pptx',
    '.dwg', '.dxf', '.dwt', '.dws', '.dgn', '.step', '.stp', '.iges', '.igs', '.stl', '.obj', '.3mf',
    '.sat', '.sab', '.ipt', '.iam', '.idw', '.ipn', '.rvt', '.rfa', '.ifc', '.nwd', '.nwc',
    '.3dm', '.skp', '.prt', '.asm', '.sldprt', '.sldasm', '.slddrw', '.catpart', '.catproduct',
    '.catdrawing', '.jt', '.x_t', '.x_b', '.3dxml', '.f3d', '.f3z', '.par', '.dft', '.slddrt',
    '.eprt', '.easm', '.edrw', '.neu', '.xas', '.xpr', '.bip', '.ksp',
    '.pcbdoc', '.schdoc', '.brd', '.sch', '.kicad_pcb', '.kicad_sch', '.gbr', '.ger', '.gbl', '.gto',
    '.gtl', '.gko', '.cas', '.msh', '.inp', '.cae', '.odb', '.op2', '.bdf', '.nas', '.unv', '.cdb',
    '.las', '.laz', '.e57', '.pcd', '.pts', '.xyz', '.ply', '.dae', '.gltf', '.glb', '.3ds', '.fbx',
    '.blend', '.wrl', '.vrml', '.ai', '.psd', '.psb', '.png', '.gif', '.jpg', '.jpeg', '.webp',
    '.tif', '.tiff', '.bmp', '.svg', '.zip',
]);

function getProjectDocumentUploadError(file) {
    if (INSURANCE_DOCUMENT_FIELDS.has(file.fieldname)) {
        return INSURANCE_DOCUMENT_MIME_TYPES.has(file.mimetype)
            ? ''
            : 'Insurance documents must be PDF, JPEG, PNG, or WebP files.';
    }

    const extension = path.extname(file.originalname || '').toLowerCase();
    if (file.fieldname === 'inputDocuments' && INPUT_DOCUMENT_EXTENSIONS.has(extension)) return '';
    return 'Input files must use a supported document, CAD, engineering, design, or image format.';
}

module.exports = { getProjectDocumentUploadError };
