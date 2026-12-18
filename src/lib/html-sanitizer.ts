/**
 * Sanitizes untrusted inbound HTML email bodies before rendering in the admin mail reader.
 * Strips executable/embedding elements, inline event handlers, CSS expressions, and unsafe URI schemes.
 */
export function sanitizeEmailHtml(rawHtml: string): string {
  if (typeof rawHtml !== 'string' || !rawHtml.trim()) {
    return '';
  }

  let cleaned = rawHtml;

  // 1. Remove dangerous container blocks and their inner contents completely
  const blockedBlockTags = [
    'script',
    'style',
    'iframe',
    'frame',
    'frameset',
    'object',
    'embed',
    'applet',
    'svg',
    'math',
    'noscript',
    'template',
    'video',
    'audio',
  ];
  for (const tag of blockedBlockTags) {
    const pairRegex = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi');
    cleaned = cleaned.replace(pairRegex, '');
    const selfRegex = new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi');
    cleaned = cleaned.replace(selfRegex, '');
  }

  // 2. Remove dangerous standalone tags (meta, link, base, form, input, button, textarea, select, details, source, marquee, body)
  cleaned = cleaned.replace(
    /<\/?(?:meta|link|base|form|input|button|textarea|select|details|summary|source|track|marquee|body)\b[^>]*>/gi,
    ''
  );

  // 3. Remove HTML comments (can conceal conditional/parser quirks)
  cleaned = cleaned.replace(/<!--[\s\S]*?-->/g, '');

  // 4. Strip inline event handler attributes (on*) even when slash-delimited (<img/onerror=...>) and srcdoc
  cleaned = cleaned.replace(/([\s/"'])on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '$1');
  cleaned = cleaned.replace(/([\s/"'])srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '$1');

  // 5. Neutralize javascript:, vbscript:, and non-image data: URIs (including entity-encoded schemes) inside href/src/action/xlink:href
  const decodeNumericEntities = (input: string) =>
    input
      .replace(/&#x([0-9a-f]+);?/gi, (_m, hex) => {
        const code = parseInt(hex, 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : '';
      })
      .replace(/&#(\d+);?/g, (_m, dec) => {
        const code = parseInt(dec, 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : '';
      });

  cleaned = cleaned.replace(
    /\b(href|src|action|formaction|xlink:href)\s*=\s*(["'])\s*([\s\S]*?)\2/gi,
    (_full, attr: string, quote: string, val: string) => {
      const normalized = decodeNumericEntities(val).replace(/[\u0000-\u0020]+/g, '').toLowerCase();
      if (
        normalized.startsWith('javascript:') ||
        normalized.startsWith('vbscript:') ||
        (normalized.startsWith('data:') && !/^data:image\/(?:png|jpeg|jpg|gif|webp);base64,/i.test(normalized))
      ) {
        return `${attr}=${quote}#${quote}`;
      }
      return `${attr}=${quote}${val}${quote}`;
    }
  );

  // 6. Remove unquoted href/src attributes containing dangerous schemes
  cleaned = cleaned.replace(
    /\b(href|src)\s*=\s*(?:javascript|vbscript|data):[^\s>]+/gi,
    '$1="#"'
  );

  // 7. Strip CSS url(...) and expression(...) from inline style attributes
  cleaned = cleaned.replace(
    /\bstyle\s*=\s*(["'])([\s\S]*?)\1/gi,
    (_full, quote: string, styleVal: string) => {
      const safeStyle = styleVal
        .replace(/expression\s*\([^)]*\)/gi, '')
        .replace(/url\s*\([^)]*\)/gi, '')
        .replace(/-moz-binding\s*:[^;]+;?/gi, '');
      return `style=${quote}${safeStyle}${quote}`;
    }
  );

  return cleaned;
}
