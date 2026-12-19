import { ownershipRefsFromClaims, userRefFromClaims } from './ssoAuth';

describe('userRefFromClaims', () => {
  it('maps the identity provider username to a Backstage user ref', () => {
    expect(userRefFromClaims({ preferred_username: 'PanXiao81' })).toBe(
      'user:default/panxiao81',
    );
  });

  it.each([
    {},
    { preferred_username: 42 },
    { preferred_username: '../admin' },
    { preferred_username: 'name with spaces' },
  ])('rejects missing or invalid usernames: %p', claims => {
    expect(() => userRefFromClaims(claims)).toThrow();
  });
});

describe('ownershipRefsFromClaims', () => {
  it('owns as the user and as each group the identity provider released', () => {
    expect(
      ownershipRefsFromClaims({
        preferred_username: 'panxiao81',
        groups: ['platform-admins', 'Retrolab-Users'],
      }),
    ).toEqual([
      'user:default/panxiao81',
      'group:default/platform-admins',
      'group:default/retrolab-users',
    ]);
  });

  it('owns only as the user without a groups claim', () => {
    expect(
      ownershipRefsFromClaims({ preferred_username: 'panxiao81' }),
    ).toEqual(['user:default/panxiao81']);
  });

  it('skips groups whose names cannot be catalog entities', () => {
    expect(
      ownershipRefsFromClaims({
        preferred_username: 'panxiao81',
        groups: ['Domain Admins', 'platform-admins'],
      }),
    ).toEqual(['user:default/panxiao81', 'group:default/platform-admins']);
  });

  it.each([{ groups: 'platform-admins' }, { groups: [42] }])(
    'rejects a malformed groups claim: %p',
    extra => {
      expect(() =>
        ownershipRefsFromClaims({ preferred_username: 'panxiao81', ...extra }),
      ).toThrow();
    },
  );
});
