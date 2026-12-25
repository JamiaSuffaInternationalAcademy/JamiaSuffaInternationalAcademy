'use client';

import Image from "next/image";
import { motion } from "framer-motion";

const galleryItems = [
  { src: "/gallery-01-campus.webp", alt: "Campus view 1" },
  { src: "/gallery-02-library.webp", alt: "Library" },
  { src: "/gallery-03-tree-lined-walkway.webp", alt: "Tree lined walkway" },
  { src: "/gallery-04-classroom.webp", alt: "Classroom" },
  { src: "/gallery-05-video-poster.webp", alt: "Video poster" },
];

export default function Gallery() {
  return (
    <section className="py-24 bg-navy text-ivory">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-serif text-antique-gold mb-4">Gallery</h2>
          <p className="text-navy/60 max-w-2xl mx-auto">
            A glimpse of campus life and student activities.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {galleryItems.map((item) => (
            <motion.a
              key={item.src}
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.2 }}
              href={item.src}
              className="relative block aspect-square rounded-lg overflow-hidden cursor-pointer"
            >
              <Image
                src={item.src}
                alt={item.alt}
                width={500}
                height={400}
                className="w-full h-full object-cover transition-transform duration-300"
              />
            </motion.a>
          ))}
        </div>
      </div>
    </section>
  );
}
