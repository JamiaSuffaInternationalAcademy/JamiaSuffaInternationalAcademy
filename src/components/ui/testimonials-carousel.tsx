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
    setIsBeginning(swiper.activeIndex === 0);
    setIsEnd(swiper.activeIndex >= swiper.slides.length - 1);
  };

  return (
    <div className="testimonials-carousel">
      <button className="testimonials-carousel-button testimonials-carousel-prev" type="button" aria-label="Show previous testimonial" disabled={isBeginning} onClick={() => swiperRef.current?.slidePrev()}>
        <ChevronLeft size={19} />
      </button>
      <Swiper className="testimonials-swiper" modules={[A11y]} slidesPerView={1} spaceBetween={14} onSwiper={syncNavigationState} onSlideChange={syncNavigationState}>
        {items.map((item, index) => (
          <SwiperSlide key={`${item.name}-${index}`}>
            <article className="testimonial-card">
              <Quote size={25} />
              <p>“{item.quote}”</p>
              <div>
                <Image src={item.image} alt="" width={48} height={48} />
                <span>— {item.name}</span>
              </div>
            </article>
          </SwiperSlide>
        ))}
      </Swiper>
      <button className="testimonials-carousel-button testimonials-carousel-next" type="button" aria-label="Show next testimonial" disabled={isEnd} onClick={() => swiperRef.current?.slideNext()}>
        <ChevronRight size={19} />
      </button>
    </div>
  );
}
