import CryptoJS from 'crypto-js';

/**
 * Encrypts a string using a master key.
 * In a real app, the master key should be derived from the user's master password.
 * For this demo, we'll use a simple key, but in production, this would be handled securely.
 */
export const encrypt = (text: string, key: string): string => {
  return CryptoJS.AES.encrypt(text, key).toString();
};

export const decrypt = (ciphertext: string, key: string): string => {
  try {
    const bytes = CryptoJS.AES.decrypt(ciphertext, key);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error('Decryption failed:', error);
    return '********';
  }
};
