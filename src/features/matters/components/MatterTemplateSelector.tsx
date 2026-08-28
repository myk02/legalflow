import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, 
  Briefcase, 
  Home, 
  Users, 
  Building, 
  Gavel,
  ChevronRight 
} from "lucide-react";

interface MatterTemplateSelectorProps {
  onSelect: (templateId: string) => void;
  onSkip: () => void;
}

const iconMap: Record<string, any> = {
  Ambulance: Briefcase,
  FileText: FileText,
  Home: Home,
  Gavel: Gavel,
  Users: Users,
  Building: Building,
};

export function MatterTemplateSelector({ onSelect, onSkip }: MatterTemplateSelectorProps) {
  const templates = useQuery(api.matterTemplates.list, {});

  return (
    <div className="space-y-2">
      <div>
        <h2 className="text-2xl font-bold mb-2">Choose a Template</h2>
        <p className="text-muted-foreground">
          Start with a pre-configured template or create a blank matter
        </p>
      </div>

      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
        {templates?.map((template) => {
          const Icon = iconMap[template.icon || "Briefcase"] || Briefcase;
          
          return (
            <Card 
              key={template._id}
              className="hover:border-primary cursor-pointer transition-all hover:shadow-md"
              onClick={() => onSelect(template._id)}
            >
              <CardHeader>
                <div className="flex items-start gap-2">
                  <div 
                    className="rounded-lg p-2 flex-shrink-0"
                    style={{ backgroundColor: `${template.color}20` }}
                  >
                    <Icon 
                      className="h-6 w-6"
                      style={{ color: template.color }}
                    />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg">{template.name}</CardTitle>
                    <Badge variant="secondary" className="mt-1">
                      {template.practiceArea}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="mb-4">
                  {template.description}
                </CardDescription>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <span>{template.taskTemplates.length} tasks</span>
                    <span>{template.folderStructure.length} folders</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Used {template.usageCount} times</span>
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex justify-center pt-4">
        <Button variant="outline" onClick={onSkip}>
          Start with Blank Matter
        </Button>
      </div>
    </div>
  );
}
