import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

// A deployed build installs only what package.json's `dependencies` name. A
// package a plugin needs at run time but the application does not declare is
// still installed for development, as a peer, so nothing here would miss it
// until the packed application fails to start.

interface Manifest {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
}
const manifest = (path: string): Manifest =>
  JSON.parse(readFileSync(path, 'utf8')) as Manifest;

describe('the packages the application declares', () => {
  it('names every NocoBase package its runtime dependencies require', () => {
    const app = manifest('package.json');
    // One only the browser needs is a development dependency.
    const declared = { ...app.dependencies, ...app.devDependencies };
    const missing = Object.keys(app.dependencies ?? {}).flatMap((name) => {
      const { peerDependencies = {}, peerDependenciesMeta = {} } = manifest(
        `node_modules/${name}/package.json`,
      );
      return Object.keys(peerDependencies)
        .filter(
          (peer) =>
            peer.startsWith('@nocobase/') &&
            !peerDependenciesMeta[peer]?.optional &&
            !(peer in declared),
        )
        .map((peer) => `${name} needs ${peer}`);
    });
    expect(missing).toEqual([]);
  });
});
