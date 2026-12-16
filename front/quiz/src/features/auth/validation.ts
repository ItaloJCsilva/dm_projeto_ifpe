export interface LoginFormValues {
  usernameOrEmail: string;
  password: string;
}

export interface RegisterFormValues {
  fullName: string;
  username: string;
  email: string;
  password: string;
}

export type FormErrors<T> = Partial<Record<keyof T, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin(values: LoginFormValues): FormErrors<LoginFormValues> {
  const errors: FormErrors<LoginFormValues> = {};

  if (!values.usernameOrEmail.trim()) {
    errors.usernameOrEmail = 'Informe seu username ou e-mail.';
  }

  if (!values.password) {
    errors.password = 'Informe sua senha.';
  }

  return errors;
}

export function validateRegister(values: RegisterFormValues): FormErrors<RegisterFormValues> {
  const errors: FormErrors<RegisterFormValues> = {};
  const username = values.username.trim();
  const email = values.email.trim();
  const fullName = values.fullName.trim();

  if (!username) {
    errors.username = 'Escolha um username.';
  } else if (username.length < 3 || username.length > 100) {
    errors.username = 'O username deve ter entre 3 e 100 caracteres.';
  }

  if (!email) {
    errors.email = 'Informe seu e-mail.';
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Informe um e-mail válido.';
  }

  if (!values.password) {
    errors.password = 'Crie uma senha.';
  } else if (values.password.length < 6) {
    errors.password = 'A senha deve ter no mínimo 6 caracteres.';
  }

  if (fullName.length > 200) {
    errors.fullName = 'O nome completo deve ter no máximo 200 caracteres.';
  }

  return errors;
}

export function hasErrors<T>(errors: FormErrors<T>): boolean {
  return Object.keys(errors).length > 0;
}
