
import { useState, KeyboardEvent } from "react";
import { X, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PracticeAreasInputProps {
    value: string[];
    onChange: (areas: string[]) => void;
    disabled?: boolean;
}

export const PracticeAreasInput = ({ value = [], onChange, disabled }: PracticeAreasInputProps) => {
    const [inputValue, setInputValue] = useState("");

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" && inputValue.trim()) {
            e.preventDefault();
            addArea();
        }
    };

    const addArea = () => {
        const trimmed = inputValue.trim();
        if (trimmed && !value.includes(trimmed)) {
            onChange([...value, trimmed]);
            setInputValue("");
        }
    };

    const removeArea = (areaToRemove: string) => {
        onChange(value.filter((area) => area !== areaToRemove));
    };

    return (
        <div className="space-y-3">
            <div className="flex gap-3">
                <Input
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Add a practice area (e.g., Family Law)"
                    disabled={disabled}
                    className="flex-1"
                />
                <Button
                    type="button"
                    variant="secondary"
                    onClick={addArea}
                    disabled={!inputValue.trim() || disabled}
                >
                    <Plus className="h-4 w-4" />
                </Button>
            </div>

            <div className="flex flex-wrap gap-3 min-h-[40px]">
                {value.length === 0 && (
                    <p className="text-sm text-muted-foreground py-2 italic">
                        No practice areas defined. Add some above.
                    </p>
                )}
                {value.map((area) => (
                    <Badge key={area} variant="secondary" className="pl-2 pr-1 py-1 gap-1 text-sm font-normal">
                        {area}
                        <button
                            type="button"
                            onClick={() => removeArea(area)}
                            disabled={disabled}
                            className="hover:bg-destructive/10 hover:text-destructive rounded-full p-0.5 transition-colors"
                        >
                            <X className="h-3 w-3" />
                            <span className="sr-only">Remove {area}</span>
                        </button>
                    </Badge>
                ))}
            </div>
        </div>
    );
};
