export type TemplateContext = Record<string, string>;
export type TemplateResolver = (key: string, format?: string) => string | undefined;

/**
 * Replaces `{{name}}` and `{{name:format}}` placeholders.
 * A resolver can handle dynamic tags such as `date:YYYY` or `monday:MM-DD`.
 */
export function renderTemplate(
  template: string,
  context: TemplateContext,
  resolver?: TemplateResolver
): string {
  return template.replace(/\{\{\s*([\w.-]+)(?::([^}]+))?\s*\}\}/g, (_match, key: string, format?: string) => {
    const resolved = resolver?.(key, format?.trim());
    if (resolved !== undefined) return resolved;
    return context[key] ?? "";
  });
}
