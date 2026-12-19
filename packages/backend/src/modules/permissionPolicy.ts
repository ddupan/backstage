import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { parseEntityRef, stringifyEntityRef } from '@backstage/catalog-model';
import {
  AuthorizeResult,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';
import { policyExtensionPoint } from '@backstage/plugin-permission-node/alpha';

/**
 * Members of the admin group (homelab.adminGroup, e.g. the AD group
 * platform-admins) may do anything; every other signed-in user may only read.
 * Permissions without an action (e.g. kubernetes.proxy,
 * scaffolder.action.execute) are not reads and are denied.
 * Service-to-service calls never reach this policy.
 */
export class ReadOnlyUnlessAdminPolicy implements PermissionPolicy {
  constructor(private readonly adminGroupRef: string) {}

  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (user?.info.ownershipEntityRefs.includes(this.adminGroupRef)) {
      return { result: AuthorizeResult.ALLOW };
    }
    return {
      result:
        request.permission.attributes.action === 'read'
          ? AuthorizeResult.ALLOW
          : AuthorizeResult.DENY,
    };
  }
}

export default createBackendModule({
  pluginId: 'permission',
  moduleId: 'read-only-unless-admin-policy',
  register(reg) {
    reg.registerInit({
      deps: { policy: policyExtensionPoint, config: coreServices.rootConfig },
      async init({ policy, config }) {
        const adminGroupRef = stringifyEntityRef(
          parseEntityRef(config.getString('homelab.adminGroup'), {
            defaultKind: 'group',
            defaultNamespace: 'default',
          }),
        );
        policy.setPolicy(new ReadOnlyUnlessAdminPolicy(adminGroupRef));
      },
    });
  },
});
