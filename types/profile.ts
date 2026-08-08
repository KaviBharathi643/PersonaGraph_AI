export interface Profile {
  id: string;
  full_name: string | null;
  headline: string | null;
  avatar_url: string | null;
  created_at: string;
}

export type ProfileInsert = Omit<Profile, 'created_at'> & {
  created_at?: string;
};

export type ProfileUpdate = Partial<Omit<Profile, 'id' | 'created_at'>>;
