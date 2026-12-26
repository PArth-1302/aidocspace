import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { initials, toneIndex, type PresentPerson } from "@/lib/presence";
import { cn } from "@/lib/utils";

const TONES = ["bg-presence-1", "bg-presence-2", "bg-presence-3", "bg-presence-4"] as const;
const MAX_SHOWN = 3;

const chip =
  "flex size-7 items-center justify-center rounded-full border-2 border-background text-[0.6875rem] font-medium";

/** The other people who have this document open right now. */
export function PresenceAvatars({ people }: { people: PresentPerson[] }) {
  if (people.length === 0) return null;
  const shown = people.slice(0, MAX_SHOWN);
  const moreOnWide = people.length - shown.length;
  const moreOnNarrow = people.length - 1;
  const label =
    people.length === 1 ? "1 other person is here" : `${people.length} other people are here`;

  return (
    <TooltipProvider delayDuration={150}>
      <ul aria-label={label} className="flex shrink-0 items-center -space-x-1.5">
        {shown.map((person, index) => (
          <li key={person.userId} className={cn(index > 0 && "hidden sm:block")}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span
                  tabIndex={0}
                  aria-label={`${person.name} is here`}
                  className={cn(
                    chip,
                    "text-primary-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                    TONES[toneIndex(person.userId, TONES.length)],
                  )}
                >
                  <span aria-hidden="true">{initials(person.name)}</span>
                </span>
              </TooltipTrigger>
              <TooltipContent>{person.name} is here</TooltipContent>
            </Tooltip>
          </li>
        ))}
        {moreOnNarrow > 0 && (
          <li className={cn(chip, "bg-secondary text-secondary-foreground sm:hidden")}>
            +{moreOnNarrow}
          </li>
        )}
        {moreOnWide > 0 && (
          <li className={cn(chip, "hidden bg-secondary text-secondary-foreground sm:flex")}>
            +{moreOnWide}
          </li>
        )}
      </ul>
    </TooltipProvider>
  );
}
