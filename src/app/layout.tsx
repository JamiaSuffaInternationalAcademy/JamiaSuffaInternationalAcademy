import "./globals.css";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import NoticePopup from "@/components/notices/notice-popup";
import { getSiteSettings } from "@/lib/cms";

const inter = Inter({ subsets: ["latin"] });

export const instant = false;

function absoluteUrl(value: string, base: string) {
  try {
    return new URL(value, base).toString();
  } catch {
    return value;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const siteUrl = settings.seo.siteUrl.replace(/\/$/, "");
  const ogImage = settings.seo.defaultOgImage || "/hero-campus-students.webp";
  const logo = settings.logoUrl || "/logo-Photoroom.png";

  return {
    metadataBase: new URL(siteUrl),
    title: settings.seo.defaultTitle,
    description: settings.seo.defaultDescription,
    keywords: [settings.shortName, "Islamic academy", "Islamic education", "New Delhi school"],
    icons: {
      icon: [{ url: logo, type: "image/png" }],
      shortcut: [{ url: logo, type: "image/png" }],
      apple: [{ url: logo, type: "image/png" }],
    },
    openGraph: {
      title: settings.seo.defaultTitle,
      description: settings.seo.defaultDescription,
      url: siteUrl,
      siteName: settings.academyName,
      type: "website",
      images: [{ url: ogImage, alt: settings.academyName }],
    },
    twitter: {
      card: "summary_large_image",
      title: settings.seo.defaultTitle,
      description: settings.seo.defaultDescription,
      images: [ogImage],
    },
    robots: settings.seo.allowIndexing
      ? { index: true, follow: true }
      : { index: false, follow: false },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getSiteSettings();
  const siteUrl = settings.seo.siteUrl.replace(/\/$/, "");
  const sameAs = [settings.socials.instagram, settings.socials.facebook, settings.socials.youtube].filter(Boolean);

  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={inter.className} suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'EducationalOrganization',
              name: settings.academyName,
              alternateName: settings.shortName,
              brand: { '@type': 'Brand', name: settings.academyName },
              parentOrganization: { '@type': 'Organization', name: settings.trustName },
              email: settings.contact.email,
              telephone: settings.contact.phone,
              description: settings.seo.defaultDescription,
              url: settings.contact.website || siteUrl,
              logo: absoluteUrl(settings.logoUrl || '/logo-Photoroom.png', siteUrl),
              address: {
                '@type': 'PostalAddress',
                streetAddress: settings.contact.address,
                addressLocality: 'New Delhi, South Delhi',
                postalCode: '110062',
                addressCountry: 'IN',
              },
              sameAs,
            }),
          }}
        />
        {children}
        <Suspense fallback={null}><NoticePopup /></Suspense>
      </body>
    </html>
  );
}
