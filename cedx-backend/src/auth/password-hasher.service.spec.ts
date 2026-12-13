import { PasswordHasher } from './password-hasher.service.js';

describe('PasswordHasher', () => {
  const passwordHasher = new PasswordHasher();

  it('hashes passwords and verifies only the matching value', async () => {
    const encodedHash = await passwordHasher.hash('correct horse battery staple');

    expect(encodedHash.startsWith('scrypt$')).toBe(true);
    await expect(passwordHasher.verify('correct horse battery staple', encodedHash)).resolves.toBe(true);
    await expect(passwordHasher.verify('incorrect password', encodedHash)).resolves.toBe(false);
  });

  it('rejects malformed hashes', async () => {
    await expect(passwordHasher.verify('anything', 'not-a-hash')).resolves.toBe(false);
  });
});
