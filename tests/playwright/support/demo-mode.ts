import { expect, type APIRequestContext } from '@playwright/test';

// Use the deployment's existing administrator, independently of dataset accounts.
export const demoAdminUsername =
  process.env.DEMO_TEST_ADMIN_USERNAME ?? 'nocobase';

// Demo language preferences belong to the visitor's cookies. Local storage loses to
// the server response as soon as the application loads its preferences.
export async function setDemoLocale(
  request: APIRequestContext,
  origin: string,
  locale: 'en-US' | 'zh-CN',
) {
  const response = await request.put(
    `${origin}/main/api/users/me/preferences/i18n.locale`,
    {
      headers: { Origin: origin },
      data: { value: locale },
    },
  );
  expect(response.status()).toBe(200);
}
