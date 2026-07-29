import { describe, expect, it } from 'vitest';
import { setDonationStatus } from '../src/models/Donation.js';
import { DONATION_ID, PROJECT_ID, USER } from './helpers/fixtures.js';
import { prismaMock } from './helpers/prismaMock.js';

const donation = {
  id: DONATION_ID,
  project_id: PROJECT_ID,
  user_id: USER.id,
  amount: '150000',
  status: 'success',
};

describe('setDonationStatus', () => {
  it('retries a serializable transaction after a PostgreSQL write conflict', async () => {
    prismaMock.donation.update.mockResolvedValue(donation);
    prismaMock.donation.aggregate.mockResolvedValue({ _sum: { amount: '150000' } });
    prismaMock.project.update.mockResolvedValue({});
    prismaMock.$transaction.mockRejectedValueOnce({ code: 'P2034' });

    const result = await setDonationStatus({ id: DONATION_ID, status: 'success', verifiedById: USER.id });

    expect(result).toEqual(donation);
    expect(prismaMock.$transaction).toHaveBeenCalledTimes(2);
    expect(prismaMock.$transaction.mock.calls[1][1]).toEqual({ isolationLevel: 'Serializable' });
  });
});
