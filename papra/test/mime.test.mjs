import { describe, it, expect } from 'vitest';
import { fileType, isGeneric } from '../src/lib/mime.js';

const bytes = (...b) => new Uint8Array(b).buffer;
const text = (s) => new TextEncoder().encode(s).buffer;

describe('a file\'s real type', () => {
  it('keeps a specific type the mail gives', () => {
    expect(fileType({ type: 'application/pdf', name: 'a.bin', data: text('hello') })).toBe('application/pdf');
    expect(fileType({ type: 'text/plain; charset=utf-8', name: 'a.pdf', data: text('%PDF-1.7') })).toBe('text/plain; charset=utf-8');
  });

  it('reads a generic type\'s content first', () => {
    expect(fileType({ type: 'application/octet-stream', name: 'Rechnung', data: text('%PDF-1.4\n...') })).toBe('application/pdf');
    expect(fileType({ type: 'application/octet-stream', name: 'scan.dat', data: text('\r\n%PDF-1.7') })).toBe('application/pdf');
    expect(fileType({ type: 'Application/Octet-Stream', name: 'x', data: bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0) })).toBe('image/png');
    expect(fileType({ type: '', name: 'x', data: bytes(0xff, 0xd8, 0xff, 0xe0) })).toBe('image/jpeg');
    expect(fileType({ type: 'binary/octet-stream', name: 'x', data: text('RIFF\0\0\0\0WEBPVP8 ') })).toBe('image/webp');
  });

  it('falls back to the file name, then to what was given', () => {
    expect(fileType({ type: 'application/octet-stream', name: 'Contract.DOCX', data: bytes(0x50, 0x4b, 3, 4) }))
      .toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    expect(fileType({ type: 'application/x-download', name: 'notes.txt', data: text('hello') })).toBe('text/plain');
    expect(fileType({ type: 'application/octet-stream', name: 'blob', data: text('hello') })).toBe('application/octet-stream');
    expect(fileType({ type: undefined, name: 'blob', data: undefined })).toBe('application/octet-stream');
  });

  it('knows the generic types', () => {
    expect(['', 'application/octet-stream', 'application/force-download; name="a.pdf"'].every(isGeneric)).toBe(true);
    expect(isGeneric('application/pdf')).toBe(false);
  });
});
