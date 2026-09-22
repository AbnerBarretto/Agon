/**
 * Utilitário de Mascaramento de Dados Sensíveis para o Backend
 */
export function maskEmail(email: string | null | undefined): string {
  if (!email || typeof email !== 'string') return '***@***.***';
  const clean = email.trim();
  const atIdx = clean.indexOf('@');
  if (atIdx <= 0) return '***@***.***';

  const user = clean.slice(0, atIdx);
  const domain = clean.slice(atIdx);

  if (user.length <= 2) {
    return `${user[0] || '*'}***${domain}`;
  }
  if (user.length <= 4) {
    return `${user[0]}...${user[user.length - 1]}${domain}`;
  }
  return `${user.slice(0, 2)}...${user.slice(-2)}${domain}`;
}
