import { describe, expect, it } from 'vitest';

import {
  ERASED_EMAIL_SUFFIX,
  excludeErasedUsers,
} from '../src/modules/users/utils/erased-user.util';

describe('excludeErasedUsers', () => {
  it('filters deletion-requested settings and anonymized emails', () => {
    expect(ERASED_EMAIL_SUFFIX).toBe('@deleted.sellnearby.invalid');
    expect(excludeErasedUsers()).toEqual({
      NOT: {
        OR: [
          { settings: { is: { deletionRequestedAt: { not: null } } } },
          { email: { endsWith: ERASED_EMAIL_SUFFIX } },
        ],
      },
    });
  });
});
