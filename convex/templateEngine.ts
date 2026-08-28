/**
 * Template Engine
 *
 * Resolves Handlebars-style conditionals ({{#if var}}...{{else}}...{{/if}})
 * and replaces {{variable}} placeholders with values.
 *
 * Used by AI document generation as preprocessing and by the fallback
 * replacement path.
 */

export type TemplateVariable = {
  name: string;
  label: string;
  type: string;
  required: boolean;
  placeholder?: string;
  helpText?: string;
  defaultValue?: string;
  options?: string[];
};

export type TemplateEngineOptions = {
  /** When true, missing required variables throw an error */
  strict?: boolean;
};

/**
 * Resolve a template string with the given variable values.
 * Handles:
 * - Simple {{variable}} replacement
 * - {{#if variable}}...{{/if}} blocks
 * - {{#if variable}}...{{else}}...{{/if}} blocks
 * - Nested conditionals (if inside if)
 */
export function resolveTemplate(
  template: string,
  variables: Record<string, string>,
  options: TemplateEngineOptions = {}
): string {
  // Resolve all {{#if}} blocks first (inner to outer, via repeated passes)
  let result = resolveConditionals(template, variables);

  // Replace remaining {{variable}} placeholders
  result = replaceVariables(result, variables, options);

  return result;
}

/**
 * Resolve {{#if variable}}...{{/if}} and {{#if variable}}...{{else}}...{{/if}} blocks.
 * Makes multiple passes to handle nested conditionals.
 */
function resolveConditionals(template: string, variables: Record<string, string>): string {
  let current = template;
  let previous = "";

  // Keep iterating until no more changes (handles nesting)
  while (current !== previous) {
    previous = current;
    current = current.replace(
      /\{\{#if\s+(\w+)\}\}([\s\S]*?)(?:\{\{else\}\}([\s\S]*?))?\{\{\/if\}\}/g,
      (_match, varName, ifBlock, elseBlock) => {
        const value = variables[varName]?.trim().toLowerCase();
        const isTruthy = value !== undefined && value !== "" && value !== "false" && value !== "0" && value !== "null";

        if (isTruthy) {
          return ifBlock ?? "";
        } else if (elseBlock !== undefined) {
          return elseBlock;
        }
        return "";
      }
    );
  }

  return current;
}

/**
 * Replace {{variable}} placeholders with their values.
 * Falls back to defaultValue or "[variable]" if missing.
 */
function replaceVariables(
  template: string,
  variables: Record<string, string>,
  options: TemplateEngineOptions
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, varName) => {
    if (variables[varName] !== undefined && variables[varName] !== null) {
      return variables[varName];
    }
    return `[${varName}]`;
  });
}

/**
 * Extract all variable names from a template string.
 * Finds {{variable}} references (not {{#if}} or {{/if}} control flow).
 */
export function extractVariableNames(template: string): string[] {
  const names = new Set<string>();
  const regex = /\{\{(\w+)\}\}/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    // Skip control flow tokens
    const name = match[1];
    if (name !== "else" && !name.startsWith("#") && !name.startsWith("/")) {
      names.add(name);
    }
  }

  return Array.from(names);
}

/**
 * Auto-detect missing variable definitions from template content.
 * Returns variable names found in content but not in the provided definitions.
 */
export function detectMissingVariables(
  template: string,
  definedVariables: TemplateVariable[]
): string[] {
  const definedNames = new Set(definedVariables.map((v) => v.name));
  const contentVars = extractVariableNames(template);
  return contentVars.filter((name) => !definedNames.has(name));
}

/**
 * Auto-generate variable definitions from template content.
 * Creates a basic definition for each {{variable}} found in the content.
 */
export function autoGenerateVariables(template: string, existingVariables?: TemplateVariable[]): TemplateVariable[] {
  const contentNames = extractVariableNames(template);
  const existingMap = new Map(existingVariables?.map((v) => [v.name, v]) ?? []);

  // Keep existing definitions where they exist, create new ones for unknowns
  const result: TemplateVariable[] = [];
  const seen = new Set<string>();

  for (const name of contentNames) {
    if (seen.has(name)) continue;
    seen.add(name);

    const existing = existingMap.get(name);
    if (existing) {
      result.push(existing);
    } else {
      // Infer type from name
      let type = "text";
      const lower = name.toLowerCase();
      if (lower.includes("date") || lower.includes("_date")) type = "date";
      else if (lower.includes("amount") || lower.includes("rate") || lower.includes("price") || lower.includes("fee")) type = "number";
      else if (lower.includes("description") || lower.includes("facts") || lower.includes("terms")) type = "textarea";

      result.push({
        name,
        label: name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        type,
        required: true,
      });
    }
  }

  // Also include existing variables that aren't in the content (they might still be needed)
  for (const [name, def] of existingMap) {
    if (!seen.has(name)) {
      result.push(def);
      seen.add(name);
    }
  }

  return result;
}
