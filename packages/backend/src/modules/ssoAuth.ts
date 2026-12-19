import { createBackendModule } from '@backstage/backend-plugin-api';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { oidcAuthenticator } from '@backstage/plugin-auth-backend-module-oidc-provider';
import {
  authProvidersExtensionPoint,
  createOAuthProviderFactory,
} from '@backstage/plugin-auth-node';

const ENTITY_NAME_PATTERN = /^[a-z0-9](?:[a-z0-9._-]{0,61}[a-z0-9])?$/;

export function userRefFromClaims(claims: Record<string, unknown>): string {
  const preferredUsername = claims.preferred_username;

  if (typeof preferredUsername !== 'string') {
    throw new Error(
      'The identity provider did not return a preferred_username claim',
    );
  }

  const username = preferredUsername.toLocaleLowerCase('en-US');
  if (!ENTITY_NAME_PATTERN.test(username)) {
    throw new Error(
      'The identity provider returned an invalid preferred_username claim',
    );
  }

  return stringifyEntityRef({
    kind: 'User',
    namespace: 'default',
    name: username,
  });
}

/**
 * The user plus the groups the identity provider released (direct AD
 * memberships). Taken from the login rather than the catalog, so authorization
 * does not depend on the AD import having run. Groups whose names cannot be
 * catalog entities (e.g. "Domain Admins") are not imported either, and are
 * skipped.
 */
export function ownershipRefsFromClaims(
  claims: Record<string, unknown>,
): string[] {
  const groups = claims.groups ?? [];
  if (
    !Array.isArray(groups) ||
    !groups.every(group => typeof group === 'string')
  ) {
    throw new Error('The identity provider returned an invalid groups claim');
  }
  const groupRefs = groups
    .map(group => group.toLocaleLowerCase('en-US'))
    .filter(name => ENTITY_NAME_PATTERN.test(name))
    .map(name =>
      stringifyEntityRef({ kind: 'Group', namespace: 'default', name }),
    );
  return [userRefFromClaims(claims), ...groupRefs];
}

/**
 * Authenticates humans directly against the homelab OIDC issuer (AUTH_OIDC_METADATA_URL), as Gitea does.
 * This only establishes a Backstage identity; authorization remains separate.
 */
export default createBackendModule({
  pluginId: 'auth',
  moduleId: 'sso-oidc-provider',
  register(reg) {
    reg.registerInit({
      deps: { providers: authProvidersExtensionPoint },
      async init({ providers }) {
        providers.registerProvider({
          providerId: 'oidc',
          factory: createOAuthProviderFactory({
            authenticator: oidcAuthenticator,
            async signInResolver(info, ctx) {
              const ent = ownershipRefsFromClaims(
                info.result.fullProfile.userinfo,
              );

              return ctx.issueToken({ claims: { sub: ent[0], ent } });
            },
          }),
        });
      },
    });
  },
});
