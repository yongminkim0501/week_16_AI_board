"use client";

// Adapted from prompt-kit. Copyright (c) 2025 Julien Thibeaut. MIT.
// https://21st.dev/@ibelick/components/prompt-suggestion
// https://github.com/ibelick/prompt-kit/blob/main/components/prompt-kit/prompt-suggestion.tsx
// Existing shadcn Base UI Button; unused highlight mode is omitted.
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PromptSuggestion({
  children,
  variant = "outline",
  size = "lg",
  className,
  ...props
}: ComponentProps<typeof Button>) {
  return (
    <Button
      variant={variant}
      size={size}
      className={cn("ai-prompt-suggestion", className)}
      {...props}
    >
      {children}
    </Button>
  );
}
