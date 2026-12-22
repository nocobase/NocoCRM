// The CRM's name and logo, the official lockup drawn to files
// (components/brand-logo.tsx holds the geometry). Both the shell
// (client/config/app.ts) and the server's settings (server/config/client.ts)
// start from it, so the Appearance page shows what is in use.
export const defaultBrand = {
  title: 'NocoCRM',
  // Black on a light tab bar, white on a dark one. The server puts it in
  // place of both icons index.html names.
  favicon: '/assets/favicon.svg',
  logo: {
    light: '/assets/nococrm-logo.svg',
    dark: '/assets/nococrm-logo-dark.svg',
    // A PNG: the server gives it to other sites as a shared link's image,
    // which many do not draw from an SVG.
    mark: '/assets/nococrm-mark.png',
    markDark: '/assets/nococrm-mark-dark.svg',
  },
} as const;
