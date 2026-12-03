import { Link } from "react-router-dom";
import { usePortfolio } from "../context/PortfolioContext";

export default function Header() {
  const { profile, settings } = usePortfolio();
  const navLinks = [
    { label: settings.navAboutLabel || "About", href: "#about" },
    { label: settings.navSkillsLabel || "Skills", href: "#skills" },
    {
      label: settings.navEducationLabel || "Education",
      href: "#experience",
    },
    { label: settings.navProjectsLabel || "Projects", href: "#projects" },
    { label: settings.navBlogLabel || "Blog", href: "/blog" },
    { label: settings.navContactLabel || "Contact", href: "#contact" },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-6 py-4 sm:px-10">
      <a
        href="#top"
        className="font-display text-xl tracking-tight text-(--color-canvas) mix-blend-difference"
      >
        {profile.name.toUpperCase()}
      </a>
      <nav className="hidden gap-7 sm:flex">
        {navLinks.map((link) =>
          link.href.startsWith("/") ? (
            <Link
              key={link.href}
              to={link.href}
              className="font-body text-sm font-medium text-(--color-canvas) mix-blend-difference transition-opacity hover:opacity-70 focus-visible:ring-2 focus-visible:ring-(--color-canvas) focus-visible:outline-none"
            >
              {link.label}
            </Link>
          ) : (
            <a
              key={link.href}
              href={link.href}
              className="font-body text-sm font-medium text-(--color-canvas) mix-blend-difference transition-opacity hover:opacity-70 focus-visible:ring-2 focus-visible:ring-(--color-canvas) focus-visible:outline-none"
            >
              {link.label}
            </a>
          ),
        )}
      </nav>
    </header>
  );
}
