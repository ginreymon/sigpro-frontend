export interface LoginRequest {
  username: string;
  password: string;
}

/** Returned instead of tokens when the login (made with the email) needs the emailed code. */
export interface LoginChallenge {
  two_factor_required: true;
  challenge: string;
  expires_in: number;
  resend_in: number;
}

/** Social logins enabled on the backend (it decides, from its environment). */
export interface OAuthProviders {
  google: boolean;
  microsoft: boolean;
}

export type OAuthProvider = keyof OAuthProviders;

export interface LoginVerifyRequest {
  challenge: string;
  code: string;
}
