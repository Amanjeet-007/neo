/** What the profile page shows about the signed-in person. */
export type Profile = {
  name: string;
  email: string | null;
  image: string | null;
  /** ISO time the account was created. */
  joinedAt: string;
  isAdmin: boolean;
};

export type Viewer = {
  id: string;
  name: string;
  image: string | null;
  isAdmin: boolean;
};
