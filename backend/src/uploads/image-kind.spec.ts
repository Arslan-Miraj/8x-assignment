import { imageExtension } from './image-kind.js';

describe('imageExtension', () => {
  it('recognizes jpeg, png, gif, and webp', () => {
    expect(imageExtension(Buffer.from([0xff, 0xd8, 0xff, 0x00]))).toBe('jpg');
    expect(imageExtension(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]))).toBe('png');
    expect(imageExtension(Buffer.from('GIF89a', 'ascii'))).toBe('gif');
    const webp = Buffer.alloc(12);
    webp.write('RIFF', 0, 'ascii');
    webp.write('WEBP', 8, 'ascii');
    expect(imageExtension(webp)).toBe('webp');
  });

  it('rejects a file that is not an image', () => {
    expect(imageExtension(Buffer.from('hello'))).toBeNull();
  });
});
