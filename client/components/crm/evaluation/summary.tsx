import { isDeal } from '../verdict-label.js';
import { Row } from '../evaluation-row.js';
import { type ReactElement, type ReactNode } from 'react';
import { money, toText, useCrmText, useMetadata } from '../api.js';
import { type AnyVerdict } from './types.js';
import { EmailHeading, EmailDraft } from './email.js';
import { stepsNext } from './planning.js';

// A model's way of saying nothing changed since the last follow-up.
const NO_CHANGE =
  /^(?:没有变化|无变化|暂无变化|无|没有|no changes?|nothing (?:has )?changed|none)[。.!！]?$/i;

// A long value cut to `length` characters, its end an ellipsis.
export function clip(value: string, length: number): string {
  const flat = value.replace(/\s+/g, ' ').trim();
  return flat.length > length ? `${flat.slice(0, length).trimEnd()}…` : flat;
}

// The verdict as a list, label and value per row, the labels in a column of
// their own: the reason, and with `full` what accepting does, the risks, the
// reasons, the edition and the questions. The card shows it while the
// verdict waits; the activity feed keeps it whole, for later reference.
export function VerdictList({
  verdict,
  full,
  planned = false,
  conversion,
  emailStep,
}: {
  verdict: AnyVerdict;
  full: boolean;
  // An email to send as the next step, laid out to be changed and sent.
  emailStep?: ReactNode;
  // The next step or the review is laid out apart, to be changed there.
  planned?: boolean;
  // A waiting conversion: what it would create, in place of the opportunity.
  conversion?: ReactNode;
}): ReactElement {
  const { text, language } = useCrmText();
  const { data: meta } = useMetadata();
  const list = (items: readonly string[]): ReactNode => (
    <ul className='list-disc space-y-0.5 pl-5'>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
  const deal = isDeal(verdict) ? verdict : undefined;
  const lead = isDeal(verdict) ? undefined : verdict;
  // What changed since last time, leaving out a model's "no change", which
  // says nothing.
  const changes = (verdict.changes ?? []).filter(
    (change) => !NO_CHANGE.test(change.trim()),
  );
  const inDays = (days: number): string =>
    toText(
      days > 0
        ? text('evaluation.inDays', { count: days })
        : text('evaluation.today'),
    );
  // The email box's heading: what it is, and when it goes.
  const emailHeading = (
    <EmailHeading
      when={verdict.nextStep ? inDays(verdict.nextStep.inDays) : undefined}
    />
  );

  const findings = () => (
    <>
      {/* What it found, in a few sentences of its own, always shown;
            a card from before the AI wrote them shows the same as the list
            it had: what changed, its reasons, the edition, what to prepare
            and ask (those two shown in a planned task's description
            instead). */}
      {full && verdict.brief ? (
        <p className='leading-relaxed text-muted-foreground'>{verdict.brief}</p>
      ) : full ? (
        <dl className='grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 gap-y-2 empty:hidden'>
          {changes.length > 0 && (
            <Row label={text('evaluation.changes')}>
              {/* A model may write an empty side as null. */}
              {list(
                changes.map((change) =>
                  change.replace(
                    /\b(?:null|undefined)\b/gi,
                    toText(text('evaluation.none')),
                  ),
                ),
              )}
            </Row>
          )}
          {verdict.reasons.length > 0 && (
            <Row label={text('evaluation.reasons')}>
              {list(verdict.reasons)}
            </Row>
          )}
          {lead?.edition && (
            <Row label={text('evaluation.edition')}>{lead.edition}</Row>
          )}
          {!planned && verdict.prep && verdict.prep.length > 0 && (
            <Row label={text('evaluation.prep')}>{list(verdict.prep)}</Row>
          )}
          {!planned && verdict.questions.length > 0 && (
            <Row label={text('evaluation.questions')}>
              {list(verdict.questions)}
            </Row>
          )}
        </dl>
      ) : null}
    </>
  );
  const nextStep = () => (
    <>
      {planned ||
      // An email is its own box below, headed with when it goes.
      (verdict.nextStep?.type === 'email' && verdict.email) ? null : stepsNext(
          verdict,
        ) && verdict.nextStep ? (
        <Row label={text('evaluation.nextStep')}>
          {text(
            verdict.nextStep.type === 'email'
              ? 'evaluation.stepEmail'
              : 'evaluation.stepTask',
          )}{' '}
          · {verdict.nextStep.subject} · {inDays(verdict.nextStep.inDays)}
        </Row>
      ) : lead?.recommendation === 'invalid' && lead.invalidReason ? (
        <Row label={text('fields.invalidReason')}>
          {text(`options.${lead.invalidReason}`)}
        </Row>
      ) : lead?.recommendation === 'convert' && conversion ? (
        conversion
      ) : lead?.recommendation === 'convert' && lead.opportunity ? (
        <Row label={text('evaluation.opportunity')}>
          {lead.opportunity.name}
          {lead.opportunity.amount !== null
            ? ` · ${money(
                lead.opportunity.amount,
                lead.opportunity.currency ?? meta?.settings.currency,
                language,
              )}`
            : ''}
        </Row>
      ) : lead?.recommendation === 'nurture' && lead.reviewInDays ? (
        <Row label={text('evaluation.review')}>{inDays(lead.reviewInDays)}</Row>
      ) : deal?.recommendation === 'pause' && deal.resumeInDays ? (
        <Row label={text('evaluation.deal.resume')}>
          {inDays(deal.resumeInDays)}
        </Row>
      ) : deal?.recommendation === 'lose' && deal.revisitInDays ? (
        <Row label={text('evaluation.deal.revisit')}>
          {inDays(deal.revisitInDays)}
        </Row>
      ) : null}
    </>
  );
  const risks = () => (
    <>
      {deal?.recommendation === 'pause' && deal.pauseReason && (
        <Row label={text('fields.pauseReason')}>
          {text(`options.${deal.pauseReason}`)}
        </Row>
      )}
      {deal?.recommendation === 'lose' && deal.lostReason && (
        <Row label={text('fields.lostReason')}>
          {text(`options.${deal.lostReason}`)}
        </Row>
      )}
      {deal && deal.risks.length > 0 && (
        <Row label={text('evaluation.deal.risks')}>{list(deal.risks)}</Row>
      )}
    </>
  );
  return (
    <div className='grid gap-3'>
      {/* The reason, the card's conclusion, leads it as a sentence; the
          rest is the list under it. */}
      <div className='grid gap-2'>
        <p className='leading-relaxed font-medium text-foreground'>
          {verdict.summary}
        </p>
        {findings()}
      </div>
      {full && (
        <dl className='grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 gap-y-2'>
          {/* What accepting does: the contact it plans, the stage it moves
              to or the status it sets. */}
          {deal?.recommendation === 'advance' && deal.stage && (
            <Row label={text('fields.stage')}>
              {text('evaluation.deal.toStage', {
                stage: text(`options.${deal.stage}`),
              })}
            </Row>
          )}
          {nextStep()}
          {risks()}
        </dl>
      )}
      {/* The email to send, a box of its own headed as the field updates'
          is: what accepting sends, and when. */}
      {full && !planned && verdict.email
        ? (emailStep ?? (
            <EmailDraft draft={verdict.email} heading={emailHeading} />
          ))
        : null}
    </div>
  );
}
