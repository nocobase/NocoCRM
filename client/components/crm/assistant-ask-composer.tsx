import { ArrowUp, Paperclip, X } from 'lucide-react';
import { Fragment, useRef, type ReactElement, type RefObject } from 'react';
import type { AskFile, ModelChoice } from './agent-chat/ask.js';
import { modelKey } from './agent-chat/ask.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from '#components/ui/input-group';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';
import { toText, useCrmText } from './api.js';
import type { AskDraft } from './assistant-ask.js';

// The composer of the overview's ask box: the question grows past one line
// (Enter sends, Shift+Enter breaks the line), files are attached with the
// paperclip, dropped or pasted and uploaded at once, and the model the
// conversation runs on is picked beside them. Inside a TooltipProvider.
export function AskComposer({
  draft,
  placeholder,
  disabled,
  inputRef,
  className,
  inputClassName,
}: {
  draft: AskDraft;
  placeholder: string;
  // Not ready to send (the chat still loading, or unable to start): the box
  // is drawn faded and takes no input.
  disabled: boolean;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  // The box's shape and size, by where it sits.
  className: string;
  // The question's padding and type size in the expanded box.
  inputClassName: string;
}): ReactElement {
  const { text } = useCrmText();
  const fileRef = useRef<HTMLInputElement>(null);
  const { files, model } = draft;
  // The models by service, as the select groups them.
  const groups = [...draft.models].reduce<
    { key: string; label: string; models: ModelChoice[] }[]
  >((list, item) => {
    const group = list.find((entry) => entry.key === item.modelService);
    if (group) group.models.push(item);
    else
      list.push({
        key: item.modelService,
        label: item.serviceTitle,
        models: [item],
      });
    return list;
  }, []);
  const attachLabel = toText(text('dock.attach'));
  const sendLabel = toText(text('send'));

  const sendButton = (
    <Tooltip>
      <TooltipTrigger
        render={
          <InputGroupButton
            size='icon-sm'
            aria-label={sendLabel}
            disabled={!draft.canSend}
            className='rounded-full bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground disabled:bg-muted disabled:text-muted-foreground'
            onClick={() => draft.send()}
          />
        }
      >
        <ArrowUp />
      </TooltipTrigger>
      <TooltipContent>{sendLabel}</TooltipContent>
    </Tooltip>
  );

  return (
    <>
      <InputGroup
        // In the ask boxes' AI border (client/styles.css). The primitive
        // fades the whole group while any control in it is disabled, and
        // the send button is whenever the box is empty: only a box that
        // cannot send yet fades here.
        className={`crm-ai-border has-disabled:bg-card dark:bg-card dark:has-disabled:bg-card ${
          disabled ? 'opacity-60' : 'has-disabled:opacity-100'
        } ${className}`}
        onDragOver={(event) => {
          if (!disabled && event.dataTransfer.types.includes('Files'))
            event.preventDefault();
        }}
        onDrop={(event) => {
          if (disabled || !event.dataTransfer.files.length) return;
          event.preventDefault();
          files.upload(Array.from(event.dataTransfer.files));
        }}
      >
        {files.files.length > 0 ? (
          <InputGroupAddon align='block-start' className='px-4 pt-3'>
            <ul className='flex flex-wrap gap-1.5'>
              {files.files.map((file) => (
                <FileChip
                  key={file.uid}
                  file={file}
                  onRemove={() => files.remove(file.uid)}
                />
              ))}
            </ul>
          </InputGroupAddon>
        ) : null}
        <InputGroupTextarea
          ref={inputRef}
          value={draft.value}
          rows={1}
          disabled={disabled}
          placeholder={placeholder}
          aria-label={placeholder}
          // One line high until more is written, then growing with the text
          // up to a third of the window, past which it scrolls.
          className={`max-h-[33vh] min-h-0 ${inputClassName}`}
          onChange={(event) => draft.setValue(event.target.value)}
          onKeyDown={(event) => {
            // Enter while an input method is composing only confirms the
            // composition; Shift+Enter breaks the line.
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              draft.send();
            }
          }}
          onPaste={(event) => {
            const pasted = Array.from(event.clipboardData.items)
              .filter((item) => item.kind === 'file')
              .map((item) => item.getAsFile())
              .filter((file): file is File => file !== null);
            if (!pasted.length || disabled) return;
            event.preventDefault();
            files.upload(pasted);
          }}
        />
        <InputGroupAddon
          align='block-end'
          className='justify-between gap-2 px-3 pb-2.5'
        >
          <div className='flex min-w-0 items-center gap-1.5'>
            <Tooltip>
              <TooltipTrigger
                render={
                  <InputGroupButton
                    size='icon-sm'
                    aria-label={attachLabel}
                    disabled={disabled}
                    className='rounded-full'
                    onClick={() => fileRef.current?.click()}
                  />
                }
              >
                <Paperclip />
              </TooltipTrigger>
              <TooltipContent>{attachLabel}</TooltipContent>
            </Tooltip>
            {model && draft.models.length > 1 && (
              <Select
                value={modelKey(model)}
                disabled={disabled}
                onValueChange={(next) => {
                  if (typeof next === 'string') draft.selectModel(next);
                }}
              >
                <SelectTrigger
                  size='sm'
                  aria-label={toText(text('dock.model'))}
                  title={model.modelLabel}
                  className='max-w-48 min-w-0 rounded-full border-0 bg-muted/60 shadow-none'
                >
                  <SelectValue>
                    <span className='truncate'>{model.modelLabel}</span>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className='max-h-96 min-w-56'>
                  {groups.map((group, index) => (
                    <Fragment key={group.key}>
                      {index > 0 && <SelectSeparator />}
                      <SelectGroup>
                        <SelectLabel>{group.label}</SelectLabel>
                        {group.models.map((item) => (
                          <SelectItem
                            key={modelKey(item)}
                            value={modelKey(item)}
                          >
                            <span className='block max-w-64 truncate'>
                              {item.modelLabel}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </Fragment>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          {sendButton}
        </InputGroupAddon>
      </InputGroup>
      <input
        ref={fileRef}
        type='file'
        multiple
        hidden
        tabIndex={-1}
        aria-hidden='true'
        data-testid='ask-files'
        onChange={(event) => {
          const picked = Array.from(event.target.files ?? []);
          if (picked.length) files.upload(picked);
          event.target.value = '';
        }}
      />
    </>
  );
}

// A file the message carries: its name, uploading or refused, removable.
function FileChip({
  file,
  onRemove,
}: {
  file: AskFile;
  onRemove: () => void;
}): ReactElement {
  const { text } = useCrmText();
  return (
    <li
      className={`inline-flex max-w-full items-center gap-1 rounded-md px-2 py-0.5 text-xs ${
        file.status === 'error'
          ? 'bg-destructive/10 text-destructive'
          : 'bg-muted'
      } ${file.status === 'uploading' ? 'opacity-60' : ''}`}
    >
      <Paperclip className='size-3 shrink-0' aria-hidden />
      <span className='truncate' title={file.filename}>
        {file.filename}
      </span>
      <button
        type='button'
        className='rounded-sm text-muted-foreground hover:text-foreground'
        aria-label={toText(
          text('agentPanel.removePin', { label: file.filename }),
        )}
        onClick={onRemove}
      >
        <X className='size-3' />
      </button>
    </li>
  );
}
