"use client";

import Image from "next/image";
import { useState } from "react";

export type PublicBanner = {
  id: string;
  image_url: string;
  mobile_image_url: string | null;
  desktop_is_active: boolean;
  mobile_is_active: boolean;
};

interface BannerProps {
  banners: PublicBanner[];
}

type CarouselBanner = {
  id: string;
  imageUrl: string;
};

function BannerCarousel({
  banners,
  variant,
}: {
  banners: CarouselBanner[];
  variant: "desktop" | "mobile";
}) {
  const [currentImage, setCurrentImage] = useState(0);

  if (banners.length === 0) {
    return null;
  }

  const safeCurrentImage = currentImage % banners.length;
  const currentBanner = banners[safeCurrentImage];

  function nextImage() {
    setCurrentImage((prev) => (prev + 1) % banners.length);
  }

  function previousImage() {
    setCurrentImage(
      (prev) => (prev - 1 + banners.length) % banners.length,
    );
  }

  const isMobile = variant === "mobile";

  return (
    <section
      className={
        isMobile
          ? "mx-auto max-w-6xl md:hidden"
          : "mx-auto hidden max-w-6xl md:block"
      }
    >
      <div
        className={
          isMobile
            ? "relative h-[240px] overflow-hidden rounded-md bg-zinc-300 sm:h-[320px]"
            : "relative h-[400px] overflow-hidden rounded-md bg-zinc-300"
        }
      >
        <Image
          src={currentBanner.imageUrl}
          alt="Banner do restaurante"
          fill
          sizes={
            isMobile
              ? "100vw"
              : "(max-width: 1200px) 100vw, 1152px"
          }
          className="object-cover"
          priority={safeCurrentImage === 0}
        />

        {banners.length > 1 && (
          <>
            <button
              type="button"
              onClick={previousImage}
              aria-label="Banner anterior"
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/40 px-3 py-2 text-white transition hover:bg-black/60 sm:left-4"
            >
              ‹
            </button>

            <button
              type="button"
              onClick={nextImage}
              aria-label="Próximo banner"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/40 px-3 py-2 text-white transition hover:bg-black/60 sm:right-4"
            >
              ›
            </button>
          </>
        )}

        {banners.length > 1 && (
          <div className="absolute bottom-4 left-1/2 flex max-w-[90%] -translate-x-1/2 flex-wrap justify-center gap-2">
            {banners.map((banner, index) => (
              <button
                key={banner.id}
                type="button"
                aria-label={`Ir para banner ${index + 1}`}
                onClick={() => setCurrentImage(index)}
                className={`h-2.5 w-2.5 rounded-full transition ${
                  safeCurrentImage === index
                    ? "bg-white"
                    : "bg-white/50"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default function Banner({ banners }: BannerProps) {
  const desktopBanners: CarouselBanner[] = banners
    .filter((banner) => banner.desktop_is_active)
    .map((banner) => ({
      id: banner.id,
      imageUrl: banner.image_url,
    }));

  const mobileBanners: CarouselBanner[] = banners
    .filter(
      (banner) =>
        banner.mobile_is_active &&
        Boolean(banner.mobile_image_url),
    )
    .map((banner) => ({
      id: banner.id,
      imageUrl: banner.mobile_image_url as string,
    }));

  if (
    desktopBanners.length === 0 &&
    mobileBanners.length === 0
  ) {
    return null;
  }

  return (
    <>
      <BannerCarousel
        banners={mobileBanners}
        variant="mobile"
      />

      <BannerCarousel
        banners={desktopBanners}
        variant="desktop"
      />
    </>
  );
}