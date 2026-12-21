import PluginDocument from '@nocobase/app-plugin-approvals/client/pages/center/document';
import { SquareArrowOutUpRight } from 'lucide-react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation, useParams } from 'react-router';
import { Button } from '#components/ui/button';
import { useCrmQuery } from '../components/crm/api.js';
import { recordPath } from '../components/crm/record-route.js';

const UUID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu;

// The CRM's side of a deal's approval: its deal, files, comments and the AI's
// review, which whoever decides should see first. Above the plugin's page
// rather than in its own slot for actions, which is inside its "more" menu.
// The CRM answers which request it is, and only to who may read it.
function OpenRequest({ id }: { id: string }): ReactElement | null {
  const { t } = useTranslation();
  const { data } = useCrmQuery<{ approvalId: string }>(
    `approvalDocuments/${encodeURIComponent(id)}`,
    /^\d+$/u.test(id),
  );
  if (!data) return null;
  return (
    <div className='-mb-2 flex justify-end px-4 pt-4 md:px-6'>
      <Button
        nativeButton={false}
        size='sm'
        variant='outline'
        render={<Link to={recordPath('approvals', data.approvalId)} />}
      >
        <SquareArrowOutUpRight />
        {t('crm.approvalCenter.openRequest')}
      </Button>
    </div>
  );
}

// /approvals/<id>, a page of the Approvals plugin's center. Until
// template 3.0.0-beta.11 it was the CRM's own request, whose ids are UUIDs
// where the plugin's are numbers: links, notifications and mail from then
// open the request at its address now.
export default function ApprovalDocumentPage(): ReactElement {
  const { id = '' } = useParams();
  const { search, hash } = useLocation();
  return UUID.test(id) ? (
    <Navigate replace to={`${recordPath('approvals', id)}${search}${hash}`} />
  ) : (
    <>
      <OpenRequest id={id} />
      <PluginDocument />
    </>
  );
}
