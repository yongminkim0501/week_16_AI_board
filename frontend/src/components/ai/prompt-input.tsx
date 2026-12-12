"use client";

// Adapted from prompt-kit. Copyright (c) 2025 Julien Thibeaut. MIT.
// https://21st.dev/@ibelick/components/prompt-input/with-actions
// https://github.com/ibelick/prompt-kit/blob/main/components/prompt-kit/prompt-input.tsx
// Native textarea replaces optional shadcn/Radix wrappers; IME guards added.
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type RefObject,
} from "react";
import { cn } from "@/lib/utils";

type PromptInputContextValue = {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
  maxHeight: number;
  disabled: boolean;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
};

const PromptInputContext = createContext<PromptInputContextValue | null>(null);

type PromptInputProps = Omit<ComponentProps<"div">, "onSubmit"> & {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
  maxHeight?: number;
  disabled?: boolean;
};

export function PromptInput({
  value,
  onValueChange,
  onSubmit,
  maxHeight = 200,
  disabled = false,
  className,
  children,
  ...props
}: PromptInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  return (
    <PromptInputContext.Provider
      value={{
        value,
        onValueChange,
        onSubmit,
        maxHeight,
        disabled,
        textareaRef,
      }}
    >
      <div className={cn("ai-prompt-input", className)} {...props}>
        {children}
      </div>
    </PromptInputContext.Provider>
  );
}

export function PromptInputTextarea({
  className,
  onKeyDown,
  ...props
}: Omit<
  ComponentProps<"textarea">,
  "value" | "onChange" | "disabled" | "ref"
>) {
  const context = useContext(PromptInputContext);
  if (!context) {
    throw new Error("PromptInputTextarea must be inside PromptInput.");
  }
  const { value, onValueChange, maxHeight, onSubmit, disabled, textareaRef } =
    context;

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, maxHeight)}px`;
  }, [value, maxHeight, textareaRef]);

  return (
    <textarea
      {...props}
      ref={textareaRef}
      className={cn("ai-prompt-textarea", className)}
      value={value}
      disabled={disabled}
      rows={2}
      onChange={(event) => onValueChange(event.target.value)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (
          event.defaultPrevented ||
          event.nativeEvent.isComposing ||
          event.nativeEvent.keyCode === 229
        )
          return;
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          if (!disabled) onSubmit();
        }
      }}
    />
  );
}

export function PromptInputActions({
  className,
  ...props
}: ComponentProps<"div">) {
  return <div className={cn("ai-prompt-actions", className)} {...props} />;
}
