export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

export type ApiErrorResponse = {
  message?: string;
};

type ApiFetchOptions = RequestInit & {
  skipJsonContentType?: boolean;
};

export class ApiConnectionError extends Error {
  constructor(
    message = "Não foi possível conectar ao Serviu. Verifique sua conexão e tente novamente.",
  ) {
    super(message);
    this.name = "ApiConnectionError";
  }
}

export async function apiFetch(
  path: string,
  options: ApiFetchOptions = {},
) {
  const { skipJsonContentType, headers, body, ...rest } = options;

  const isFormData =
    typeof FormData !== "undefined" &&
    body instanceof FormData;

  try {
    return await fetch(`${API_URL}${path}`, {
      ...rest,
      body,
      credentials: "include",
      headers: {
        ...(skipJsonContentType || isFormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...headers,
      },
    });
  } catch (error) {
    console.error(`Erro de conexão com a API em ${path}:`, error);
    throw new ApiConnectionError();
  }
}

export async function getApiErrorMessage(
  response: Response,
  fallback: string,
) {
  let backendMessage = "";

  try {
    const errorData: ApiErrorResponse = await response.json();
    backendMessage = errorData.message?.trim() ?? "";
  } catch {}

  if (response.status === 401) {
    return "Sua sessão expirou ou não foi carregada. Entre novamente para continuar.";
  }

  if (response.status === 403) {
    return backendMessage || "Você não tem permissão para realizar esta ação.";
  }

  if (response.status === 429) {
    return "Muitas tentativas em pouco tempo. Aguarde um momento e tente novamente.";
  }

  if (response.status >= 500) {
    return "O Serviu encontrou um problema ao processar sua solicitação. Tente novamente em instantes.";
  }

  if (backendMessage) {
    return backendMessage;
  }

  return fallback;
}