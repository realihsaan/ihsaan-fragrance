"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { money } from "./catalog";
import { useStore } from "./store-context";

function ThemeIcon() {
  return (
    <>
      <svg className="theme-icon theme-icon-sun" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" />
      </svg>
      <svg className="theme-icon theme-icon-moon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.2 14.4A8.4 8.4 0 0 1 9.6 3.8 8.4 8.4 0 1 0 20.2 14.4Z" />
      </svg>
    </>
  );
}

function Logo({ footer = false }) {
  return (
    <Link className="logo" href="/" aria-label="Maison Ihsaan Ali home">
      <Image
        className="logo-mark logo-mark-cream"
        src="/assets/images/logo-ring.png"
        alt="Maison Ihsaan Ali — Crafted Emotions"
        width={footer ? 64 : 76}
        height={footer ? 64 : 76}
        priority={!footer}
        unoptimized
      />
      <Image
        className="logo-mark logo-mark-ink"
        src="/assets/images/logo-ring-ink.png"
        alt=""
        width={footer ? 64 : 76}
        height={footer ? 64 : 76}
        unoptimized
        aria-hidden="true"
      />
      <span className="logo-text-wrap">
        <span className="logo-main-title">Ihsaan Ali</span>
        <span className="logo-sub-tag">Maison · Haute Parfumerie</span>
      </span>
    </Link>
  );
}

export function SiteChrome({ children }) {
  const { items, itemCount, wishlist, user, toast, products, setQuantity } = useStore();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [newsletterMessage, setNewsletterMessage] = useState("");
  const [theme, setTheme] = useState("dark");

  useEffect(() => {
    if (typeof document === "undefined") return;
    const current = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    setTheme(current);
    const onStorage = (event) => {
      if (event.key !== "ia-theme") return;
      const next = event.newValue === "light" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      setTheme(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function toggleTheme() {
    if (typeof document === "undefined") return;
    const next = theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("ia-theme", next);
    } catch (error) {}
    setTheme(next);
  }

  // Sync mobile sidebar drawer DOM with React state
  useEffect(() => {
    if (typeof document === "undefined") return;
    const drawer = document.getElementById("mobileNavDrawer");
    const veil = document.getElementById("mobileNavVeil");
    const btn = document.getElementById("menuBtn");
    if (menuOpen) {
      drawer?.classList.add("active");
      veil?.classList.add("active");
      btn?.classList.add("is-open");
      document.body.classList.add("modal-open");
    } else {
      drawer?.classList.remove("active");
      veil?.classList.remove("active");
      btn?.classList.remove("is-open");
      if (!drawerOpen) {
        document.body.classList.remove("modal-open");
      }
    }
  }, [menuOpen, drawerOpen]);
  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    return term
      ? products.filter((product) => `${product.name} ${product.tag} ${product.desc}`.toLowerCase().includes(term))
      : [];
  }, [products, query]);

  if (pathname.startsWith("/admin")) return children;

  async function subscribe(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = new FormData(event.currentTarget).get("email")?.toString().trim() || "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setNewsletterMessage("Enter a valid email address.");
      return;
    }
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We couldn’t save your subscription.");
      setNewsletterMessage(result.existing ? "You’re already on the list." : "Thank you. You’re on the list.");
      form.reset();
    } catch (error) {
      setNewsletterMessage(error.message || "We couldn’t save your subscription.");
    }
  }

  return (
    <>
      <header className="top solid" id="hd">
        <div className="bar">
          <Logo />
          <nav id="desktopNav" className="top-desktop-nav cap" aria-label="Desktop Navigation">
            <Link href="/shop">Perfumes</Link>
            <Link href="/story">Our Story</Link>
            <Link href="/track">Track Order</Link>
            <Link href="/contact">Contact Us</Link>
          </nav>
          <div className="tools">
            <div className="sbox">
              <input
                type="search"
                placeholder="Search perfumes..."
                aria-label="Search products"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && query.trim()) {
                    window.location.href = `/shop?q=${encodeURIComponent(query.trim())}`;
                  }
                  if (event.key === "Escape") setQuery("");
                }}
              />
              <svg className="i" aria-hidden="true" viewBox="0 0 24 24">
                <circle cx="10" cy="10" r="7" />
                <path d="m15 15 7 7" />
              </svg>
              {query.trim() && (
                <div className="search-results">
                  {results.length ? results.map((product) => (
                    <Link key={product.id} href={`/product?id=${product.id}`} onClick={() => setQuery("")}>
                      <b>{product.name}</b>
                      <span>{money(product.price)}</span>
                    </Link>
                  )) : <div className="res">No matches. Try “Imperial Blanc”.</div>}
                </div>
              )}
            </div>
            <button
              type="button"
              className="theme-toggle header-theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
              aria-pressed={theme === "light"}
            >
              <ThemeIcon />
            </button>
            <Link className="hbtn cap luxury-wish-btn" href="/wishlist" aria-label={`Wishlist, ${wishlist.length} items`}>
              <svg className="wish-heart-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20.3 4.9 13.2a4.7 4.7 0 0 1 0-6.6 4.6 4.6 0 0 1 6.5 0l.6.6.6-.6a4.6 4.6 0 0 1 6.5 0 4.7 4.7 0 0 1 0 6.6L12 20.3Z" />
              </svg>
              {wishlist.length > 0 && <span className="wish-badge">{wishlist.length}</span>}
            </Link>
            <Link className="hbtn cap account-link" href="/account" aria-label="My account">
              <svg className="account-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="3.6" />
                <path d="M4.8 20.2c.9-3.6 3.7-5.6 7.2-5.6s6.3 2 7.2 5.6" />
              </svg>
              <span className="account-label">{user?.user_metadata?.full_name?.split(" ")[0] || user?.email?.split("@")[0] || "Account"}</span>
            </Link>
            <button id="cartBtn" className="cartbtn cap luxury-cart-btn" type="button" onClick={() => setDrawerOpen(true)}>
              <svg className="cart-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 8h12l-1 12H7L6 8Z" />
                <path d="M9 10V6a3 3 0 0 1 6 0v4" />
              </svg>
              <span className="cart-label">Cart</span>
              <span className="cart-gold-badge">{itemCount}</span>
            </button>
            <button
              id="menuBtn"
              type="button"
              className={`luxury-menu-btn ${menuOpen ? "is-open" : ""}`}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              aria-controls="mobileNavDrawer"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setMenuOpen((open) => !open);
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setMenuOpen((open) => !open);
              }}
            >
              <svg className="menu-icon-svg" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" style={{ pointerEvents: "none" }}>
                {menuOpen ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>
      </header>
      {children}
      <footer id="footer">
        <div className="footer-top-grid wrap">
          <div className="footer-brand-column">
            <Logo footer />
            <p className="footer-brand-desc">
              Haute parfumerie hand-blended in Lahore with pure French concentrates.
            </p>
            <div className="footer-socials" aria-label="Follow Maison Ihsaan Ali">
              <a
                href="https://www.instagram.com/missionehsanali?fqnt=bDZwbHlnNXJkMzI1"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                title="Instagram"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/share/1EZrMDbDnt/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                title="Facebook"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
                  <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5H17V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8.2v3h2.6V21h2.7z" />
                </svg>
              </a>
              <a
                href="https://www.tiktok.com/@missionehsaanali?_r=1&_t=ZS-9CKw6VnG2io"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                title="TikTok"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
                  <path d="M16.2 3c.3 2.1 1.5 3.7 3.6 4v3c-1.3 0-2.5-.4-3.6-1.1v6.2c0 3.4-2.6 6-5.9 6s-5.9-2.6-5.9-6 2.6-6 5.9-6c.3 0 .6 0 .9.1v3.1c-.3-.1-.6-.2-.9-.2-1.6 0-2.8 1.3-2.8 2.9s1.3 2.9 2.8 2.9 2.9-1.3 2.9-2.9V3h3z" />
                </svg>
              </a>
              <a
                href="https://wa.me/923278185067"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                title="WhatsApp"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M20 11.7a8 8 0 0 1-11.7 7.1L4 20l1.2-4.2A8 8 0 1 1 20 11.7z" />
                  <path d="M9.2 8.7c.2-.4.5-.4.8-.4h.6c.2 0 .5 0 .7.5l.7 1.7c.1.3 0 .5-.1.7l-.5.6c-.1.2-.2.4 0 .7.5.9 1.2 1.6 2.1 2.1.3.2.5.1.7-.1l.6-.7c.2-.2.4-.2.7-.1l1.6.8c.4.2.5.4.5.7v.5c0 .4-.1.9-.6 1.2-.5.3-1.3.4-2.2.2-1.9-.4-3.6-1.4-4.9-2.7-1.3-1.3-2.2-3-2.5-4.6-.2-.8.1-1.5.5-2z" />
                </svg>
              </a>
            </div>
          </div>

          <div className="footer-links-column">
            <span className="footer-col-title cap">Explore</span>
            <nav className="footer-nav-list">
              <Link href="/shop">Perfumes</Link>
              <Link href="/story">Our Story</Link>
              <Link href="/track">Track Order</Link>
              <Link href="/contact">Contact Us</Link>
              <Link href="/account">My Account</Link>
            </nav>
          </div>

          <div className="footer-links-column">
            <span className="footer-col-title cap">Help</span>
            <nav className="footer-nav-list">
              <Link href="/policies#shipping">Delivery</Link>
              <Link href="/policies#returns">Returns</Link>
              <Link href="/policies#privacy">Privacy</Link>
              <Link href="/policies#terms">Terms</Link>
            </nav>
          </div>

          <div className="footer-newsletter-column">
            <span className="footer-col-title cap">Atelier Circle</span>
            <p className="footer-news-desc">Join for new fragrances and private offers.</p>
            <form className="news luxury-news" onSubmit={subscribe}>
              <input name="email" type="email" placeholder="Your email address" aria-label="Email address" required />
              <button aria-label="Subscribe" title="Join Atelier Circle">→</button>
            </form>
            <span id="nmsg" role="status">{newsletterMessage}</span>

            <p className="footer-payment-note">Pay by card, cash on delivery, JazzCash, EasyPaisa or bank transfer.</p>
          </div>
        </div>

        <div className="footer-bottom-strip wrap">
          <p>© {new Date().getFullYear()} Maison Ihsaan Ali.</p>
          <p className="footer-bottom-tag">Haute Parfumerie · Lahore, Pakistan</p>
        </div>
      </footer>

      {/* Cart Drawer */}
      <div id="veil" className={drawerOpen ? "active" : ""} onClick={() => setDrawerOpen(false)} />
      <aside id="drawer" className={drawerOpen ? "active" : ""} aria-label="Cart" aria-hidden={!drawerOpen}>
        <div className="dh">
          <div className="dh-left">
            <h2>Your Scent Wardrobe</h2>
            <small>{itemCount} {itemCount === 1 ? "fragrance" : "fragrances"} in bag</small>
          </div>
          <button className="mini cap luxury-close-btn" type="button" onClick={() => setDrawerOpen(false)}>Close ✕</button>
        </div>

        {/* Free Shipping Meter */}
        <div className="drawer-shipping-meter">
          <div className="drawer-shipping-text">
            <span>🚚 Complimentary Nationwide Express Courier</span>
          </div>
          <div className="drawer-meter-bar">
            <div className="drawer-meter-fill" style={{ width: "100%" }} />
          </div>
        </div>

        <div id="items">
          {items.length ? items.map(({ product, quantity }) => (
            <div className="ci luxury-ci" key={product.id}>
              <Image src={product.img} alt="" width={74} height={82} unoptimized={product.img.startsWith("http")} style={{ objectFit: "contain", objectPosition: product.pos || "50% 50%" }} />
              <div className="luxury-ci-info">
                <Link href={`/product?id=${product.id}`} onClick={() => setDrawerOpen(false)} className="luxury-ci-title">
                  {product.name}
                </Link>
                <span className="luxury-ci-size">{product.size} · Extrait</span>
                <div className="luxury-qty-row">
                  <div className="luxury-qty-stepper">
                    <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(product.id, quantity - 1)}>−</button>
                    <span>{quantity}</span>
                    <button type="button" aria-label="Increase quantity" onClick={() => setQuantity(product.id, quantity + 1)}>+</button>
                  </div>
                  <button className="cart-remove" type="button" onClick={() => setQuantity(product.id, 0)}>Remove</button>
                </div>
              </div>
              <b className="luxury-ci-price">{money(product.price * quantity)}</b>
            </div>
          )) : (
            <div className="empty luxury-empty-cart">
              <span className="empty-cart-icon">🧴</span>
              <p>Your fragrance bag is empty.</p>
              <Link className="btn cap" href="/shop" onClick={() => setDrawerOpen(false)}>
                Explore the Collection →
              </Link>
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="drawer-footer-actions">
            <div className="tot luxury-tot">
              <span>Subtotal:</span>
              <b>{money(items.reduce((sum, item) => sum + (item.product.price * item.quantity), 0))}</b>
            </div>
            <Link className="btn cap luxury-checkout-btn" href="/checkout" onClick={() => setDrawerOpen(false)}>
              <span>🔒 Proceed to Checkout</span>
              <span>→</span>
            </Link>
            <Link className="btn line cap luxury-view-cart-btn" href="/cart" onClick={() => setDrawerOpen(false)}>
              View Cart Details
            </Link>
            <div className="drawer-secure-note">
              <span>✓ 100% Authentic Guaranteed · Free Delivery across Pakistan</span>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Navigation Sidebar Drawer & Veil */}
      <div
        id="mobileNavVeil"
        className={`mobile-nav-veil ${menuOpen ? "active" : ""}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />
      <aside
        id="mobileNavDrawer"
        className={`mobile-nav-drawer ${menuOpen ? "active" : ""}`}
        aria-label="Navigation Menu"
        aria-hidden={!menuOpen}
      >
        {/* Mobile Sidebar Top Brand Bar with Close Button */}
        <div className="mobile-nav-top">
          <div className="mobile-nav-brand">
            <Image
              className="logo-mark logo-mark-cream"
              src="/assets/images/logo-ring.png"
              alt="Maison Ihsaan Ali"
              width={46}
              height={46}
              unoptimized
            />
            <Image
              className="logo-mark logo-mark-ink"
              src="/assets/images/logo-ring-ink.png"
              alt=""
              width={46}
              height={46}
              unoptimized
              aria-hidden="true"
            />
            <div className="mobile-nav-brand-text">
              <span className="mobile-nav-brand-name">MAISON IHSAAN ALI</span>
              <span className="mobile-nav-brand-tag">HAUTE PARFUMERIE · GRASSE</span>
            </div>
          </div>
          <button
            type="button"
            className="mobile-nav-close-btn"
            aria-label="Close navigation sidebar"
            onClick={() => setMenuOpen(false)}
          >
            ✕
          </button>
        </div>

        {/* Scrollable Navigation Body */}
        <div className="mobile-nav-body">
          <div className="mobile-nav-eyebrow">MENU</div>
          <nav className="mobile-nav-list cap">
            <Link href="/shop" onClick={() => setMenuOpen(false)} className="mobile-nav-item">
              <span className="mobile-nav-item-icon">✦</span>
              <div className="mobile-nav-item-texts">
                <span className="mobile-nav-item-label">Perfumes</span>
                <span className="mobile-nav-item-sub">Browse all perfumes</span>
              </div>
              <span className="mobile-nav-item-arrow">→</span>
            </Link>
            <Link href="/story" onClick={() => setMenuOpen(false)} className="mobile-nav-item">
              <span className="mobile-nav-item-icon"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 3.5h8.5L19 7v13.5H7z"/><path d="M15 3.5V7h4M10 11h6M10 14.5h6"/></svg></span>
              <div className="mobile-nav-item-texts">
                <span className="mobile-nav-item-label">Our Story</span>
                <span className="mobile-nav-item-sub">Learn about us</span>
              </div>
              <span className="mobile-nav-item-arrow">→</span>
            </Link>
            <Link href="/track" onClick={() => setMenuOpen(false)} className="mobile-nav-item">
              <span className="mobile-nav-item-icon"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7h10v9H3zM13 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg></span>
              <div className="mobile-nav-item-texts">
                <span className="mobile-nav-item-label">Track Order</span>
                <span className="mobile-nav-item-sub">Check your delivery</span>
              </div>
              <span className="mobile-nav-item-arrow">→</span>
            </Link>
            <Link href="/contact" onClick={() => setMenuOpen(false)} className="mobile-nav-item">
              <span className="mobile-nav-item-icon"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 9 12 4l8.5 5M5 9h14M6 9v7M10 9v7M14 9v7M18 9v7M3.5 19.5h17M5.5 16v3.5M18.5 16v3.5"/></svg></span>
              <div className="mobile-nav-item-texts">
                <span className="mobile-nav-item-label">Contact Us</span>
                <span className="mobile-nav-item-sub">Get help</span>
              </div>
              <span className="mobile-nav-item-arrow">→</span>
            </Link>
          </nav>

          <div className="mobile-nav-separator" />

          <div className="mobile-nav-eyebrow">ACCOUNT &amp; SHOPPING</div>
          <div className="mobile-nav-action-cards">
            <Link href="/account" onClick={() => setMenuOpen(false)} className="mobile-nav-card">
              <span className="card-symbol"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c.9-3.6 3.6-5.5 7-5.5s6.1 1.9 7 5.5"/></svg></span>
              <span className="card-label">My Account</span>
              <small className="card-badge">{user ? "Active" : "Sign In"}</small>
            </Link>
            <Link href="/wishlist" onClick={() => setMenuOpen(false)} className="mobile-nav-card">
              <span className="card-symbol">♡</span>
              <span className="card-label">Wishlist</span>
              <small className="card-badge">{wishlist.length} {wishlist.length === 1 ? "bottle" : "bottles"}</small>
            </Link>
            <button
              type="button"
              className="mobile-nav-card"
              onClick={() => {
                setMenuOpen(false);
                setDrawerOpen(true);
              }}
            >
              <span className="card-symbol"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg></span>
              <span className="card-label">Cart</span>
              <small className="card-badge">{itemCount} {itemCount === 1 ? "bottle" : "bottles"}</small>
            </button>
          </div>

          <div className="mobile-nav-theme-row">
            <div>
              <span className="mobile-nav-theme-label">Theme</span>
              <small className="mobile-nav-theme-value">{theme === "light" ? "Light mode" : "Dark mode"}</small>
            </div>
            <button
              type="button"
              className="theme-toggle mobile-theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
              aria-pressed={theme === "light"}
            >
              <ThemeIcon />
            </button>
          </div>

          <div className="mobile-nav-perks-card">
            <div className="mobile-perk-line">
              <span className="perk-bullet">✓</span>
              <span>100% Pure Extrait Concentrates</span>
            </div>
            <div className="mobile-perk-line">
              <span className="perk-bullet">✓</span>
              <span>Complimentary Nationwide Express</span>
            </div>
            <div className="mobile-perk-line">
              <span className="perk-bullet">✓</span>
              <span>Cash on Delivery · Card · JazzCash</span>
            </div>
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="mobile-nav-footer">
          <Link href="/contact" onClick={() => setMenuOpen(false)} className="mobile-nav-concierge-btn">
            <span>Contact Us</span>
          </Link>
          <div className="mobile-nav-copyright">
            © {new Date().getFullYear()} Maison Ihsaan Ali Haute Parfumerie
          </div>
        </div>
      </aside>

      {/* Instant Native Mobile Drawer Controller (Zero-hydration dependency) */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
            (function() {
              function bindDrawer() {
                var btn = document.getElementById('menuBtn');
                var drawer = document.getElementById('mobileNavDrawer');
                var veil = document.getElementById('mobileNavVeil');
                if (!btn || !drawer || !veil || btn.__instantBound) return;
                btn.__instantBound = true;

                function toggle(e) {
                  if (e) {
                    if (e.cancelable) e.preventDefault();
                    e.stopPropagation();
                  }
                  var open = drawer.classList.contains('active');
                  if (open) {
                    drawer.classList.remove('active');
                    veil.classList.remove('active');
                    btn.classList.remove('is-open');
                    document.body.classList.remove('modal-open');
                  } else {
                    drawer.classList.add('active');
                    veil.classList.add('active');
                    btn.classList.add('is-open');
                    document.body.classList.add('modal-open');
                  }
                }

                btn.addEventListener('click', toggle);
                btn.addEventListener('touchend', function(e) { toggle(e); }, { passive: false });

                veil.addEventListener('click', function() {
                  drawer.classList.remove('active');
                  veil.classList.remove('active');
                  btn.classList.remove('is-open');
                  document.body.classList.remove('modal-open');
                });
                veil.addEventListener('touchend', function(e) {
                  if (e.cancelable) e.preventDefault();
                  drawer.classList.remove('active');
                  veil.classList.remove('active');
                  btn.classList.remove('is-open');
                  document.body.classList.remove('modal-open');
                }, { passive: false });

                var closeBtn = drawer.querySelector('.mobile-nav-close-btn');
                if (closeBtn) {
                  closeBtn.addEventListener('click', function() {
                    drawer.classList.remove('active');
                    veil.classList.remove('active');
                    btn.classList.remove('is-open');
                    document.body.classList.remove('modal-open');
                  });
                  closeBtn.addEventListener('touchend', function(e) {
                    if (e.cancelable) e.preventDefault();
                    drawer.classList.remove('active');
                    veil.classList.remove('active');
                    btn.classList.remove('is-open');
                    document.body.classList.remove('modal-open');
                  }, { passive: false });
                }

                var links = drawer.querySelectorAll('a, button:not(.mobile-nav-close-btn)');
                for (var i = 0; i < links.length; i++) {
                  links[i].addEventListener('click', function() {
                    drawer.classList.remove('active');
                    veil.classList.remove('active');
                    btn.classList.remove('is-open');
                    document.body.classList.remove('modal-open');
                  });
                }
              }

              if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', bindDrawer);
              } else {
                bindDrawer();
              }
              setTimeout(bindDrawer, 50);
              setTimeout(bindDrawer, 300);
            })();
          `,
        }}
      />
      <div id="toast" className={toast ? "on" : ""} role="status" aria-live="polite">{toast}</div>
    </>
  );
}
