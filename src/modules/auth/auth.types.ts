/** What the profile page shows about the signed-in person. */
export type Profile = {
  name: string;
  email: string | null;
  image: string | null;
  /** ISO time the account was created. */
  joinedAt: string;
  isAdmin: boolean;
};

/** A person as stored for the admin Users tab. Contains the email, so it never goes to other visitors. */
export type IdentityRecord = {
  id: string;
  name: string;
  email: string | null;
  image: string | null;
  is_admin: boolean;
  joined_at: string;
};

export type Viewer = {
  id: string;
  name: string;
  image: string | null;
  isAdmin: boolean;
};
