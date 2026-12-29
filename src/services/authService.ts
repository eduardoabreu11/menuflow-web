import { apiFetch, getApiErrorMessage } from "./api";

type LoginData = {
  email: string;
  password: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role:
    | "MASTER"
    | "RESTAURANT_OWNER"
    | "RESTAURANT_STAFF";

  is_active: boolean;

  email_verified: boolean;
  email_verified_at?: string | null;

  created_at?: string;
  updated_at?: string;
};

type LoginResponse = {
  token?: string;
  user: AuthUser;
};

type MessageResponse = {
  message: string;
};

type UserResponse = {
  message: string;
  user: AuthUser;
};

let currentUser: AuthUser | null = null;


/* =========================================================
   LOGIN
========================================================= */

export class LoginError extends Error {
  constructor(message: string, readonly kind: "credentials" | "limit" | "denied" | "unavailable") {
    super(message);
    this.name = "LoginError";
  }
}

export async function login(
  data: LoginData,
): Promise<LoginResponse> {
  const response = await apiFetch("/login", {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    if (response.status === 401) {
      const data = await response.json().catch(() => null);
      if (data?.message === "Usuário inativo") {
        throw new LoginError("Sua conta está inativa. Fale com o suporte para recuperar o acesso.", "denied");
      }
      throw new LoginError("E-mail ou senha incorretos. Confira os dados e tente novamente.", "credentials");
    }
    if (response.status === 429) {
      throw new LoginError("Muitas tentativas de acesso. Aguarde alguns minutos antes de tentar novamente.", "limit");
    }
    if (response.status === 403) {
      throw new LoginError("Sua conta não tem permissão para entrar. Fale com o suporte.", "denied");
    }
    if (response.status >= 500) {
      throw new LoginError("O Serviu está indisponível no momento. Tente novamente em instantes.", "unavailable");
    }
    throw new LoginError("Confira o e-mail e a senha e tente novamente.", "denied");
  }

  const result: LoginResponse =
    await response.json();

  currentUser = result.user;

  return result;
}


/* =========================================================
   USUÁRIO LOGADO
========================================================= */

export async function getMe(): Promise<AuthUser> {
  const before = currentUser;
  const response = await apiFetch("/me", {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    if (response.status === 401 && before === currentUser) currentUser = null;

    throw new Error(
      await getApiErrorMessage(
        response,
        "Usuário não autenticado",
      ),
    );
  }

  const user: AuthUser =
    await response.json();

  if (before === currentUser) currentUser = user;

  return user;
}


/* =========================================================
   ALTERAR DADOS DA PRÓPRIA CONTA
========================================================= */

export async function updateMe(data: {
  name: string;
}): Promise<AuthUser> {
  const response = await apiFetch("/me", {
    method: "PATCH",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(
        response,
        "Erro ao atualizar os dados da conta",
      ),
    );
  }

  const user: AuthUser =
    await response.json();

  currentUser = user;

  return user;
}


/* =========================================================
   ALTERAR SENHA LOGADO
========================================================= */

export async function changePassword(data: {
  current_password: string;
  new_password: string;
  confirm_password: string;
}): Promise<MessageResponse> {
  const response = await apiFetch(
    "/me/password",
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(
        response,
        "Erro ao alterar senha",
      ),
    );
  }

  return response.json();
}


/* =========================================================
   VERIFICAÇÃO DO E-MAIL ATUAL
========================================================= */

export async function requestEmailVerification(): Promise<MessageResponse> {
  const response = await apiFetch(
    "/me/email-verification/request",
    {
      method: "POST",
    },
  );

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(
        response,
        "Erro ao enviar código de verificação",
      ),
    );
  }

  return response.json();
}


export async function confirmEmailVerification(
  code: string,
): Promise<UserResponse> {
  const response = await apiFetch(
    "/me/email-verification/confirm",
    {
      method: "POST",
      body: JSON.stringify({
        code,
      }),
    },
  );

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(
        response,
        "Erro ao verificar e-mail",
      ),
    );
  }

  const result: UserResponse =
    await response.json();

  if (result.user) {
    currentUser = result.user;
  }

  return result;
}


/* =========================================================
   SOLICITAR ALTERAÇÃO DE E-MAIL
========================================================= */

export async function requestEmailChange(data: {
  new_email: string;
  current_password: string;
}): Promise<MessageResponse> {
  const response = await apiFetch(
    "/me/email/change/request",
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(
        response,
        "Erro ao solicitar alteração de e-mail",
      ),
    );
  }

  return response.json();
}


/* =========================================================
   CONFIRMAR ALTERAÇÃO DE E-MAIL
========================================================= */

export async function confirmEmailChange(data: {
  new_email: string;
  code: string;
}): Promise<UserResponse> {
  const response = await apiFetch(
    "/me/email/change/confirm",
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(
        response,
        "Erro ao confirmar alteração de e-mail",
      ),
    );
  }

  const result: UserResponse =
    await response.json();

  if (result.user) {
    currentUser = result.user;
  }

  return result;
}


/* =========================================================
   ESQUECI MINHA SENHA
========================================================= */

export async function forgotPassword(
  email: string,
): Promise<MessageResponse> {
  const response = await apiFetch(
    "/forgot-password",
    {
      method: "POST",
      body: JSON.stringify({
        email,
      }),
    },
  );

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(
        response,
        "Erro ao solicitar recuperação de senha",
      ),
    );
  }

  return response.json();
}


/* =========================================================
   REDEFINIR SENHA
========================================================= */

export async function resetPassword(data: {
  email: string;
  code: string;
  new_password: string;
  confirm_password: string;
}): Promise<MessageResponse> {
  const response = await apiFetch(
    "/reset-password",
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(
        response,
        "Erro ao redefinir senha",
      ),
    );
  }

  return response.json();
}


/* =========================================================
   LOGOUT
========================================================= */

export async function logout() {
  const response = await apiFetch(
    "/logout",
    {
      method: "POST",
    },
  );

  clearAuth();

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(
        response,
        "Erro ao sair da conta",
      ),
    );
  }
}


/* =========================================================
   CACHE LOCAL
========================================================= */

export function getUser(): AuthUser | null {
  return currentUser;
}


export function setUser(
  user: AuthUser | null,
) {
  currentUser = user;
}


export function clearAuth() {
  currentUser = null;

  localStorage.removeItem(
    "menuflow_token",
  );

  localStorage.removeItem(
    "menuflow_user",
  );

  localStorage.removeItem(
    "menuflow_selected_restaurant",
  );
}