import { apiFetch, getApiErrorMessage } from "./api";

export type Restaurant = {
  id: string;
  owner_user_id: string;
  plan_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  whatsapp: string | null;
  phone: string | null;
  address: string | null;
  opening_hours: string | null;
  status: "ACTIVE" | "BLOCKED" | "INACTIVE";
  created_at: string;
  updated_at: string;
};

type CreateRestaurantData = {
  owner_user_id?: string;
  name: string;
  slug: string;
  description?: string;
};

type UpdateRestaurantData = {
  name?: string;
  slug?: string;
  description?: string | null;
  logo_url?: string | null;
  whatsapp?: string | null;
  phone?: string | null;
  address?: string | null;
  opening_hours?: string | null;
};

const SELECTED_RESTAURANT_KEY = "menuflow_selected_restaurant";

export async function getRestaurants(): Promise<Restaurant[]> {
  const response = await apiFetch("/restaurants", {
    method: "GET",
  });

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(response, "Erro ao buscar restaurantes"),
    );
  }

  return response.json();
}

export async function getMyRestaurants(): Promise<Restaurant[]> {
  return getRestaurants();
}

export async function createRestaurant(data: CreateRestaurantData) {
  const response = await apiFetch("/restaurants", {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(response, "Erro ao criar restaurante"),
    );
  }

  return response.json();
}

const restaurantFieldHints = {
  name: "Informe um nome de 2 a 100 caracteres.",
  slug: "Use de 2 a 80 caracteres: letras minúsculas, números e hífens entre palavras.",
  phone: "Revise o telefone. Use de 8 a 20 caracteres ou deixe em branco.",
  whatsapp: "Revise o WhatsApp. Use de 8 a 20 caracteres ou deixe em branco.",
  address: "O endereço deve ter até 200 caracteres.",
  opening_hours: "O horário de funcionamento deve ter até 150 caracteres.",
  description: "A descrição deve ter até 500 caracteres.",
} as const;

type RestaurantField = keyof typeof restaurantFieldHints;
export type RestaurantFieldErrors = Partial<Record<RestaurantField, string>>;

export class RestaurantValidationError extends Error {
  readonly fields: RestaurantFieldErrors;
  readonly general: string;

  constructor(fields: RestaurantFieldErrors, message: string, general = "") {
    super(message);
    this.name = "RestaurantValidationError";
    this.fields = fields;
    this.general = general;
  }
}

async function restaurantUpdateError(response: Response) {
  const message = await getApiErrorMessage(response.clone(), "Não foi possível atualizar o restaurante.");
  if (response.status !== 400 && response.status !== 409) return new Error(message);

  if (/^Slug já cadastrado(?: para este proprietário)?[.!]?$/i.test(message)) {
    const slug = "Outro restaurante desta conta já usa esse nome de link. Escolha outro.";
    return new RestaurantValidationError({ slug }, slug);
  }

  const body = await response.json().catch(() => null);
  if (!Array.isArray(body?.issues) || !body.issues.length) {
    return new Error(message === "Erro de validação"
      ? "A API recusou os dados sem indicar o campo. Confira os dados e tente novamente."
      : message);
  }
  const fields: RestaurantFieldErrors = {};
  let general = "";
  for (const issue of body.issues) {
    const key = issue?.field;
    if (key === "logo_url") {
      general = "O logo salvo é inválido. Confira a imagem em Cardápio → Dados do restaurante.";
    } else if (typeof key === "string" && Object.prototype.hasOwnProperty.call(restaurantFieldHints, key)) {
      const field = key as RestaurantField;
      const reason = typeof issue.message === "string" ? issue.message : "";
      const label = field === "whatsapp" ? "WhatsApp" : "Telefone";
      if ((field === "phone" || field === "whatsapp") && reason.includes("apenas números")) {
        fields[field] = label + ": use apenas números, espaços, +, hífens ou parênteses.";
      } else if ((field === "phone" || field === "whatsapp") && reason.includes("mínimo 8")) {
        fields[field] = label + ": informe pelo menos 8 caracteres ou deixe em branco.";
      } else if ((field === "phone" || field === "whatsapp") && reason.includes("máximo 20")) {
        fields[field] = label + ": use no máximo 20 caracteres.";
      } else {
        fields[field] = restaurantFieldHints[field];
      }
    } else {
      general ||= "Não foi possível validar os dados do restaurante. Recarregue a página e tente novamente.";
    }
  }
  const details = [...Object.values(fields), general].filter(Boolean).join(" ");
  return details ? new RestaurantValidationError(fields, details, general) : new Error(message);
}

export async function updateRestaurant(
  id: string,
  data: UpdateRestaurantData,
): Promise<Restaurant> {
  const response = await apiFetch(`/restaurants/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw await restaurantUpdateError(response);
  }

  return response.json();
}

export function saveSelectedRestaurant(restaurant: Restaurant) {
  if (typeof window === "undefined") return;

  localStorage.setItem(
    SELECTED_RESTAURANT_KEY,
    JSON.stringify(restaurant),
  );
}

export function getSelectedRestaurant(): Restaurant | null {
  if (typeof window === "undefined") return null;

  const restaurant = localStorage.getItem(SELECTED_RESTAURANT_KEY);

  if (!restaurant) return null;

  try {
    return JSON.parse(restaurant);
  } catch {
    clearSelectedRestaurant();
    return null;
  }
}

export function clearSelectedRestaurant() {
  if (typeof window === "undefined") return;

  localStorage.removeItem(SELECTED_RESTAURANT_KEY);
}

export async function getRestaurantById(id: string): Promise<Restaurant> {
  const response = await apiFetch(`/restaurants/${id}`, {
    method: "GET",
  });

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(response, "Erro ao buscar restaurante"),
    );
  }

  return response.json();
}

export async function blockRestaurant(id: string): Promise<Restaurant> {
  const response = await apiFetch(`/restaurants/${id}/block`, {
    method: "PATCH",
  });

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(response, "Erro ao bloquear restaurante"),
    );
  }

  return response.json();
}

export async function activateRestaurant(id: string): Promise<Restaurant> {
  const response = await apiFetch(`/restaurants/${id}/activate`, {
    method: "PATCH",
  });

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(response, "Erro ao ativar restaurante"),
    );
  }

  return response.json();
}

export async function deleteRestaurant(id: string): Promise<void> {
  const response = await apiFetch(`/restaurants/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(response, "Erro ao excluir restaurante"),
    );
  }
}