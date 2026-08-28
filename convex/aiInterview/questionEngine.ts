import { v } from "convex/values";

// Question types
export type QuestionType = 
  | "text" 
  | "textarea" 
  | "date" 
  | "select" 
  | "multiselect" 
  | "boolean"
  | "number";

// Validation rule types
export interface ValidationRule {
  pattern?: string; // Regex pattern
  minLength?: number;
  maxLength?: number;
  min?: number; // For numbers/dates
  max?: number; // For numbers/dates
  custom?: (value: string) => string | null; // Returns error message if invalid
}

// Follow-up question configuration
export interface FollowUpQuestionConfig {
  condition: (answer: string) => boolean;
  questions: InterviewQuestionDefinition[];
}

// Interview question definition
export interface InterviewQuestionDefinition {
  id: string;
  key: string; // Maps to template variable
  label: string; // Plain English question
  type: QuestionType;
  required?: boolean;
  placeholder?: string;
  helpText?: string;
  options?: string[]; // For select/multiselect
  defaultValue?: string | string[] | number;
  validation?: ValidationRule;
  followUpQuestions?: FollowUpQuestionConfig[];
}

// Question group for batching questions (2-3 at a time)
export interface QuestionGroup {
  id: string;
  title?: string;
  description?: string;
  questions: InterviewQuestionDefinition[];
}

// Question sequencing strategy
export interface QuestionSequencingStrategy {
  // Group questions logically (e.g., by topic, by dependency)
  groupQuestions: (questions: InterviewQuestionDefinition[]) => QuestionGroup[];
  
  // Determine next question based on current state
  getNextQuestion: (
    groups: QuestionGroup[],
    currentGroupIndex: number,
    currentQuestionIndexInGroup: number,
    answers: Record<string, any>
  ) => {
    groupIndex: number;
    questionIndex: number;
    question: InterviewQuestionDefinition | null;
    isGroupComplete: boolean;
    isAllComplete: boolean;
  };
}

/**
 * Default question sequencing strategy that:
 * 1. Groups questions by logical categories (based on variable names or metadata)
 * 2. Presents 2-3 questions at a time
 * 3. Handles dependencies and conditional logic
 */
export const defaultSequencingStrategy: QuestionSequencingStrategy = {
  groupQuestions: (questions: InterviewQuestionDefinition[]): QuestionGroup[] => {
    // Define logical groups based on variable name patterns
    const groups: Record<string, InterviewQuestionDefinition[]> = {};
    
    questions.forEach(question => {
      // Try to infer group from variable name or use default
      let groupKey = "general";
      
      if (question.key.includes("_name") || question.key.includes("name")) {
        groupKey = "party_information";
      } else if (question.key.includes("date") || question.key.includes("time")) {
        groupKey = "dates_and_timing";
      } else if (question.key.includes("address") || question.key.includes("location")) {
        groupKey = "location_information";
      } else if (question.key.includes("amount") || question.key.includes("fee") || 
                 question.key.includes("payment") || question.key.includes("price")) {
        groupKey = "financial_terms";
      } else if (question.key.includes("term") || question.key.includes("duration")) {
        groupKey = "terms_and_conditions";
      }
      
      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(question);
    });
    
    // Convert to QuestionGroup array, limiting to 2-3 questions per group
    const questionGroups: QuestionGroup[] = [];
    
    Object.entries(groups).forEach(([groupTitle, groupQuestions]) => {
      // Split large groups into smaller chunks of 2-3 questions
      for (let i = 0; i < groupQuestions.length; i += 3) {
        const chunk = groupQuestions.slice(i, i + 3);
        questionGroups.push({
          id: `${groupTitle}-${Math.floor(i/3)}`,
          title: groupTitle.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()),
          questions: chunk
        });
      }
    });
    
    return questionGroups;
  },
  
  getNextQuestion: (
    groups: QuestionGroup[],
    currentGroupIndex: number,
    currentQuestionIndexInGroup: number,
    answers: Record<string, any>
  ): {
    groupIndex: number;
    questionIndex: number;
    question: InterviewQuestionDefinition | null;
    isGroupComplete: boolean;
    isAllComplete: boolean;
  } => {
    // If we've gone through all groups
    if (currentGroupIndex >= groups.length) {
      return {
        groupIndex: currentGroupIndex,
        questionIndex: currentQuestionIndexInGroup,
        question: null,
        isGroupComplete: true,
        isAllComplete: true
      };
    }
    
    const currentGroup = groups[currentGroupIndex];
    
    // If we've gone through all questions in current group
    if (currentQuestionIndexInGroup >= currentGroup.questions.length) {
      // Move to next group
      return {
        groupIndex: currentGroupIndex + 1,
        questionIndex: 0,
        question: null,
        isGroupComplete: true,
        isAllComplete: currentGroupIndex + 1 >= groups.length
      };
    }
    
    // Return current question
    const currentQuestion = currentGroup.questions[currentQuestionIndexInGroup];
    
    return {
      groupIndex: currentGroupIndex,
      questionIndex: currentQuestionIndexInGroup,
      question: currentQuestion,
      isGroupComplete: false,
      isAllComplete: false
    };
  }
};

/**
 * Convert template variables to interview questions with proper formatting
 */
export const templateVariablesToInterviewQuestions = (
  variables: any[] // Array of template variable objects
): InterviewQuestionDefinition[] => {
  return variables.map((variable: any) => {
    // Determine question type from template variable type
    let type: QuestionType = "text"; // default
    
    switch (variable.type) {
      case "date":
        type = "date";
        break;
      case "textarea":
        type = "textarea";
        break;
      case "select":
        type = "select";
        break;
      case "boolean":
        type = "boolean";
        break;
      case "number":
        type = "number";
        break;
      default:
        type = "text";
    }
    
    // Build validation rules
    const validation: ValidationRule = {};
    
    if (variable.minLength !== undefined) {
      validation.minLength = variable.minLength;
    }
    
    if (variable.maxLength !== undefined) {
      validation.maxLength = variable.maxLength;
    }
    
     // Add common validations based on type
     if (variable.key.toLowerCase().includes("email")) {
       validation.pattern = "^[^@]+@[^@]+\\.[^@]+$";
     }
     
     if (variable.key.toLowerCase().includes("phone")) {
       validation.pattern = "^[+]?[(]?[0-9]{3}[)]?[-\\s\\.]?[0-9]{3}[-\\s\\.]?[0-9]{4,6}$";
     }
    
    if (type === "number" || variable.key.toLowerCase().includes("amount") || 
        variable.key.toLowerCase().includes("fee") || variable.key.toLowerCase().includes("price")) {
      validation.min = 0;
    }
    
    return {
      id: variable.name || "",
      key: variable.name || "",
       label: variable.label || variable.name.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()) || "",
      type,
      required: variable.required || false,
      placeholder: variable.placeholder || `Enter ${variable.label || variable.name}`,
      helpText: variable.help_text || "",
      options: variable.options,
      defaultValue: variable.defaultValue,
      validation: Object.keys(validation).length > 0 ? validation : undefined
    };
  });
};

/**
 * Process follow-up logic based on answers
 */
export const processFollowUpQuestions = (
  baseQuestions: InterviewQuestionDefinition[],
  answers: Record<string, any>
): InterviewQuestionDefinition[] => {
  // Start with base questions
  let allQuestions = [...baseQuestions];
  
    baseQuestions.forEach(question => {
      const answer = answers[question.key];
      
      // If question has follow-up logic and we have an answer
      if (question.followUpQuestions && answer !== undefined && answer !== null) {
        question.followUpQuestions.forEach(followUp => {
          // Check if condition is met
          if (followUp.condition(String(answer))) {
            // Add follow-up questions
            allQuestions = [...allQuestions, ...followUp.questions];
          }
        });
      }
    });
    
    return allQuestions;
};

/**
 * Validate an answer against question validation rules
 */
export const validateAnswer = (
  question: InterviewQuestionDefinition,
  answer: string | null | undefined
): { isValid: boolean; errorMessage?: string } => {
  // If not required and empty, it's valid
  if (!question.required && (!answer || answer.trim() === "")) {
    return { isValid: true };
  }
  
  // If required and empty, it's invalid
  if (question.required && (!answer || answer.trim() === "")) {
    return { 
      isValid: false, 
      errorMessage: `${question.label} is required` 
    };
  }
  
  // If we have no validation rules, it's valid
  if (!question.validation) {
    return { isValid: true };
  }
  
  const validation = question.validation;
  const value = answer || "";
  
  // Check pattern
  if (validation.pattern) {
    const regex = new RegExp(validation.pattern);
    if (!regex.test(value)) {
      return { 
        isValid: false, 
        errorMessage: `Please enter a valid ${question.label.toLowerCase()}` 
      };
    }
  }
  
  // Check minLength
  if (validation.minLength !== undefined && value.length < validation.minLength) {
    return { 
      isValid: false, 
      errorMessage: `${question.label} must be at least ${validation.minLength} characters` 
    };
  }
  
  // Check maxLength
  if (validation.maxLength !== undefined && value.length > validation.maxLength) {
    return { 
      isValid: false, 
      errorMessage: `${question.label} must be no more than ${validation.maxLength} characters` 
    };
  }
  
  // Check min value (for numbers)
  if (validation.min !== undefined && !isNaN(Number(value)) && Number(value) < validation.min) {
    return { 
      isValid: false, 
      errorMessage: `${question.label} must be at least ${validation.min}` 
    };
  }
  
  // Check max value (for numbers)
  if (validation.max !== undefined && !isNaN(Number(value)) && Number(value) > validation.max) {
    return { 
      isValid: false, 
      errorMessage: `${question.label} must be no more than ${validation.max}` 
    };
  }
  
  // Check custom validation
  if (validation.custom) {
    const customError = validation.custom(value);
    if (customError !== null) {
      return { 
        isValid: false, 
        errorMessage: customError 
      };
    }
  }
  
  return { isValid: true };
};
