import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface QuickReplyButtonsProps {
  options: string[];
  onSelect: (option: string) => void;
  disabled?: boolean;
  className?: string;
}

export function QuickReplyButtons({
  options,
  onSelect,
  disabled = false,
  className,
}: QuickReplyButtonsProps) {
  if (!options || options.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {options.map((option, index) => (
        <Button
          key={index}
          variant="outline"
          size="sm"
          onClick={() => onSelect(option)}
          disabled={disabled}
          className="rounded-full text-xs transition-all duration-200"
          data-testid={`quick-reply-${index}`}
        >
          {option}
        </Button>
      ))}
    </div>
  );
}
