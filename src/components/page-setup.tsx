import { Settings2 } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BORDER_COLORS,
  BORDERS,
  FONT_GROUPS,
  FONTS,
  MARGINS,
  PAPERS,
  isOption,
  type PageSettings,
} from "@/lib/formatting";
import { cn } from "@/lib/utils";

const paperFill: Record<PageSettings["paper"], string> = {
  white: "var(--card)",
  cream: "var(--paper-cream)",
  mist: "var(--paper-mist)",
  blush: "var(--paper-blush)",
};

const borderFill: Record<PageSettings["borderColor"], string> = {
  ink: "var(--foreground)",
  gray: "var(--ink-gray)",
  blue: "var(--ink-blue)",
  green: "var(--ink-green)",
  red: "var(--ink-red)",
  gold: "var(--ink-gold)",
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {label}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Choice({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-md border px-2.5 py-1 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
        active
          ? "border-primary bg-accent font-medium text-accent-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}

function Swatch({
  label,
  fill,
  active,
  onClick,
}: {
  label: string;
  fill: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={onClick}
      style={{ backgroundColor: fill }}
      className={cn(
        "size-7 cursor-pointer rounded-full border transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
        active && "ring-2 ring-primary ring-offset-2 ring-offset-popover",
      )}
    />
  );
}

/** Margins, document font, paper and page border for the whole document. */
export function PageSetup({
  value,
  onChange,
}: {
  value: PageSettings;
  onChange: (change: Partial<PageSettings>) => void;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <Settings2 aria-hidden="true" />
          <span className="hidden sm:inline">Page setup</span>
          <span className="sr-only sm:hidden">Page setup</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-5">
        <Field label="Margins">
          {MARGINS.map((option) => (
            <Choice
              key={option.key}
              label={option.label}
              active={value.margin === option.key}
              onClick={() => onChange({ margin: option.key })}
            />
          ))}
        </Field>

        <div>
          <p
            id="page-font-label"
            className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
          >
            Document font
          </p>
          <Select
            value={value.font}
            onValueChange={(next) => {
              if (isOption(FONTS, next)) onChange({ font: next });
            }}
          >
            <SelectTrigger aria-labelledby="page-font-label" className="mt-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FONT_GROUPS.map((group) => (
                <SelectGroup key={group}>
                  <SelectLabel className="text-xs text-muted-foreground">{group}</SelectLabel>
                  {FONTS.filter((font) => font.group === group).map((font) => (
                    <SelectItem key={font.key} value={font.key}>
                      <span data-font={font.key}>{font.label}</span>
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Field label="Paper">
          {PAPERS.map((option) => (
            <Swatch
              key={option.key}
              label={`${option.label} paper`}
              fill={paperFill[option.key]}
              active={value.paper === option.key}
              onClick={() => onChange({ paper: option.key })}
            />
          ))}
        </Field>

        <Field label="Page border">
          {BORDERS.map((option) => (
            <Choice
              key={option.key}
              label={option.label}
              active={value.border === option.key}
              onClick={() => onChange({ border: option.key })}
            />
          ))}
        </Field>

        {value.border !== "plain" && (
          <Field label="Border color">
            {BORDER_COLORS.map((option) => (
              <Swatch
                key={option.key}
                label={`${option.label} border`}
                fill={borderFill[option.key]}
                active={value.borderColor === option.key}
                onClick={() => onChange({ borderColor: option.key })}
              />
            ))}
          </Field>
        )}
      </PopoverContent>
    </Popover>
  );
}
