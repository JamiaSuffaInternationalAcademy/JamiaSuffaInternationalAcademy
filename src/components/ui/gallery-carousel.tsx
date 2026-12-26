'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { A11y, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperInstance } from 'swiper';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/pagination';

export type GalleryCarouselItem = {
  src: string;
  alt: string;
  mediaType?: 'image' | 'video';
};

type GalleryCarouselProps = {
  items: GalleryCarouselItem[];
  onSelect: (item: GalleryCarouselItem) => void;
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
      <button className="gallery-carousel-button gallery-carousel-prev" type="button" aria-label="Show previous campus media" disabled={isBeginning} onClick={() => swiperRef.current?.slidePrev()}>
        <ChevronLeft size={22} aria-hidden="true" />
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
        {items.map((item, index) => (
          <SwiperSlide className="gallery-slide" key={`${item.src}-${index}`}>
            <button className={`gallery-tile${item.mediaType === 'video' ? ' is-video' : ''}`} onClick={() => onSelect(item)} aria-label={`Open ${item.mediaType === 'video' ? 'video' : 'image'}: ${item.alt}`}>
              {item.mediaType === 'video' ? (
                <>
                  <video muted loop playsInline preload="metadata" src={item.src} aria-hidden="true" />
                  <span className="gallery-video-badge" aria-hidden="true"><Play size={15} fill="currentColor" /></span>
                </>
              ) : (
                <Image src={item.src} alt={item.alt} fill sizes="(max-width: 639px) 92vw, (max-width: 1023px) 48vw, 32vw" />
              )}
            </button>
          </SwiperSlide>
        ))}
      </Swiper>
      <button className="gallery-carousel-button gallery-carousel-next" type="button" aria-label="Show next campus media" disabled={isEnd} onClick={() => swiperRef.current?.slideNext()}>
        <ChevronRight size={22} aria-hidden="true" />
      </button>
    </div>
  );
}
