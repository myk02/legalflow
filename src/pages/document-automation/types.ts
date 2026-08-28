import { Doc, Id } from "@convex/_generated/dataModel";

export type TemplateVariable = {
    name: string;
    label: string;
    type: string;
    required: boolean;
    defaultValue?: string;
    options?: string[];
};

export type TemplateFormState = {
    name: string;
    description?: string;
    category: string;
    practiceArea: string;
    templateContent: string;
    variables: TemplateVariable[];
};

export type ClauseFormState = {
    title: string;
    content: string;
    category: string;
    practiceArea: string;
    tags: string[];
    jurisdiction: string;
};

export type UploadingFile = {
    id: string;
    file: File;
    progress: number;
    matterId?: Id<"matters">;
    clientId?: Id<"clients">;
    tags: string[];
    uploaded: boolean;
};

export const TEMPLATE_CATEGORIES = [
    { value: "contract", label: "Contracts" },
    { value: "motion", label: "Court Motions" },
    { value: "pleading", label: "Pleadings" },
    { value: "letter", label: "Letters" },
    { value: "agreement", label: "Agreements" },
    { value: "compliance", label: "Compliance" },
];

export const VARIABLE_TYPES = ["text", "textarea", "date", "number", "select"];

export const defaultTemplateForm = (template?: Doc<"documentTemplates">): TemplateFormState => ({
    name: template?.name || "",
    description: template?.description || "",
    category: template?.category || TEMPLATE_CATEGORIES[0]?.value || "contract",
    practiceArea: template?.practiceArea || "General",
    templateContent: template?.templateContent || "",
    variables:
        template?.variables?.map((variable) => ({
            name: variable.name,
            label: variable.label,
            type: variable.type,
            required: variable.required,
            defaultValue: variable.defaultValue,
            options: variable.options,
        })) || [
            {
                name: "clientName",
                label: "Client Name",
                type: "text",
                required: true,
                defaultValue: "",
            },
        ],
});

export const defaultClauseForm = (): ClauseFormState => ({
    title: "",
    content: "",
    category: "general",
    practiceArea: "General",
    tags: [],
    jurisdiction: "Kenya",
});
