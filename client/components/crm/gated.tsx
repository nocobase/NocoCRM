import { Button } from '#components/ui/button';
import { DropdownMenuItem } from '#components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';
import { cn } from 'cn';
import type { ComponentProps, ReactElement, ReactNode } from 'react';

// Dimmed without `disabled`, which would take the pointer away from the
// tooltip; a press does nothing.
const DIMMED =
  'cursor-not-allowed opacity-50 active:not-aria-[haspopup]:translate-y-0';

export function GatedButton({
  blocked,
  onClick,
  className,
  tooltipSide,
  ...props
}: ComponentProps<typeof Button> & {
  blocked?: string;
  tooltipSide?: 'top' | 'bottom' | 'left' | 'right';
}): ReactElement {
  if (!blocked)
    return <Button onClick={onClick} className={className} {...props} />;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            {...props}
            aria-disabled
            className={cn(className, DIMMED)}
            // Nor does it reach a row that opens on a click.
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
          />
        }
      />
      <TooltipContent side={tooltipSide}>{blocked}</TooltipContent>
    </Tooltip>
  );
}

// A menu's entry, as GatedButton: dimmed and explained on hover when
// refused, the menu staying open.
export function GatedMenuItem({
  blocked,
  onClick,
  className,
  children,
  ...props
}: ComponentProps<typeof DropdownMenuItem> & {
  blocked?: string;
  children?: ReactNode;
}): ReactElement {
  if (!blocked)
    return (
      <DropdownMenuItem onClick={onClick} className={className} {...props}>
        {children}
      </DropdownMenuItem>
    );
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <DropdownMenuItem
            {...props}
            aria-disabled
            closeOnClick={false}
            className={cn(className, 'cursor-not-allowed opacity-50')}
            onClick={(event) => event.preventDefault()}
          >
            {children}
          </DropdownMenuItem>
        }
      />
      <TooltipContent side='left'>{blocked}</TooltipContent>
    </Tooltip>
  );
}
