import Link from "next/link";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faFacebookF,
  faInstagram,
  faWhatsapp,
} from "@fortawesome/free-brands-svg-icons";

import {
  Mail,
  Phone,
  MapPin,
  ArrowRight,
} from "lucide-react";

const shopLinks = [
  { label: "Rings", href: "/categories/rings" },
  { label: "Earrings", href: "/categories/earrings" },
  { label: "Necklaces", href: "/categories/necklaces" },
  { label: "Bracelets", href: "/categories/bracelets" },
  { label: "All Jewellery", href: "/" },
];

const companyLinks = [
  { label: "About Us", href: "/about-us" },
  { label: "Contact Us", href: "/contact" },
  { label: "Terms & Conditions", href: "/terms-and-conditions" },
  { label: "Privacy Policy", href: "/privacy-policy" },
];

export default function Footer() {
  return (
    <footer className="bg-[#30201F] text-white">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <Link
              href="/"
              className="inline-block text-2xl font-serif tracking-wide text-[#D6B58B]"
            >
              Sanketbhai Jewellery
            </Link>

            <p className="mt-4 max-w-xs text-sm leading-7 text-white/70">
              Discover timeless elegance and beautiful jewellery crafted
              to make every moment special.
            </p>

            {/* Social Media */}
            <div className="mt-6 flex items-center gap-5">
              <Link
                href="https://www.facebook.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="text-white/70 transition hover:text-[#D6B58B]"
              >
                <FontAwesomeIcon
                  icon={faFacebookF}
                  className="h-5 w-5"
                />
              </Link>

              <Link
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="text-white/70 transition hover:text-[#D6B58B]"
              >
                <FontAwesomeIcon
                  icon={faInstagram}
                  className="h-5 w-5"
                />
              </Link>

              <Link
                href="https://wa.me/91XXXXXXXXXX"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="text-white/70 transition hover:text-[#D6B58B]"
              >
                <FontAwesomeIcon
                  icon={faWhatsapp}
                  className="h-5 w-5"
                />
              </Link>
            </div>
          </div>

          {/* Shop */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-[#D6B58B]">
              Shop
            </h3>

            <ul className="mt-5 space-y-3">
              {shopLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-white/70 transition hover:text-[#D6B58B]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-[#D6B58B]">
              Company
            </h3>

            <ul className="mt-5 space-y-3">
              {companyLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-white/70 transition hover:text-[#D6B58B]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-[#D6B58B]">
              Contact Us
            </h3>

            <ul className="mt-5 space-y-4">
              <li className="flex items-start gap-3 text-sm text-white/70">
                <Mail
                  size={17}
                  className="mt-0.5 shrink-0 text-[#D6B58B]"
                />
                <span>Email: Add your business email</span>
              </li>

              <li className="flex items-start gap-3 text-sm text-white/70">
                <Phone
                  size={17}
                  className="mt-0.5 shrink-0 text-[#D6B58B]"
                />
                <span>Phone: Add your business number</span>
              </li>

              <li className="flex items-start gap-3 text-sm text-white/70">
                <MapPin
                  size={17}
                  className="mt-0.5 shrink-0 text-[#D6B58B]"
                />
                <span>Address: Add your business address</span>
              </li>
            </ul>

            <Link
              href="/contact"
              className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#D6B58B] transition hover:gap-3"
            >
              Get in touch
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 border-t border-white/10 pt-6">
          <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
            <p className="text-xs text-white/50">
              © 2026 Sanketbhai Jewellery. All rights reserved.
            </p>

            <p className="text-xs text-white/50">
              Crafted with elegance.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}