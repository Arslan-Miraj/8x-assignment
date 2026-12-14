import { whatsappKey } from './whatsapp-key.js';

describe('whatsappKey', () => {
  it('treats a local 03 number and a +92 number as the same WhatsApp number', () => {
    expect(whatsappKey('03259854427')).toBe('923259854427');
    expect(whatsappKey('+92 325 9854427')).toBe('923259854427');
    expect(whatsappKey('0325-985-4427')).toBe(whatsappKey('+923259854427'));
  });
});
