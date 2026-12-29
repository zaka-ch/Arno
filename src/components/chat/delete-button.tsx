import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

interface DeleteButtonProps {
  label: string;
  onClick: () => void;
}

export function DeleteButton({ label, onClick }: DeleteButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      className="text-muted-foreground hover:text-foreground"
      onClick={onClick}
    >
      <Trash2 />
    </Button>
  );
}
