import { Maximize2 } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { Button } from '#components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';
import { toText, useCrmText } from './api.js';

// The way from a drawer or a detail pane to the same thing's own page: an
// icon alone, named in its tooltip and to a screen reader, in every drawer's
// header (a record's, a WhatsApp conversation's, a skill's) and over the
// Agent suggestions' detail pane.
export function FullPageButton({
  to,
  className,
}: {
  readonly to: string;
  readonly className?: string;
}): ReactElement {
  const { text } = useCrmText();
  const label = toText(text('openFullPage'));
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant='ghost'
            size='icon-sm'
            aria-label={label}
            className={className}
            nativeButton={false}
            render={<Link to={to} />}
          />
        }
      >
        <Maximize2 />
      </TooltipTrigger>
      <TooltipContent side='bottom'>{label}</TooltipContent>
    </Tooltip>
  );
}
