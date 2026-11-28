// A file's real type when the mail says only "some bytes". Many senders
// (invoicing systems, some mail clients) label a PDF application/octet-stream;
// Papra keeps the type it is given, and then can neither show nor read the
// document. The content decides first, the file name second.

/** Types that say nothing about the content. */
const GENERIC = new Set([
  '', 'application/octet-stream', 'binary/octet-stream', 'application/binary',
  'application/download', 'application/x-download', 'application/force-download', 'application/unknown',
]);

/** Leading bytes of the formats Papra shows or reads. */
const SIGNATURES = [
  ['application/pdf', [0x25, 0x50, 0x44, 0x46, 0x2d]], // %PDF-
  ['image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  ['image/jpeg', [0xff, 0xd8, 0xff]],
  ['image/gif', [0x47, 0x49, 0x46, 0x38]], // GIF8
  ['image/tiff', [0x49, 0x49, 0x2a, 0x00]],
  ['image/tiff', [0x4d, 0x4d, 0x00, 0x2a]],
];

const BY_EXTENSION = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  heic: 'image/heic',
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  eml: 'message/rfc822',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  odt: 'application/vnd.oasis.opendocument.text',
  ods: 'application/vnd.oasis.opendocument.spreadsheet',
};

function bytesOf(data) {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  return new Uint8Array(0);
}

/** True for a type that says nothing about the content. */
export function isGeneric(type) {
  return GENERIC.has(String(type || '').split(';')[0].trim().toLowerCase());
}

function sniff(data) {
  const head = bytesOf(data).subarray(0, 1024);
  for (const [type, sig] of SIGNATURES) {
    if (sig.every((b, i) => head[i] === b)) return type;
  }
  if (head.length >= 12 && String.fromCharCode(...head.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...head.subarray(8, 12)) === 'WEBP') return 'image/webp';
  // PDF readers accept the header anywhere in the first 1024 bytes.
  if (String.fromCharCode(...head).includes('%PDF-')) return 'application/pdf';
  return null;
}

/**
 * The type to give Papra: the given one unless it is generic, else the
 * content's (PDF and common images), else the file name's, else the given one.
 */
export function fileType({ type, name, data }) {
  if (!isGeneric(type)) return type;
  const ext = /\.([a-z0-9]+)$/i.exec(String(name || ''))?.[1]?.toLowerCase();
  return sniff(data) || (ext && BY_EXTENSION[ext]) || type || 'application/octet-stream';
}
