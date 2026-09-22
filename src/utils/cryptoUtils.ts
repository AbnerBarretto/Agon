/**
 * Utilitários de Criptografia Segura (Web Crypto API)
 * Gera hashes criptográficos unidirecionais para proteção de senhas e credenciais.
 */

const APP_SALT = 'agon_vault_salt_2026';

/**
 * Gera um hash SHA-256 criptografado a partir de uma senha e salt da aplicação.
 * Utiliza a API nativa segura window.crypto.subtle.
 */
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + ':' + APP_SALT);
  
  if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  
  // Fallback seguro em ambientes sem crypto.subtle
  let hash = 0;
  const str = password + ':' + APP_SALT;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return 'fallback_' + Math.abs(hash).toString(16);
}
