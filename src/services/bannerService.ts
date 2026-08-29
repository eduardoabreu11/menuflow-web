import { apiFetch, getApiErrorMessage } from "./api";

export type Banner = {
  id: string;
  restaurant_id: string;
  image_url: string;
  mobile_image_url: string | null;
  available_weekdays: number[];
  is_active: boolean;
  desktop_is_active: boolean;
  mobile_is_active: boolean;
  created_at: string;
  updated_at: string;
};

type CreateBannerData = {
  restaurant_id: string;
  image_url: string;
  mobile_image_url?: string | null;
  available_weekdays?: number[];
  desktop_is_active?: boolean;
  mobile_is_active?: boolean;
};

type UpdateBannerData = {
  image_url?: string;
  mobile_image_url?: string | null;
  available_weekdays?: number[];
  desktop_is_active?: boolean;
  mobile_is_active?: boolean;
};

export async function getBanners(
  restaurantId: string,
): Promise<Banner[]> {
  const response = await apiFetch(
    `/banners?restaurant_id=${encodeURIComponent(restaurantId)}`,
    {
      method: "GET",
    },
  );

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(
        response,
        "Erro ao buscar banners",
      ),
    );
  }

  return response.json();
}

export async function createBanner(
  data: CreateBannerData,
): Promise<Banner> {
  const response = await apiFetch("/banners", {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(
        response,
        "Erro ao criar banner",
      ),
    );
  }

  return response.json();
}

export async function updateBanner(
  id: string,
  data: UpdateBannerData,
): Promise<Banner> {
  const response = await apiFetch(`/banners/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(
        response,
        "Erro ao atualizar banner",
      ),
    );
  }

  return response.json();
}

export async function deleteBanner(
  id: string,
): Promise<void> {
  const response = await apiFetch(`/banners/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(
        response,
        "Erro ao excluir banner",
      ),
    );
  }
}