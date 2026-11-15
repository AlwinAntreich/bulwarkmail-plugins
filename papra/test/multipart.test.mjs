import { describe, it, expect } from 'vitest';
import { buildMultipart } from '../src/lib/multipart.js';

const text = (bytes) => new TextDecoder().decode(bytes);

describe('multipart bodies', () => {
  it('keeps a file\'s name and type inside their header lines', () => {
    const { body, contentType } = buildMultipart([
      ['file', { filename: 'a"b\r\nX-Evil: 1.pdf', type: 'application/pdf\r\nX-Evil: 1', data: new Uint8Array([37, 80]) }],
    ], 'BOUNDARY');
    expect(contentType).toBe('multipart/form-data; boundary=BOUNDARY');
    expect(text(body)).toBe(
      '--BOUNDARY\r\nContent-Disposition: form-data; name="file"; filename="a\\"b X-Evil: 1.pdf"\r\n'
      + 'Content-Type: application/pdf X-Evil: 1\r\n\r\n%P\r\n--BOUNDARY--\r\n',
    );
  });
});
