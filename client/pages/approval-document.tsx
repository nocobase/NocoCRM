import PluginDocument from '@nocobase/app-plugin-approvals/client/pages/center/document';
import { SquareArrowOutUpRight } from 'lucide-react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { Button } from '#components/ui/button';
import { useCrmQuery } from '../components/crm/api.js';
import { recordPath } from '../components/crm/record-route.js';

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

// /approvals/<id>, a page of the Approvals plugin's center, with the way to
// the CRM's request above it.
export default function ApprovalDocumentPage(): ReactElement {
  const { id = '' } = useParams();
  return (
    <>
      <OpenRequest id={id} />
      <PluginDocument />
    </>
  );
}
