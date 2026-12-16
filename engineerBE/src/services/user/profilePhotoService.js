const { createHash, randomUUID } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const HttpError = require('../../utils/httpError');

const PROFILE_PHOTO_PATH = '/uploads/profile-photos/';
const IMAGE_TYPES = [
    { extension: 'jpg', matches: (buffer) => buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff },
    { extension: 'png', matches: (buffer) => buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
    { extension: 'webp', matches: (buffer) => (
        buffer.length >= 12
        && buffer.toString('ascii', 0, 4) === 'RIFF'
        && buffer.toString('ascii', 8, 12) === 'WEBP'
    ) },
];

function getImageType(imageBuffer) {
    if (!Buffer.isBuffer(imageBuffer)) {
        throw new HttpError(415, 'Choose a valid JPEG, PNG, or WebP image.');
    }
    const imageType = IMAGE_TYPES.find(({ matches }) => matches(imageBuffer));
    if (!imageType) throw new HttpError(415, 'Choose a valid JPEG, PNG, or WebP image.');
    return imageType;
}

function getUploadDirectory() {
    return process.env.PROFILE_PHOTO_UPLOAD_DIR
        ? path.resolve(process.env.PROFILE_PHOTO_UPLOAD_DIR)
        : path.resolve(__dirname, '../../../uploads/profile-photos');
}

async function removeLocalProfilePhoto(previousPhotoUrl) {
    if (typeof previousPhotoUrl !== 'string' || !previousPhotoUrl.startsWith(PROFILE_PHOTO_PATH)) return;
    const previousFilename = previousPhotoUrl.slice(PROFILE_PHOTO_PATH.length);
    if (!/^[a-f0-9]{16}-[a-f0-9-]{36}\.(?:jpg|png|webp)$/.test(previousFilename)) return;

    try {
        await fs.unlink(path.join(getUploadDirectory(), previousFilename));
    } catch (error) {
        if (error.code !== 'ENOENT') {
            console.error('Unable to remove the local profile photo:', error.message);
        }
    }
}

async function uploadLocally(imageBuffer, uid, imageType) {
    const directory = getUploadDirectory();
    const userKey = createHash('sha256').update(uid).digest('hex').slice(0, 16);
    const filename = `${userKey}-${randomUUID()}.${imageType.extension}`;
    const filePath = path.join(directory, filename);

    try {
        await fs.mkdir(directory, { recursive: true });
        await fs.writeFile(filePath, imageBuffer, { flag: 'wx', mode: 0o644 });
    } catch (error) {
        console.error('Local profile photo upload failed:', error.message);
        throw new HttpError(500, 'Unable to save the profile photo. Please try again.');
    }

    return `${PROFILE_PHOTO_PATH}${filename}`;
}

async function uploadProfilePhoto(imageBuffer, uid) {
    const imageType = getImageType(imageBuffer);
    return uploadLocally(imageBuffer, uid, imageType);
}

module.exports = { uploadProfilePhoto, removeLocalProfilePhoto };
