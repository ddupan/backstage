import { SchedulerServiceTaskScheduleDefinitionConfig } from '@backstage/backend-plugin-api';

export interface Config {
  homelab: {
    /**
     * The group whose members may do anything; everyone else may only read.
     * An entity ref; kind and namespace default to group and default.
     */
    adminGroup: string;
  };

  catalog?: {
    providers?: {
      ldapOrg?: {
        [id: string]: {
          /**
           * HACK: the LDAP module requires a schedule here but its own schema
           * (0.13.1) omits it, so strict config:check rejects it. Drop this once
           * plugins/catalog-backend-module-ldap/config.d.ts declares it.
           */
          schedule: SchedulerServiceTaskScheduleDefinitionConfig;
        };
      };
    };
  };
}
