"use client";

import { SendHorizonal } from "lucide-react";
import * as React from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";

export const Composer = React.forwardRef<
  HTMLTextAreaElement,
  {
    onSend: (value: string) => void;
    disabled?: boolean;
    placeholder?: string;
  }
>(({ onSend, disabled, placeholder }, ref) => {
  const [value, setValue] = React.useState("");
  const localRef = React.useRef<HTMLTextAreaElement>(null);
  React.useImperativeHandle(ref, () => localRef.current as HTMLTextAreaElement);

  const resize = () => {
    const el = localRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
    requestAnimationFrame(resize);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="flex items-end gap-2 border-t border-border p-3"
    >
      <Textarea
        ref={localRef}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          resize();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            submit();
          }
        }}
        rows={1}
        placeholder={placeholder ?? "Ask a question about your documents..."}
        aria-label="Chat message"
        className="min-h-11 max-h-40"
      />
      <Button type="submit" size="icon" aria-label="Send message" disabled={disabled || !value.trim()}>
        <SendHorizonal className="h-4 w-4" />
      </Button>
    </form>
  );
});
Composer.displayName = "Composer";
