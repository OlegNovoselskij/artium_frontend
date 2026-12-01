import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

import { useStartDraft } from "../hooks";

interface GenerateButtonProps {
  materialId: number;
  label: string;
}

export function GenerateButton({ materialId, label }: GenerateButtonProps) {
  const start = useStartDraft(materialId);
  return (
    <Button
      disabled={start.isPending}
      onClick={() => {
        start.mutate();
      }}
    >
      <Sparkles aria-hidden="true" />
      {start.isPending ? "Sending request" : label}
    </Button>
  );
}
