/**
 * Utilitários de Mascaramento de Dados Sensíveis (Data Masking)
 * Protege a privacidade de usuários impedindo a exibição inadvertida de dados completos
 * em telas, modais, logs e compartilhamentos.
 */

export interface MaskEmailOptions {
  /**
   * Estilo do mascaramento:
   * - 'ellipsis': ab...to@gmail.com (estilo solicitado pelo usuário)
   * - 'asterisk': ab***to@gmail.com
   * - 'compact': ab***@gmail.com
   */
  style?: 'ellipsis' | 'asterisk' | 'compact';
  /** Quantidade de caracteres visíveis no início do nome de usuário */
  visibleStart?: number;
  /** Quantidade de caracteres visíveis no final do nome de usuário */
  visibleEnd?: number;
}

/**
 * Mascara um endereço de e-mail preservando a legibilidade básica sem expor o endereço real.
 * Exemplo de uso:
 * - "abnerbarretto@gmail.com" -> "ab...to@gmail.com" (estilo 'ellipsis')
 * - "usuario@dominio.com" -> "us***@dominio.com" (estilo 'compact')
 */
export function maskEmail(email: string | undefined | null, options: MaskEmailOptions = {}): string {
  if (!email || typeof email !== 'string') {
    return '***@***.***';
  }

  const cleanEmail = email.trim();
  const atIndex = cleanEmail.indexOf('@');
  if (atIndex <= 0) {
    return '***@***.***';
  }

  const user = cleanEmail.slice(0, atIndex);
  const domain = cleanEmail.slice(atIndex); // inclui o '@'

  const { style = 'ellipsis', visibleStart = 2, visibleEnd = 2 } = options;

  if (user.length <= 2) {
    return `${user[0] || '*'}***${domain}`;
  }

  if (style === 'compact') {
    const start = user.slice(0, Math.min(visibleStart, user.length - 1));
    return `${start}***${domain}`;
  }

  if (style === 'ellipsis') {
    if (user.length <= 4) {
      return `${user[0]}...${user[user.length - 1]}${domain}`;
    }
    const start = user.slice(0, visibleStart);
    const end = user.slice(-visibleEnd);
    return `${start}...${end}${domain}`;
  }

  // Estilo 'asterisk' padrão
  if (user.length <= 4) {
    return `${user[0]}***${user[user.length - 1]}${domain}`;
  }
  const start = user.slice(0, visibleStart);
  const end = user.slice(-visibleEnd);
  return `${start}***${end}${domain}`;
}

/**
 * Mascara qualquer texto confidencial deixando visíveis apenas os primeiros e últimos caracteres.
 */
export function maskSensitiveText(text: string | undefined | null, visibleStart = 2, visibleEnd = 2): string {
  if (!text) return '***';
  if (text.length <= visibleStart + visibleEnd) {
    return '***';
  }
  const start = text.slice(0, visibleStart);
  const end = text.slice(-visibleEnd);
  return `${start}...${end}`;
}
