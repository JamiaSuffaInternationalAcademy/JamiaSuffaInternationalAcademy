'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { A11y } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperInstance } from 'swiper';
import { ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import 'swiper/css';

type TestimonialItem = {
  quote: string;
  name: string;
  image: string;
  role?: string;
};

type TestimonialsCarouselProps = {
  items: TestimonialItem[];
};

export default function TestimonialsCarousel({ items }: TestimonialsCarouselProps) {
  const swiperRef = useRef<SwiperInstance | null>(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);

  const syncNavigationState = (swiper: SwiperInstance) => {
    swiperRef.current = swiper;
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  };

  return (
    <div className="testimonials-carousel">
      <button className="testimonials-carousel-button testimonials-carousel-prev" type="button" aria-label="Show previous testimonial" disabled={isBeginning} onClick={() => swiperRef.current?.slidePrev()}>
        <ChevronLeft size={22} aria-hidden="true" />
      </button>
      <Swiper className="testimonials-swiper" modules={[A11y]} slidesPerView={1} spaceBetween={14} breakpoints={{ 640: { slidesPerView: 2, spaceBetween: 16 }, 1024: { slidesPerView: 3, spaceBetween: 18 } }} onSwiper={syncNavigationState} onSlideChange={syncNavigationState} onResize={syncNavigationState}>
        {items.map((item, index) => (
          <SwiperSlide key={`${item.name}-${index}`}>
            <article className="testimonial-card">
              <Quote size={25} />
              <p>“{item.quote}”</p>
              <div>
                <Image src={item.image} alt="" width={48} height={48} />
                <span>— {item.name}{item.role ? ` · ${item.role}` : ''}</span>
              </div>
            </article>
          </SwiperSlide>
        ))}
      </Swiper>
      <button className="testimonials-carousel-button testimonials-carousel-next" type="button" aria-label="Show next testimonial" disabled={isEnd} onClick={() => swiperRef.current?.slideNext()}>
        <ChevronRight size={22} aria-hidden="true" />
      </button>
    </div>
  );
}
