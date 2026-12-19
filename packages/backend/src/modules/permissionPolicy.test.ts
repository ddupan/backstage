import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { PolicyQueryUser } from '@backstage/plugin-permission-node';
import { ReadOnlyUnlessAdminPolicy } from './permissionPolicy';

const policy = new ReadOnlyUnlessAdminPolicy('group:default/platform-admins');

const user = (...ownershipEntityRefs: string[]) =>
  ({
    info: { userEntityRef: ownershipEntityRefs[0], ownershipEntityRefs },
  } as PolicyQueryUser);

const admin = user('user:default/panxiao81', 'group:default/platform-admins');
const other = user('user:default/guest', 'group:default/retrolab-users');

const query = (action?: 'create' | 'read' | 'update' | 'delete') => ({
  permission: {
    type: 'basic' as const,
    name: 'test.permission',
    attributes: action ? { action } : {},
  },
});

describe('ReadOnlyUnlessAdminPolicy', () => {
  it.each([undefined, 'create', 'read', 'update', 'delete'] as const)(
    'allows members of the admin group everything (action %p)',
    async action => {
      await expect(policy.handle(query(action), admin)).resolves.toEqual({
        result: AuthorizeResult.ALLOW,
      });
    },
  );

  it('allows other users to read', async () => {
    await expect(policy.handle(query('read'), other)).resolves.toEqual({
      result: AuthorizeResult.ALLOW,
    });
  });

  it.each([undefined, 'create', 'update', 'delete'] as const)(
    'denies other users anything but read (action %p)',
    async action => {
      await expect(policy.handle(query(action), other)).resolves.toEqual({
        result: AuthorizeResult.DENY,
      });
      await expect(
        policy.handle(query(action), user('user:default/panxiao81')),
      ).resolves.toEqual({ result: AuthorizeResult.DENY });
      await expect(policy.handle(query(action))).resolves.toEqual({
        result: AuthorizeResult.DENY,
      });
    },
  );
});
