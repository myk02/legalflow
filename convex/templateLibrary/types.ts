/**
 * Template library types shared across catalog modules.
 */

export type CatalogVariable = {
  name: string;
  label: string;
  type: string;
  required: boolean;
  defaultValue?: string;
};

export type CatalogTemplate = {
  name: string;
  description: string;
  category: string;
  practiceArea: string;
  icon: string;
  color: string;
  tags: string[];
  difficulty: string;
  estimatedMinutes: number;
  popularity: number;
  templateContent: string;
  variables: CatalogVariable[];
};

export const V = (
  name: string,
  label: string,
  type = "text",
  required = true,
  defaultValue?: string
): CatalogVariable => ({
  name,
  label,
  type,
  required,
  ...(defaultValue ? { defaultValue } : {}),
});
