import { FileUp } from "lucide-react";
import { useRef } from "react";

import { Button, type ButtonProps } from "@/components/ui/button";
import { IMPORT_ACCEPT } from "@/lib/import";

export function ImportButton({
  onFile,
  disabled,
  variant = "outline",
  className,
}: {
  onFile: (file: File) => void;
  disabled?: boolean;
  variant?: ButtonProps["variant"];
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={IMPORT_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-label="File to import"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
      <Button
        type="button"
        variant={variant}
        className={className}
        disabled={disabled}
        title="Import a .docx, .md or .txt file"
        onClick={() => input.current?.click()}
      >
        <FileUp aria-hidden="true" />
        Import file
      </Button>
    </>
  );
}
