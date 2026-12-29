export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

export type ApiErrorResponse = {
  message?: string;
  code?: string;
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

// O provedor vincula o tratador à sessão atual, não à requisição mais recente.
let onExpired: (() => void) | null = null;

let onMasterPending: (() => void) | null = null;

export function watchSessionExpiry(handler: () => void, onPending?: () => void) {
  onExpired = handler;
  onMasterPending = onPending ?? null;
  return () => {
    if (onExpired === handler) {
      onExpired = null;
      onMasterPending = null;
    }
  };
}

export function isPrivatePage(pathname: string) {
  return /^\/(?:admin|master)(?:\/|$)/.test(pathname) &&
    !/^\/admin\/(?:login|esqueci-senha)(?:\/|$)/.test(pathname);
}

function isProtectedRequest(path: string) {
  return !/^\/(?:login|logout|forgot-password|reset-password|public|register)(?:[/?#]|$)/i.test(path);
}

export async function apiFetch(
  path: string,
  options: ApiFetchOptions = {},
) {
  const { skipJsonContentType, headers, body, ...rest } = options;

  const isFormData =
    typeof FormData !== "undefined" &&
    body instanceof FormData;

  const expired = typeof window !== "undefined" && isPrivatePage(window.location.pathname) &&
    isProtectedRequest(path) ? onExpired : null;
  const pending = expired ? onMasterPending : null;
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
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
    if (rest.signal?.aborted) throw error;
    console.error(`Erro de conexão com a API em ${path}:`, error);
    throw new ApiConnectionError();
  }

  // Apenas a primeira resposta da sessão atual pode invalidá-la.
  if (response.status === 401 && expired && expired === onExpired &&
      isPrivatePage(window.location.pathname)) {
    onExpired = null;
    onMasterPending = null;
    expired();
  } else if (response.status === 403 && pending && pending === onMasterPending) {
    // A sessão segue válida. Não consumir o corpo que o serviço ainda precisa ler.
    const data: ApiErrorResponse | null = await response.clone().json().catch(() => null);
    if (data?.code === "MASTER_EMAIL_REQUIRED" && pending === onMasterPending) pending();
  }
  return response;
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

  // Não exibir detalhes técnicos, dados de integração ou rastros de execução.
  if (backendMessage.length > 450 ||
      /(?:\b(?:TypeError|ReferenceError|SyntaxError|Prisma|Sequelize|SQLSTATE|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|EAI_AGAIN|stack trace|Bearer|access_token|api_key|password|authorization|exception)\b|\b(?:SELECT|INSERT INTO|UPDATE|DELETE FROM)\s|<\/?(?:html|body|script)\b|\n\s*at\s|https?:\/\/|\b(?:undefined|null)\b)/i.test(backendMessage)) {
    backendMessage = "";
  }

  if (response.status === 401) {
    return "Sua sessão expirou. Entre novamente para continuar.";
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