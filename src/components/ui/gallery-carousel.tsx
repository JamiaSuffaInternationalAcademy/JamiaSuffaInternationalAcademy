'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { A11y, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperInstance } from 'swiper';
import 'swiper/css';
import 'swiper/css/pagination';

type GalleryItem = {
  src: string;
  alt: string;
};

type GalleryCarouselProps = {
  items: GalleryItem[];
  onSelect: (item: GalleryItem) => void;
};

export default function GalleryCarousel({ items, onSelect }: GalleryCarouselProps) {
  const swiperRef = useRef<SwiperInstance | null>(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);

  const syncNavigationState = (swiper: SwiperInstance) => {
    swiperRef.current = swiper;
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  };

  return (
    <div className="gallery-carousel-frame">
      <button className="gallery-carousel-button gallery-carousel-prev" type="button" aria-label="Show previous campus image" disabled={isBeginning} onClick={() => swiperRef.current?.slidePrev()}>
        <ChevronLeft size={20} />
      </button>
      <Swiper
        className="gallery-swiper"
        modules={[Pagination, A11y]}
        slidesPerView={1}
        spaceBetween={14}
        pagination={{ clickable: true }}
        onSwiper={syncNavigationState}
        onSlideChange={syncNavigationState}
        watchSlidesProgress
        breakpoints={{
          640: { slidesPerView: 2, spaceBetween: 16 },
          1024: { slidesPerView: 3, spaceBetween: 18 },
          1280: { slidesPerView: 3, spaceBetween: 20 },
        }}
      >
        {items.map((item) => (
          <SwiperSlide className="gallery-slide" key={item.src}>
            <button className="gallery-tile" onClick={() => onSelect(item)} aria-label={`Open ${item.alt}`}>
              <Image src={item.src} alt={item.alt} fill sizes="(max-width: 639px) 92vw, (max-width: 1023px) 48vw, 32vw" />
            </button>
          </SwiperSlide>
        ))}
      </Swiper>
      <button className="gallery-carousel-button gallery-carousel-next" type="button" aria-label="Show next campus image" disabled={isEnd} onClick={() => swiperRef.current?.slideNext()}>
        <ChevronRight size={20} />
      </button>
    </div>
  );
}
