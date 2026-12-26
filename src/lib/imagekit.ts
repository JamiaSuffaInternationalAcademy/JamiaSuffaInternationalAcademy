const IMAGEKIT_UPLOAD_URL = 'https://upload.imagekit.io/api/v1/files/upload';
const IMAGEKIT_API_URL = 'https://api.imagekit.io/v1/files';

export type ImageKitFile = {
  fileId: string;
  name: string;
  url: string;
  fileType?: string;
  size?: number;
  createdAt?: string;
};

function getImageKitPrivateKey() {
  const key = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!key) throw new Error('ImageKit private key is not configured on the server.');
  return key;
}

function authHeader() {
  return `Basic ${Buffer.from(`${getImageKitPrivateKey()}:`).toString('base64')}`;
}

export async function uploadImageKitFile(file: File, fileName: string) {
  const form = new FormData();
  form.append('file', file);
  form.append('fileName', fileName);
  form.append('folder', '/jamia-suffa/admin');
  form.append('useUniqueFileName', 'true');
  const response = await fetch(IMAGEKIT_UPLOAD_URL, { method: 'POST', headers: { Authorization: authHeader() }, body: form });
  if (!response.ok) throw new Error('ImageKit upload failed.');
  return await response.json() as { url: string; fileId: string; name: string; thumbnailUrl?: string; size?: number; fileType?: string };
}

export async function deleteImageKitFile(fileId: string) {
  const response = await fetch(`${IMAGEKIT_API_URL}/${encodeURIComponent(fileId)}`, { method: 'DELETE', headers: { Authorization: authHeader() } });
  if (!response.ok && response.status !== 404) throw new Error('ImageKit deletion failed.');
}

export async function listImageKitFiles(): Promise<ImageKitFile[]> {
  const files: ImageKitFile[] = [];
  const pageSize = 1000;
  let skip = 0;

  while (true) {
    const response = await fetch(`${IMAGEKIT_API_URL}?limit=${pageSize}&skip=${skip}`, {
      headers: { Authorization: authHeader() },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`ImageKit files could not be listed (${response.status}).`);
    const page = await response.json() as ImageKitFile[];
    files.push(...page);
    if (page.length < pageSize) return files;
    skip += page.length;
  }
}
