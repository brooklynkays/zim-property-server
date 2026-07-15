import { query } from '../../config/db';

export interface UserRow {
  id: string;
  firebase_uid: string;
  full_name: string;
  email: string | null;
  phone_number: string;
  role: 'buyer' | 'owner' | 'agent' | 'admin';
  avatar_url: string | null;
  agency_name: string | null;
  is_verified: boolean;
  is_suspended: boolean;
  created_at: string;
}

export const usersRepository = {
  async findByFirebaseUid(firebaseUid: string): Promise<UserRow | undefined> {
    const rows = await query<UserRow>('SELECT * FROM users WHERE firebase_uid = $1', [firebaseUid]);
    return rows[0];
  },

  async findById(id: string): Promise<UserRow | undefined> {
    const rows = await query<UserRow>('SELECT * FROM users WHERE id = $1', [id]);
    return rows[0];
  },

  async create(input: {
    firebaseUid: string;
    fullName: string;
    email: string | null;
    phoneNumber: string;
    role: string;
    agencyName: string | null;
  }): Promise<UserRow> {
    const rows = await query<UserRow>(
      `INSERT INTO users (firebase_uid, full_name, email, phone_number, role, agency_name)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [input.firebaseUid, input.fullName, input.email, input.phoneNumber, input.role, input.agencyName],
    );
    // Non-null assertion is safe: INSERT ... RETURNING always returns exactly one row here.
    return rows[0]!;
  },

  async update(id: string, fields: Record<string, unknown>): Promise<UserRow | undefined> {
    const keys = Object.keys(fields);
    if (keys.length === 0) return this.findById(id);

    const setClause = keys.map((key, i) => `${toSnakeCase(key)} = $${i + 2}`).join(', ');
    const values = keys.map((key) => fields[key]);

    const rows = await query<UserRow>(
      `UPDATE users SET ${setClause}, updated_at = now() WHERE id = $1 RETURNING *`,
      [id, ...values],
    );
    return rows[0];
  },

  async delete(id: string): Promise<void> {
    await query('DELETE FROM users WHERE id = $1', [id]);
  },
};

function toSnakeCase(camel: string): string {
  return camel.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}
