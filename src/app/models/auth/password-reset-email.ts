export interface PasswordResetEmailRequest {
  email: string;
}

export interface PasswordResetEmailConfirm {
  token: string;
  new_password: string;
  confirm_password: string;
}
