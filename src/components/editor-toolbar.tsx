import { useEditorState, type Editor } from "@tiptap/react";
import {
  Baseline,
  Bold,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FONT_GROUPS, FONTS, HIGHLIGHTS, TEXT_COLORS, isOption } from "@/lib/formatting";
import { applyTextLook, readTextLook } from "@/lib/text-look";
import { cn } from "@/lib/utils";

const DOCUMENT_FONT = "document";

function ToolButton({
  icon: Icon,
  label,
  active = false,
  disabled = false,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
      // Keep the text selection while clicking a toolbar button.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-40",
        active && "bg-accent text-accent-foreground",
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
}

/** A toolbar button that opens a small palette of colours. */
function PaletteButton({
  icon: Icon,
  label,
  clearLabel,
  options,
  fill,
  value,
  onPick,
}: {
  icon: LucideIcon;
  label: string;
  clearLabel: string;
  options: readonly { key: string; label: string }[];
  fill: (key: string) => string;
  value: string | null;
  /** Applies the choice and puts the cursor back in the document. */
  onPick: (key: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const picked = useRef(false);
  const pick = (key: string | null) => {
    picked.current = true;
    onPick(key);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          title={label}
          className={cn(
            "inline-flex size-8 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden",
            value && "bg-accent text-accent-foreground",
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="h-0.5 w-4 rounded-full"
            style={{ backgroundColor: value ? fill(value) : "transparent" }}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-auto p-3"
        onCloseAutoFocus={(event) => {
          // After a choice the cursor is already back in the document; leave it there.
          if (picked.current) event.preventDefault();
          picked.current = false;
        }}
      >
        <div role="group" aria-label={label} className="flex items-center gap-1.5">
          {options.map((option) => (
            <button
              key={option.key}
              type="button"
              aria-label={option.label}
              title={option.label}
              aria-pressed={value === option.key}
              onClick={() => pick(option.key)}
              style={{ backgroundColor: fill(option.key) }}
              className={cn(
                "size-6 cursor-pointer rounded-full border focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                value === option.key && "ring-2 ring-primary ring-offset-2 ring-offset-popover",
              )}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => pick(null)}
          className="mt-3 w-full cursor-pointer rounded-md px-2 py-1 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
        >
          {clearLabel}
        </button>
      </PopoverContent>
    </Popover>
  );
}

const Divider = () => <span className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden="true" />;

export function EditorToolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      paragraph: e.isActive("paragraph"),
      h1: e.isActive("heading", { level: 1 }),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bulletList: e.isActive("bulletList"),
      orderedList: e.isActive("orderedList"),
      blockquote: e.isActive("blockquote"),
      look: readTextLook(e),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="flex items-center gap-0.5 overflow-x-auto px-3 py-1.5"
    >
      <ToolButton
        icon={Undo2}
        label="Undo"
        disabled={!state.canUndo}
        onClick={() => chain().undo().run()}
      />
      <ToolButton
        icon={Redo2}
        label="Redo"
        disabled={!state.canRedo}
        onClick={() => chain().redo().run()}
      />
      <Divider />
      <Select
        value={state.look.font ?? DOCUMENT_FONT}
        onValueChange={(next) =>
          applyTextLook(editor, { font: isOption(FONTS, next) ? next : null })
        }
      >
        <SelectTrigger size="sm" aria-label="Font" className="w-40 shrink-0 shadow-none">
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            editor.commands.focus();
          }}
        >
          <SelectItem value={DOCUMENT_FONT}>Document font</SelectItem>
          <SelectSeparator />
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
      <Divider />
      <ToolButton
        icon={Pilcrow}
        label="Normal text"
        active={state.paragraph && !state.bulletList && !state.orderedList && !state.blockquote}
        onClick={() => chain().setParagraph().run()}
      />
      <ToolButton
        icon={Heading1}
        label="Heading 1"
        active={state.h1}
        onClick={() => chain().toggleHeading({ level: 1 }).run()}
      />
      <ToolButton
        icon={Heading2}
        label="Heading 2"
        active={state.h2}
        onClick={() => chain().toggleHeading({ level: 2 }).run()}
      />
      <ToolButton
        icon={Heading3}
        label="Heading 3"
        active={state.h3}
        onClick={() => chain().toggleHeading({ level: 3 }).run()}
      />
      <Divider />
      <ToolButton
        icon={Bold}
        label="Bold"
        active={state.bold}
        onClick={() => chain().toggleBold().run()}
      />
      <ToolButton
        icon={Italic}
        label="Italic"
        active={state.italic}
        onClick={() => chain().toggleItalic().run()}
      />
      <ToolButton
        icon={Underline}
        label="Underline"
        active={state.underline}
        onClick={() => chain().toggleUnderline().run()}
      />
      <ToolButton
        icon={Strikethrough}
        label="Strikethrough"
        active={state.strike}
        onClick={() => chain().toggleStrike().run()}
      />
      <PaletteButton
        icon={Baseline}
        label="Text color"
        clearLabel="Default color"
        options={TEXT_COLORS}
        fill={(key) => `var(--ink-${key})`}
        value={state.look.color}
        onPick={(key) => applyTextLook(editor, { color: isOption(TEXT_COLORS, key) ? key : null })}
      />
      <PaletteButton
        icon={Highlighter}
        label="Highlight"
        clearLabel="No highlight"
        options={HIGHLIGHTS}
        fill={(key) => `var(--mark-${key})`}
        value={state.look.mark}
        onPick={(key) => applyTextLook(editor, { mark: isOption(HIGHLIGHTS, key) ? key : null })}
      />
      <Divider />
      <ToolButton
        icon={List}
        label="Bulleted list"
        active={state.bulletList}
        onClick={() => chain().toggleBulletList().run()}
      />
      <ToolButton
        icon={ListOrdered}
        label="Numbered list"
        active={state.orderedList}
        onClick={() => chain().toggleOrderedList().run()}
      />
      <ToolButton
        icon={Quote}
        label="Quote"
        active={state.blockquote}
        onClick={() => chain().toggleBlockquote().run()}
      />
      <ToolButton
        icon={Minus}
        label="Divider line"
        onClick={() => chain().setHorizontalRule().run()}
      />
    </div>
  );
}
