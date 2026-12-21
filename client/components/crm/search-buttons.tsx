import type { ReactElement } from 'react';
import { Search } from 'lucide-react';
import { Button } from '#components/ui/button';
import { toText, useCrmText } from './api.js';
import { useGlobalSearch, SEARCH_SHORTCUT } from './global-search-state.js';
import { useSidebar } from '#components/ui/sidebar';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

// The global search's button in the header (client/header-actions.ts), with its
// shortcut on hover; opened from the phone's sheet it closes the sheet first.
export function SearchHeaderButton(): ReactElement | null {
  const search = useGlobalSearch();
  const { text } = useCrmText();
  const { isMobile, setOpenMobile } = useSidebar();
  if (!search) return null;
  const label = toText(text('globalSearch.label'));
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-label={label}
            // As light as the header's other icons, beside the assistant's button.
            className='-m-1 size-7 rounded-md p-0 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
            onClick={() => {
              if (isMobile) setOpenMobile(false);
              search.setOpen(true);
            }}
            size='icon-sm'
            variant='ghost'
          />
        }
      >
        <Search />
      </TooltipTrigger>
      <TooltipContent side='bottom'>
        {isMobile ? label : `${label} · ${SEARCH_SHORTCUT}`}
      </TooltipContent>
    </Tooltip>
  );
}
