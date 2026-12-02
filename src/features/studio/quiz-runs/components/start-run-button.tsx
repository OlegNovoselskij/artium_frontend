import { Bot } from "lucide-react";

import { Button } from "@/components/ui/button";

import { useStartRun } from "../hooks";

interface StartRunButtonProps {
  materialId: number;
  label: string;
  disabled?: boolean;
}

export function StartRunButton({ materialId, label, disabled = false }: StartRunButtonProps) {
  const start = useStartRun(materialId);
  return (
    <Button
      disabled={disabled || start.isPending}
      onClick={() => {
        start.mutate();
      }}
    >
      <Bot aria-hidden="true" />
      {start.isPending ? "Sending request" : label}
    </Button>
  );
}
