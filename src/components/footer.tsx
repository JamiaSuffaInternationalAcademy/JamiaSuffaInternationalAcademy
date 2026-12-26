'use client';

import Image from "next/image";
import { motion } from "framer-motion";
import { siteConfig } from "@/lib/site-config";

export default function Footer() {
  return (
    <footer className="bg-navy py-20 border-t border-antique-gold/30">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-12 mb-12">
          <div>
            <Image
              src="/logo-Photoroom.png"
              alt={siteConfig.academyName}
              width={40}
              height={40}
              className="object-contain mb-4"
            />
            <span className="text-2xl font-serif text-ivory">{siteConfig.academyName}</span>
            <span className="block text-antique-gold text-sm">{siteConfig.trustName}</span>
            <p className="text-navy/60 text-sm mt-4">
              Providing quality Islamic education since 1995.
            </p>
          </div>

          <div>
            <h4 className="text-antique-gold mb-4">Quick Links</h4>
            <ul className="space-y-3 text-navy/70 text-sm">
              <li><a href="#" className="hover:text-antique-gold transition-colors">Home</a></li>
              <li><a href="/about-us" className="hover:text-antique-gold transition-colors">About Us</a></li>
              <li><a href="/academics" className="hover:text-antique-gold transition-colors">Academics</a></li>
              <li><a href="/programs" className="hover:text-antique-gold transition-colors">Programs</a></li>
              <li><a href="/gallery" className="hover:text-antique-gold transition-colors">Gallery</a></li>
              <li><a href="/admissions" className="hover:text-antique-gold transition-colors">Admissions</a></li>
              <li><a href="/contact" className="hover:text-antique-gold transition-colors">Contact</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-antique-gold mb-4">Contact</h4>
            <ul className="space-y-3 text-navy/70 text-sm">
              <li><a href={siteConfig.phoneHref}>{siteConfig.phone}</a></li>
              <li><a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a></li>
              <li><a href={siteConfig.maps} target="_blank" rel="noreferrer">{siteConfig.address}</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-antique-gold mb-4">Subscribe</h4>
            <p className="text-navy/60 text-sm">Stay updated with our latest news and events.</p>
            <form className="flex gap-2 mt-4">
              <input
                type="email"
                placeholder="your email"
                className="flex-1 px-4 py-2 border border-navy/50 rounded-lg bg-navy text-ivory focus:outline-none focus:ring-2 focus:ring-antique-gold"
              />
              <button type="submit" className="px-5 py-2 bg-antique-gold text-navy font-semibold rounded-full">
                Subscribe
              </button>
            </form>
          </div>
        </div>

        <div className="pt-8 border-t border-antique-gold/30 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-navy/60 text-sm">© {siteConfig.copyrightYear} {siteConfig.academyName}. All rights reserved.</p>
          <div className="flex gap-6 text-navy/60 text-sm">
            <a href="#" className="hover:text-antique-gold transition-colors">
              Privacy Policy
            </a>
            <a href="#" className="hover:text-antique-gold transition-colors">
              Terms of Use
            </a>
          </div>
        </div>
      </div>

      {/* Gold footer mosque wave */}
      <div className="mt-8">
        <Image
          src="/gold-footer-mosque-wave.png"
          alt="Footer mosque wave"
          width={1400}
          height={200}
          className="w-full h-auto object-cover"
        />
      </div>
    </footer>
  );
}
