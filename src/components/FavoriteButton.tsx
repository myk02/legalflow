import { useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { useToast } from "@/hooks/use-toast";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface FavoriteButtonProps {
  itemType: "matter" | "client" | "document";
  itemId: string;
  itemTitle: string;
  variant?: "default" | "ghost" | "outline";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
}

export const FavoriteButton = ({
  itemType,
  itemId,
  itemTitle,
  variant = "ghost",
  size = "icon",
  className = "",
}: FavoriteButtonProps) => {
  const { toast } = useToast();
  const userPrefs = useQuery(api.userPreferences.get);
  const addFavorite = useMutation(api.userPreferences.addFavorite);
  const removeFavorite = useMutation(api.userPreferences.removeFavorite);
  const [isLoading, setIsLoading] = useState(false);

  // Check if this item is already favorited
  const isFavorited = userPrefs?.favorites?.some(
    (f) => f.itemType === itemType && f.itemId === itemId
  );

  const handleToggleFavorite = async () => {
    setIsLoading(true);
    try {
      if (isFavorited) {
        await removeFavorite({ itemType, itemId });
        toast({
          title: "Removed from favorites",
          description: `${itemTitle} has been removed from your favorites.`,
        });
      } else {
        await addFavorite({ itemType, itemId, itemTitle });
        toast({
          title: "Added to favorites",
          description: `${itemTitle} has been added to your favorites.`,
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update favorites. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <TooltipProvider delayDuration={0}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={variant}
            size={size}
            onClick={handleToggleFavorite}
            disabled={isLoading}
            className={className}
          >
            <Star
              className={`h-4 w-4 transition-all ${
                isFavorited ? "fill-yellow-500 text-yellow-500" : "text-muted-foreground"
              }`}
            />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{isFavorited ? "Remove from favorites" : "Add to favorites"}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
