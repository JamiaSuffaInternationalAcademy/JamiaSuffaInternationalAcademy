"use client";

import { useState } from "react";
import Link from "next/link";
import { Moon, Sun, Menu, X } from "lucide-react";

import { motion } from "framer-motion";
import Image from "next/image";
import { siteConfig } from "@/lib/site-config";

const NavLinks = [
  { href: "/about-us", label: "About Us" },
  { href: "/academics", label: "Academics" },
  { href: "/programs", label: "Programs" },
  { href: "/gallery", label: "Gallery" },
  { href: "/admissions", label: "Admissions" },
  { href: "/contact", label: "Contact" },
];

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const menuTransform = isMenuOpen ? "translate-x-0" : "-translate-x-full";

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 bg-opacity-80 backdrop-blur-md border-b border-navy/30"
      style={{ backgroundColor: "#0A0E2A" }}
    >
      <div className="max-w-7xl mx-auto h-16 flex items-center justify-between px-6">
        <Link
          href="/"
          className="flex items-center gap-2"
        >
          <Image
            src="/logo-Photoroom.png"
            alt={siteConfig.academyName}
            width={40}
            height={40}
            className="object-contain"
          />
          <span className="brand-name old-brand-name"><span>{siteConfig.shortName}</span><strong>International Academy ™</strong><small>{siteConfig.trustName}</small></span>
        </Link>

        <ul className="hidden md:flex items-center gap-8">
          {NavLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="text-navy hover:text-antique-gold transition-colors text-lg"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="md:hidden flex items-center gap-2">
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-2 cursor-pointer"
            aria-label="Open menu"
          >
            <Moon className="w-5 h-5 text-navy" />
          </button>
        </div>

        <div
          className={`fixed inset-0 top-0 right-0 w-80 h-full bg-navy transform transition-transform duration-300 ease-out ${menuTransform} z-40`}
          aria-modal={true}
        >
          <ul className="flex flex-col h-full py-12 gap-6 px-4 text-2xl">
            {NavLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-navy hover:text-antique-gold transition-colors"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <button
                onClick={() => setIsMenuOpen(false)}
                className="mt-auto text-right text-antique-gold hover:text-navy transition-colors"
              >
                Close
              </button>
            </li>
          </ul>
        </div>
      </div>

      <motion.div
        className={`fixed inset-0 top-0 right-0 w-80 h-full bg-navy transform transition-transform duration-300 ease-out ${menuTransform} z-40`}
        aria-label="Mobile menu"
      >
        <ul className="flex flex-col h-full py-12 gap-6 px-4 text-2xl">
          {NavLinks.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="text-navy hover:text-antique-gold transition-colors"
              >
                {link.label}
              </a>
            </li>
          ))}
          <li>
            <button
              onClick={() => setIsMenuOpen(false)}
              className="mt-auto text-right text-antique-gold hover:text-navy transition-colors"
            >
              Close
            </button>
          </li>
        </ul>
      </motion.div>
    </nav>
  );
}
