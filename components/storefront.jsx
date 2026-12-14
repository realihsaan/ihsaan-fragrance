"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_CONTENT, PRODUCTS, SHIPPING, STAGES, money, productById as catalogProductById } from "./catalog";
import { useStore } from "./store-context";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const pageClass = "inner";
const HERO_NOTE_STAGES = [
  {
    period: "Opening · First 30 minutes",
    heading: "Top Notes",
    description: "Fresh spice makes a bright first impression.",
    notes: ["Black Pepper", "Calabrian Bergamot", "Cardamom"],
  },
  {
    period: "Heart · 1–4 hours",
    heading: "Heart Notes",
    description: "Jasmine, smoked birch and incense bring a warm floral heart.",
    notes: ["Moroccan Jasmine", "Smoked Birch Wood", "Sacred Incense"],
  },
  {
    period: "Drydown · 5–14+ hours",
    heading: "Base Notes",
    description: "Amber, sandalwood and musk leave a warm, lasting trail.",
    notes: ["Ambergris Gold", "Creamy Sandalwood", "Noir Musk"],
  },
];

function AnimatedHeroTitle({ text }) {
  let letterIndex = 0;
  const words = text.split(" ").map((word) => ({
    word,
    letters: Array.from(word).map((letter) => ({
      letter,
      index: letterIndex++,
    })),
  }));

  return (
    <h1 className="hero-olfactory-title">
      <span className="hero-olfactory-title-sr">{text}</span>
      <span className="hero-olfactory-title-visual" aria-hidden="true">
        {words.map(({ word, letters }, wordIndex) => (
          <span className="hero-olfactory-word" key={`${word}-${wordIndex}`}>
            {letters.map(({ letter, index }) => (
              <span
                className="hero-olfactory-letter"
                key={`${wordIndex}-${index}`}
                style={{ animationDelay: `${index * 24}ms` }}
              >
                {letter}
              </span>
            ))}
          </span>
        ))}
      </span>
    </h1>
  );
}

function AnimatedHeroText({ text, className, startDelay = 0 }) {
  return (
    <span className={className}>
      <span className="hero-olfactory-title-sr">{text}</span>
      <span className="hero-olfactory-text-visual" aria-hidden="true">
        {Array.from(text).map((letter, index) => (
          <span
            className="hero-olfactory-letter"
            key={`${index}-${letter}`}
            style={{ animationDelay: `${startDelay + index * 16}ms` }}
          >
            {letter === " " ? "\u00a0" : letter}
          </span>
        ))}
      </span>
    </span>
  );
}

function ProductCard({ product, showRating = true, onOpenProduct }) {
  const { add, wishlist, toggleWish } = useStore();
  const isWish = wishlist.includes(product.id);
  const openProduct = () => onOpenProduct?.(product);
  const handleProductLinkClick = (event) => {
    if (!onOpenProduct) return;
    event.preventDefault();
    event.stopPropagation();
    openProduct();
  };

  return (
    <article
      className={`card luxury-card ${onOpenProduct ? "has-product-modal" : ""}`}
      onClick={onOpenProduct ? openProduct : undefined}
    >
      <div className="im luxury-card-media">
        <Link
          href={`/product?id=${product.id}`}
          aria-label={`View ${product.name}`}
          onClick={handleProductLinkClick}
        >
          <Image
            src={product.img}
            alt={product.name}
            fill
            sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
            style={{ objectFit: "contain", objectPosition: product.pos || "50% 50%" }}
            className="luxury-card-img"
            unoptimized
            key={`${product.id}-${product.img}`}
          />
        </Link>
        <div className="luxury-badge-stack">
          {!product.stock ? (
            <span className="badge sold-out">Sold out</span>
          ) : (
            <span className="luxury-concentration-badge">
              {product.id === "ext" ? "Extrait · 35%" : product.id === "edt" ? "EDT · 14%" : "EDP · 20%"}
            </span>
          )}
        </div>
        <button
          className={`heart luxury-heart-btn ${isWish ? "is-active" : ""}`}
          type="button"
          aria-pressed={isWish}
          aria-label={`${isWish ? "Remove" : "Save"} ${product.short} ${isWish ? "from" : "to"} wishlist`}
          onClick={(event) => {
            event.stopPropagation();
            toggleWish(product.id);
          }}
        >
          {isWish ? "♥" : "♡"}
        </button>
      </div>
      <div className="b luxury-card-body">
        <div className="luxury-card-meta">
          <span className="luxury-brand-eyebrow">Maison Ihsaan Ali</span>
          <span className="luxury-size-tag">{product.size}</span>
        </div>
        <h3 className="cap luxury-card-title">
          <Link href={`/product?id=${product.id}`} onClick={handleProductLinkClick}>
            {product.name}
          </Link>
        </h3>
        <p className="luxury-card-tag">{product.tag}</p>
        {showRating && (
          <div className="luxury-card-stars" aria-label="5 star rating">
            ★★★★★ <small>(4.9)</small>
          </div>
        )}
        <div className="row luxury-card-footer">
          <div className="luxury-price-wrap">
            <span className="luxury-price">{money(product.price)}</span>
            <small className="luxury-tax-note">Free Courier Delivery</small>
          </div>
          <button
            className="bag add-cart luxury-add-cart-btn"
            type="button"
            disabled={!product.stock}
            aria-label={`Add ${product.short} to cart`}
            onClick={(event) => {
              event.stopPropagation();
              add(product.id, 1, event);
            }}
          >
            <svg className="i" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2" /></svg>
            <span>Add to bag</span>
          </button>
        </div>
      </div>
    </article>
  );
}

function ProductGrid({ products, empty = "No products found.", showRatings = true, onOpenProduct }) {
  return products.length ? (
    <div className={`cards ${products.length === 1 ? "one" : products.length === 2 ? "two" : ""}`}>
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          showRating={showRatings}
          onOpenProduct={onOpenProduct}
        />
      ))}
    </div>
  ) : <p className="empty">{empty}</p>;
}

const FORMULATION_SPECS = {
  ext: {
    concentration: "Extrait de Parfum · 35% Pure French Concentrate",
    badge: "Pure Extrait · 35%",
    notesHighlight: "Smoky Birch, Ambergris, Rare Oud Absolue",
    notes: { top: "Saffron, Black Plum, Pink Pepper", heart: "Bulgarian Rose, Leather, Incense", base: "Oud, Ambergris, Vanilla Absolute" },
    sillage: "16+ Hours · Profound Sillage",
    mood: "Intense, Sultry & Nocturne",
  },
  edp: {
    concentration: "Eau de Parfum · 20% Parfum Oil",
    badge: "Signature EDP · 20%",
    notesHighlight: "Calabrian Bergamot, Crushed Pepper, Cedarwood",
    notes: { top: "Sicilian Bergamot, White Pear, Pink Pepper", heart: "Orange Blossom, Iris, Jasmine Sambac", base: "Clean Musk, Blond Woods, Ambrette" },
    sillage: "10–12 Hours · Balanced Aura",
    mood: "Versatile, Charismatic & Magnetic",
  },
  edt: {
    concentration: "Eau de Toilette · 14% Luminous Blend",
    badge: "Luminous EDT · 14%",
    notesHighlight: "Sparkling Citrus, White Jasmine, Clean Sandalwood",
    notes: { top: "Black Pepper, Bergamot, Cardamom", heart: "Jasmine, Smoked Birch, Incense", base: "Amber, Sandalwood, Noir Musk" },
    sillage: "6–8 Hours · Radiant Crisp Trail",
    mood: "Fresh, Luminous & Effortless Daily",
  },
};

function CollectionProductGrid({ products, collectionCopy }) {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const closeModal = useCallback(() => setSelectedProduct(null), []);

  if (!products.length) return null;

  return (
    <section className="luxury-collection-showcase-3d home-product-grid-section" aria-labelledby="home-collection-title">
      <div className="wrap home-product-grid-wrap">
        <header className="home-product-grid-header">
          <span className="cap gold">{collectionCopy.eyebrow}</span>
          <h2 id="home-collection-title">{collectionCopy.heading}</h2>
          <p>{collectionCopy.body}</p>
        </header>
        <ProductGrid
          products={products}
          showRatings
          onOpenProduct={setSelectedProduct}
        />
        <Link className="btn line cap home-product-grid-link" href={collectionCopy.button_href}>
          <span>{collectionCopy.button_text}</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
      {selectedProduct && (
        <ProductDetailsModal product={selectedProduct} onClose={closeModal} />
      )}
    </section>
  );
}

function ProductDetailsModal({ product, onClose }) {
  const { add } = useStore();
  const [isClosing, setIsClosing] = useState(false);
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const spec = FORMULATION_SPECS[product.id] || FORMULATION_SPECS.edp;
  const requestClose = useCallback(() => setIsClosing(true), []);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        requestClose();
        return;
      }

      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [requestClose]);

  return (
    <div
      className={`home-product-modal-overlay ${isClosing ? "is-closing" : ""}`}
      onClick={requestClose}
      onAnimationEnd={(event) => {
        if (isClosing && event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`home-product-modal ${isClosing ? "is-closing" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="home-product-modal-title"
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={closeButtonRef}
          className="home-product-modal-close"
          type="button"
          aria-label={`Close ${product.name} details`}
          onClick={requestClose}
        >
          ×
        </button>
        <div className="home-product-modal-image">
          <Image
            src={product.img}
            alt={product.name}
            fill
            sizes="(max-width: 700px) 100vw, 45vw"
            style={{ objectFit: "contain", objectPosition: product.pos || "50% 50%" }}
            unoptimized
          />
        </div>
        <div className="home-product-modal-content">
          <span className="home-product-modal-eyebrow">{spec.concentration}</span>
          <h2 id="home-product-modal-title">{product.name}</h2>
          <p className="home-product-modal-tag">{product.tag}</p>
          <p className="home-product-modal-description">{product.desc}</p>

          <dl className="home-product-modal-notes">
            <div>
              <dt>Top notes</dt>
              <dd>{spec.notes.top}</dd>
            </div>
            <div>
              <dt>Heart notes</dt>
              <dd>{spec.notes.heart}</dd>
            </div>
            <div>
              <dt>Base notes</dt>
              <dd>{spec.notes.base}</dd>
            </div>
          </dl>

          <div className="home-product-modal-footer">
            <div>
              <span className="home-product-modal-size">{product.size}</span>
              <strong>{money(product.price)}</strong>
            </div>
            <button
              className="btn home-product-modal-add"
              type="button"
              disabled={!product.stock}
              onClick={(event) => add(product.id, 1, event)}
            >
              {product.stock ? "Add to bag" : "Sold out"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function HomePage() {
  const { products, content } = useStore();
  const fragranceProducts = products.filter((product) => product.type === "fragrance");
  const collectionCopy = { ...DEFAULT_CONTENT.collection_copy, ...content.collection_copy };
  const lifestyleCopy = { ...DEFAULT_CONTENT.lifestyle_copy, ...content.lifestyle_copy };
  const heroMedia = { ...DEFAULT_CONTENT.hero_image, ...content.hero_image };
  const lifestyleMedia = { ...DEFAULT_CONTENT.lifestyle_image, ...content.lifestyle_image };
  const [activeHeroStageIndex, setActiveHeroStageIndex] = useState(0);
  const [isHeroStageVisible, setIsHeroStageVisible] = useState(true);
  const activeHeroStage = HERO_NOTE_STAGES[activeHeroStageIndex];

  useEffect(() => {
    const intervalId = setInterval(() => setIsHeroStageVisible(false), 5200);
    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (isHeroStageVisible) return undefined;
    const timeoutId = setTimeout(() => {
      setActiveHeroStageIndex((current) => (current + 1) % HERO_NOTE_STAGES.length);
      setIsHeroStageVisible(true);
    }, 430);
    return () => clearTimeout(timeoutId);
  }, [isHeroStageVisible]);

  return (
    <main className="luxury-home-main">
      {/* Cinematic Hero */}
      <section className="hero luxury-hero hero-olfactory-showcase">
        <Image
          className="heroimg"
          src={heroMedia.image}
          alt={heroMedia.alt}
          width={2169}
          height={725}
          priority
          sizes="100vw"
          unoptimized={heroMedia.image.startsWith("http")}
        />
        {heroMedia.video && (
          <>
            <video className="hero-video-fill" autoPlay muted loop playsInline preload="metadata" poster={heroMedia.image} aria-hidden="true">
              <source src={heroMedia.video} type="video/mp4" />
            </video>
            <video className="hero-video" autoPlay muted loop playsInline preload="metadata" poster={heroMedia.image} aria-hidden="true">
              <source src={heroMedia.video} type="video/mp4" />
            </video>
          </>
        )}

        <div className="copy luxury-hero-copy hero-olfactory-copy">
          <header className={`hero-olfactory-heading ${isHeroStageVisible ? "" : "is-exiting"}`}>
            <div className="luxury-hero-badge">
              <span className="badge-flair">✦</span>
              <span className="cap gold">NOTES</span>
            </div>
            <AnimatedHeroTitle key={activeHeroStage.heading} text={activeHeroStage.heading} />
            <p className="hero-olfactory-intro">Maison Ihsaan Ali</p>
          </header>
          <div className="hero-olfactory-grid" role="group" aria-label="Velvet Smoke scent progression">
            <article
              className={`hero-olfactory-card ${isHeroStageVisible ? "is-entering" : "is-exiting"}`}
              key={activeHeroStage.heading}
            >
              <span className="hero-olfactory-period">
                <AnimatedHeroText text={activeHeroStage.period} startDelay={360} />
              </span>
              <p>
                <AnimatedHeroText text={activeHeroStage.description} className="hero-olfactory-description" startDelay={520} />
              </p>
              <ul className="hero-olfactory-notes">
                {activeHeroStage.notes.map((note, index) => (
                  <li key={note}>
                    <AnimatedHeroText text={note} startDelay={720 + index * 160} />
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      <CollectionProductGrid products={fragranceProducts} collectionCopy={collectionCopy} />

      {/* Lifestyle Cinematic Showcase */}
      <section className="lifestyle luxury-lifestyle-section">
        <div className="lifestyle-media">
          <Image
            className="lifestyle-poster"
            src={lifestyleMedia.image}
            alt={lifestyleMedia.alt}
            width={2169}
            height={725}
            sizes="(max-width: 700px) 100vw, 55vw"
            unoptimized={lifestyleMedia.image.startsWith("http")}
          />
          {lifestyleMedia.video && (
            <>
              <video className="lifestyle-video-fill" autoPlay muted loop playsInline preload="metadata" poster={lifestyleMedia.image} aria-hidden="true">
                <source src={lifestyleMedia.video} type="video/mp4" />
              </video>
              <video className="lifestyle-video" autoPlay muted loop playsInline preload="metadata" poster={lifestyleMedia.image} aria-hidden="true">
                <source src={lifestyleMedia.video} type="video/mp4" />
              </video>
            </>
          )}
        </div>
        <div className="lifestyle-copy luxury-lifestyle-copy">
          <span className="cap dk luxury-section-eyebrow">{lifestyleCopy.eyebrow}</span>
          <h2>{lifestyleCopy.heading}</h2>
          <p>{lifestyleCopy.body}</p>
          <div className="lifestyle-quote-box">
            <blockquote>“A fragrance is not an accessory. It is the invisible aura that introduces you before you speak, and lingers long after you depart.”</blockquote>
            <cite>— Maison Ihsaan Ali Atelier</cite>
          </div>
          <Link className="btn line cap luxury-lifestyle-btn" href={lifestyleCopy.button_href}>
            <span>{lifestyleCopy.button_text}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

    </main>
  );
}

function ShopPage() {
  const { products: storeProducts } = useStore();
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("feat");
  const [inStock, setInStock] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setQuery(new URLSearchParams(window.location.search).get("q") || "");
  }, []);

  const products = useMemo(() => {
    const term = query.toLowerCase();
    const result = storeProducts.filter((product) =>
      (filter === "all" || product.type === filter) &&
      (!inStock || product.stock > 0) &&
      (!term || `${product.name} ${product.tag} ${product.desc}`.toLowerCase().includes(term)),
    );
    if (sort === "lo") result.sort((a, b) => a.price - b.price);
    if (sort === "hi") result.sort((a, b) => b.price - a.price);
    return result;
  }, [filter, inStock, query, sort, storeProducts]);

  return (
    <main className={`${pageClass} wrap page`}>
      <span className="cap dk">The collection</span>
      <h1 className="ph">The Collection</h1>
      <p className="lead">{query ? `Results for “${query}”` : "Explore Imperial Blanc, Velvet Smoke and Saffron Noir."}</p>
      <div className="filters">
        {[["all", "All"], ["fragrance", "Fragrances"], ["set", "Sets"]].map(([value, label]) => (
          <button key={value} className="chip cap" type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
        ))}
        <label><input type="checkbox" checked={inStock} onChange={(event) => setInStock(event.target.checked)} /> In stock only</label>
        <select aria-label="Sort products" value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="feat">Featured</option><option value="lo">Price: low to high</option><option value="hi">Price: high to low</option>
        </select>
      </div>
      <ProductGrid products={products} empty="Nothing matches your filters. Browse the full collection." />
    </main>
  );
}

function ProductPage() {
  const [product, setProduct] = useState(PRODUCTS[0]);
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsLoadError, setReviewsLoadError] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");
  const { add, wishlist, toggleWish, user, authLoading, productById: getProductById, products } = useStore();

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    const selected = getProductById(id) || PRODUCTS[0];
    setProduct(selected);
    const controller = new AbortController();
    setReviewsLoading(true);
    fetch(`/api/reviews?productId=${encodeURIComponent(selected.id)}`, { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Reviews are temporarily unavailable.");
        setReviews(result.reviews || []);
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setReviews([]);
          setReviewsLoadError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setReviewsLoading(false);
      });
    return () => controller.abort();
  }, [getProductById]);

  useEffect(() => {
    setProduct((current) => getProductById(current.id) || current);
  }, [getProductById]);

  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.stars, 0) / reviews.length : 0;
  async function submitReview(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const review = {
      text: form.get("text").toString().trim(),
      stars: Number(form.get("stars")),
    };
    if (!review.text) {
      setReviewMessage("Add a few words about the fragrance.");
      return;
    }
    setReviewSubmitting(true);
    setReviewMessage("");
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, ...review }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your review could not be submitted.");
      setReviewMessage(result.message || "Thanks! Your review will appear after admin approval.");
      formElement.reset();
    } catch (error) {
      setReviewMessage(error.message || "Your review could not be submitted. Please try again.");
    } finally {
      setReviewSubmitting(false);
    }
  }

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: `https://maisonihsaanali.com${product.img}`,
    description: product.desc,
    sku: `MIA-${product.id.toUpperCase()}`,
    brand: {
      "@type": "Brand",
      name: "Maison Ihsaan Ali",
    },
    offers: {
      "@type": "Offer",
      url: `https://maisonihsaanali.com/product?id=${product.id}`,
      priceCurrency: "PKR",
      price: product.price,
      priceValidUntil: "2027-12-31",
      availability: product.stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: "Maison Ihsaan Ali",
      },
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: reviews.length ? average.toFixed(1) : "5.0",
      reviewCount: Math.max(1, reviews.length).toString(),
      bestRating: "5",
      worstRating: "1",
    },
  };

  return (
    <main className={`${pageClass} wrap page luxury-product-page`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <div className="pd luxury-pd-grid">
        <div className="im luxury-pd-media">
          <Image
            src={product.img}
            alt={product.name}
            width={900}
            height={1000}
            priority
            sizes="(max-width: 1100px) 100vw, 50vw"
            style={{ objectPosition: product.pos || "50% 50%" }}
            className="luxury-pd-main-img"
          />
          <button
            className={`heart luxury-heart-btn ${wishlist.includes(product.id) ? "is-active" : ""}`}
            type="button"
            aria-pressed={wishlist.includes(product.id)}
            aria-label="Toggle wishlist"
            onClick={() => toggleWish(product.id)}
          >
            {wishlist.includes(product.id) ? "♥" : "♡"}
          </button>
        </div>

        <div className="luxury-pd-info">
          <div className="luxury-pd-badges">
            <span className="luxury-concentration-pill">
              {product.id === "ext" ? "EXTRAIT DE PARFUM · 35% OIL RATIO" :
               product.id === "edt" ? "EAU DE TOILETTE · SMOKED SPICE" :
               "EAU DE PARFUM · LUMINOUS WHITE FLORAL"}
            </span>
            <span className="luxury-size-pill">{product.size}</span>
          </div>

          <h1 className="ph luxury-pd-title">{product.name}</h1>

          <div className="luxury-pd-rating-strip">
            <span className="stars">
              {reviews.length
                ? "★".repeat(Math.round(average)) + "☆".repeat(5 - Math.round(average))
                : "★★★★★"}
            </span>
            <span className="rating-score">
              {reviews.length ? `${average.toFixed(1)} / 5.0` : "5.0 / 5.0"}
            </span>
            <a href="#reviews" className="rating-count">
              {reviews.length
                ? `(${reviews.length} Verified Client ${reviews.length === 1 ? "Review" : "Reviews"})`
                : "(Be the first to review)"}
            </a>
          </div>

          <div className="price luxury-pd-price">{money(product.price)}</div>
          <p className="lead luxury-pd-desc">{product.desc}</p>

          {/* Scent Performance Gauges */}
          <div className="luxury-performance-gauges">
            <div className="gauge-item">
              <span className="gauge-label">Longevity:</span>
              <div className="gauge-bar-wrap" title="12 - 14+ Hours">
                <div className="gauge-bar-fill" style={{ width: "95%" }} />
              </div>
              <strong className="gauge-value">12 - 14+ Hours</strong>
            </div>

            <div className="gauge-item">
              <span className="gauge-label">Sillage / Trail:</span>
              <div className="gauge-bar-wrap" title="Strong & Enveloping">
                <div className="gauge-bar-fill" style={{ width: "88%" }} />
              </div>
              <strong className="gauge-value">Magnetic Trail</strong>
            </div>
          </div>

          {/* Olfactory Notes Grid */}
          <div className="luxury-pd-notes-box">
            <h4>Olfactory Architecture</h4>
            <div className="luxury-pd-notes-grid">
              <div className="note-card">
                <span className="note-tier-label">TOP NOTES</span>
                <p>{(FORMULATION_SPECS[product?.id] || FORMULATION_SPECS.edp).notes.top}</p>
              </div>
              <div className="note-card">
                <span className="note-tier-label">HEART NOTES</span>
                <p>{(FORMULATION_SPECS[product?.id] || FORMULATION_SPECS.edp).notes.heart}</p>
              </div>
              <div className="note-card">
                <span className="note-tier-label">BASE NOTES</span>
                <p>{(FORMULATION_SPECS[product?.id] || FORMULATION_SPECS.edp).notes.base}</p>
              </div>
            </div>
          </div>

          {/* Purchasing actions */}
          <div className="buy luxury-buy-row">
            <div className="stepper luxury-stepper">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))}>−</button>
              <span>{quantity}</span>
              <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((value) => Math.min(product.stock || 1, value + 1))}>+</button>
            </div>
            <button
              className="btn cap luxury-add-cart-large"
              type="button"
              disabled={!product.stock}
              onClick={(e) => add(product.id, quantity, e)}
            >
              <span>{product.stock ? `Add to Bag · ${money(product.price * quantity)}` : "Sold Out"}</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>

          {/* Guarantees Strip */}
          <div className="luxury-pd-perks">
            <div className="pd-perk-item">
              <svg className="pd-perk-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7h10v9H3zM13 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg>
              <div>
                <strong>Free Express Courier</strong>
                <small>Delivery in 2–4 business days across Pakistan</small>
              </div>
            </div>
            <div className="pd-perk-item">
              <svg className="pd-perk-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h16v11H4zM4 8l2-3h12l2 3M12 8v11M9.5 5.5h5"/></svg>
              <div>
                <strong>Bespoke Coffret Box</strong>
                <small>Sealed presentation packaging with certificate</small>
              </div>
            </div>
            <div className="pd-perk-item">
              <svg className="pd-perk-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="6" width="18" height="12" rx="1.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/></svg>
              <div>
                <strong>Cash on Delivery & IBFT</strong>
                <small>Pay safely at your doorstep or via JazzCash/Bank</small>
              </div>
            </div>
          </div>
        </div>
      </div>
      <section className="more" id="reviews">
        <h2 style={{ fontSize: 36 }}>Reviews</h2>
        <div className="review-list">
          {reviewsLoading ? <p className="empty" role="status">Loading reviews…</p> : reviewsLoadError ? <p className="notice" role="alert">Reviews are temporarily unavailable. Please try again later.</p> : reviews.length ? reviews.map((review) => (
            <article className="review-card" key={review.id}>
              <div className="review-card-heading"><span className="stars">{"★".repeat(review.stars)}{"☆".repeat(5 - review.stars)}</span>{review.verifiedPurchase && <span className="review-verified">Verified purchase</span>}</div>
              <b>{review.name}</b><p>{review.text}</p>
            </article>
          )) : <p className="empty">Be the first to review this fragrance.</p>}
        </div>
        <section className="f review-form" style={{ maxWidth: 560, marginTop: 20 }}>
          <h3 style={{ fontWeight: 500, fontSize: 26, margin: 0 }}>Write a review</h3>
          {authLoading ? <p className="notice" role="status">Checking your account…</p> : user?.role === "customer" ? (
            <form onSubmit={submitReview}>
              <p className="review-author">Reviewing as <b>{user.user_metadata?.full_name || user.email}</b></p>
              <label>Rating<select name="stars"><option value="5">5 – Excellent</option><option value="4">4 – Very good</option><option value="3">3 – Good</option><option value="2">2 – Fair</option><option value="1">1 – Poor</option></select></label>
              <label>Your review<textarea name="text" rows="3" maxLength="2000" required /></label>
              <p className="status-message" role="status">{reviewMessage}</p>
              <button className="btn cap" disabled={reviewSubmitting}>{reviewSubmitting ? "Submitting…" : "Submit review"}</button>
            </form>
          ) : <><p className="notice">{user ? "Reviews can only be submitted from a customer account. Sign out and use your customer account to continue." : "Sign in or create an account to leave a review. Your name is linked automatically, so reviews can be attributed correctly."}</p><Link className="btn cap" href="/account">{user ? "Go to customer account" : "Sign in to review"}</Link></>}
        </section>
      </section>
      <section className="more"><h2 style={{ fontSize: 36 }}>You may also like</h2><ProductGrid products={products.filter((item) => item.id !== product.id).slice(0, 2)} /></section>
    </main>
  );
}

function CartPage() {
  const { items, setQuantity, subtotal, shippingCost, total } = useStore();
  const afterDiscount = subtotal;
  const remaining = Math.max(0, SHIPPING.freeOver - afterDiscount);
  return (
    <main className={`${pageClass} wrap page`}>
      <h1 className="ph">Your cart</h1>
      <div className="cartgrid">
        <section>
          {items.length ? items.map(({ product, quantity }) => (
            <div className="ci" key={product.id}>
              <Image src={product.img} alt={product.name} width={70} height={78} style={{ objectFit: "contain" }} />
              <div><Link href={`/product?id=${product.id}`}>{product.name}</Link><div className="qty"><button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(product.id, quantity - 1)}>−</button>{quantity}<button type="button" aria-label="Increase quantity" onClick={() => setQuantity(product.id, quantity + 1)}>+</button></div><button className="cart-remove" type="button" onClick={() => setQuantity(product.id, 0)}>Remove</button></div>
              <b>{money(product.price * quantity)}</b>
            </div>
          )) : <p className="empty">Your cart is empty. <Link className="ul" href="/shop">Browse the collection</Link>.</p>}
        </section>
        {items.length > 0 && (
          <aside className="sum">
            <p>{remaining ? `Add ${money(remaining)} more for free shipping.` : "You’ve unlocked free standard shipping."}</p>
            <div className="bar2"><i style={{ width: `${Math.min(100, afterDiscount / SHIPPING.freeOver * 100)}%` }} /></div>
            <div className="rw"><span>Subtotal</span><span>{money(subtotal)}</span></div>
            <div className="rw"><span>Shipping</span><span>{shippingCost() ? money(shippingCost()) : "Free"}</span></div>
            <div className="rw t"><span>Total</span><b>{money(total())}</b></div>
            <p className="notice">Have a discount code? Enter it securely during Stripe Checkout.</p>
            <Link className="btn cap" href="/checkout">Checkout</Link>
          </aside>
        )}
      </div>
    </main>
  );
}

function CheckoutPage() {
  const { items, subtotal, shippingCost, total, user, authLoading, authConfigured, coupon, setCart, setCoupon } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [hasWhatsapp, setHasWhatsapp] = useState(true);
  const [diffWhatsapp, setDiffWhatsapp] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [address, setAddress] = useState("");
  const [address2, setAddress2] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("Pakistan");
  const [paymentMethod, setPaymentMethod] = useState("cash_on_delivery");
  const [cardAvailable, setCardAvailable] = useState(false);
  const [bankDetails, setBankDetails] = useState(null);
  const [walletMerchant, setWalletMerchant] = useState(null);

  // Extra payment details
  const [paymentReference, setPaymentReference] = useState("");
  const [jazzcashMobile, setJazzcashMobile] = useState("");
  const [jazzcashCnic, setJazzcashCnic] = useState("");
  const [easypaisaMobile, setEasypaisaMobile] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  useEffect(() => {
    if (user) {
      if (user.user_metadata?.full_name) setName(user.user_metadata.full_name);
      if (user.email) setEmail(user.email);
      if (user.user_metadata?.phone) setPhone(user.user_metadata.phone);
    }
    if (new URLSearchParams(window.location.search).has("cancelled")) {
      setError("Checkout was cancelled. Your cart is still here when you’re ready.");
    }
    fetch("/api/checkout")
      .then((response) => response.json())
      .then((result) => {
        setCardAvailable(result.cardPaymentsAvailable === true);
        if (result.bankDetails) setBankDetails(result.bankDetails);
        if (result.walletMerchant) setWalletMerchant(result.walletMerchant);
      })
      .catch(() => setCardAvailable(false));
  }, [user]);

  async function beginCheckout(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name || user?.user_metadata?.full_name,
          email: email || user?.email,
          phone,
          hasWhatsapp,
          whatsappNumber: hasWhatsapp && diffWhatsapp ? whatsappNumber : (hasWhatsapp ? phone : ""),
          address,
          address2,
          city,
          region,
          postalCode,
          country,
          coupon,
          paymentMethod,
          paymentReference,
          jazzcashMobile,
          jazzcashCnic,
          easypaisaMobile,
          items: items.map(({ product, quantity }) => ({ id: product.id, quantity })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We couldn’t start checkout.");
      if (paymentMethod === "stripe") {
        if (!result.url || new URL(result.url).hostname !== "checkout.stripe.com") {
          throw new Error("Secure checkout returned an unexpected destination.");
        }
        window.location.assign(result.url);
      } else {
        setConfirmedOrder(result);
        setCart({});
        setCoupon(null);
      }
    } catch (checkoutError) {
      setError(checkoutError.message || "Checkout failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (confirmedOrder) {
    const isCod = confirmedOrder.paymentMethod === "cash_on_delivery";
    const isBank = confirmedOrder.paymentMethod === "bank_transfer";
    const isWallet = confirmedOrder.paymentMethod === "jazzcash" || confirmedOrder.paymentMethod === "easypaisa";

    return (
      <main className={`${pageClass} wrap page`}>
        <span className="cap dk">Order Confirmed</span>
        <h1 className="ph">Thank you for your order</h1>
        <p className="lead">
          Your order number is <b>{confirmedOrder.orderId}</b>. A confirmation email with receipt has been sent to <b>{email || user?.email}</b>.
        </p>

        {isBank && (
          <div className="notice" style={{ margin: "24px 0", padding: "20px", background: "#fcf8f0", border: "1px solid #C8B99F" }}>
            <h3 style={{ margin: "0 0 10px", fontSize: "18px", textTransform: "uppercase", letterSpacing: "1px" }}>Direct Bank Transfer (IBFT) Details</h3>
            <p style={{ margin: "0 0 10px" }}>Please transfer the order total of <b>{money(confirmedOrder.total / 100)}</b> to our bank account:</p>
            <ul style={{ margin: "0 0 12px", paddingLeft: "20px", lineHeight: "1.8" }}>
              <li><strong>Bank Name:</strong> {bankDetails?.bankName || "Meezan Bank Ltd"}</li>
              <li><strong>Account Title:</strong> {bankDetails?.accountTitle || "Maison Ihsaan Ali Pvt Ltd"}</li>
              <li><strong>Account Number:</strong> {bankDetails?.accountNumber || "01020304050607"}</li>
              <li><strong>IBAN:</strong> {bankDetails?.iban || "PK65MEZN0001020304050607"}</li>
              <li><strong>Branch:</strong> {bankDetails?.branch || "DHA Phase 5, Lahore"}</li>
            </ul>
            {confirmedOrder.paymentReference ? (
              <p style={{ margin: "8px 0 0", color: "#2d6a4f" }}>
                Recorded Reference ID: <strong>{confirmedOrder.paymentReference}</strong>
              </p>
            ) : (
              <p style={{ margin: "8px 0 0", color: "#666", fontSize: "14px" }}>
                Please keep your bank transfer receipt ready for quick verification by our concierge team.
              </p>
            )}
          </div>
        )}

        {isWallet && (
          <div className="notice" style={{ margin: "24px 0", padding: "20px", background: "#f4f9f4", border: "1px solid #c2e0c6" }}>
            <h3 style={{ margin: "0 0 8px", fontSize: "18px" }}>
              {confirmedOrder.paymentMethod === "jazzcash" ? "JazzCash" : "EasyPaisa"} Payment Processed
            </h3>
            <p style={{ margin: 0 }}>
              Transaction Reference: <strong>{confirmedOrder.paymentReference || "Verified"}</strong>
              <br />Status: <strong>Payment Approved</strong>
            </p>
          </div>
        )}

        {isCod && (
          <p className="lead" style={{ marginTop: 14 }}>
            Please have <b>{money(confirmedOrder.total / 100)}</b> ready in cash upon delivery.
          </p>
        )}

        <div style={{ marginTop: 28, display: "flex", gap: "14px", flexWrap: "wrap" }}>
          <Link className="btn cap" href={`/track?order=${encodeURIComponent(confirmedOrder.orderId)}`}>
            Track order <span>→</span>
          </Link>
          <Link className="btn line cap" href="/shop">
            Continue Shopping
          </Link>
        </div>
      </main>
    );
  }

  if (!items.length) {
    return (
      <main className={`${pageClass} wrap page`}>
        <h1 className="ph">Checkout</h1>
        <p className="empty">Your cart is empty. <Link className="ul" href="/shop">Browse the collection</Link>.</p>
      </main>
    );
  }

  if (authLoading) {
    return (
      <main className={`${pageClass} wrap page`}>
        <h1 className="ph">Checkout</h1>
        <p className="notice" role="status">Preparing secure checkout…</p>
      </main>
    );
  }

  return (
    <main className={`${pageClass} wrap page`}>
      <h1 className="ph">Checkout</h1>
      <div className="cartgrid">
        <form className="f checkout-form" onSubmit={beginCheckout}>
          <section className="checkout-section" aria-labelledby="checkout-contact-heading">
            <div className="checkout-section-heading">
              <span className="checkout-step">01</span>
              <h2 id="checkout-contact-heading">Contact information</h2>
            </div>
            <div className="checkout-fields">
              {user ? (
                <div className="checkout-account-details checkout-full" style={{ padding: "14px 18px", background: "#1D1A15", border: "1px solid rgba(194, 160, 106, 0.35)", borderRadius: "8px", marginBottom: "12px" }}>
                  <div><span style={{ color: "#F4EFE7", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.1em" }}>Signed in as: </span><b style={{ color: "#F4EEE4" }}>{user.user_metadata?.full_name || "Customer"} ({user.email})</b></div>
                  <Link href="/account" style={{ fontSize: "13px", color: "#C2A06A", textDecoration: "underline" }}>Manage account</Link>
                </div>
              ) : (
                <div className="checkout-full" style={{ fontSize: "14px", color: "#F4EFE7", marginBottom: "12px" }}>
                  Already have an account? <Link className="ul" href="/account?next=%2Fcheckout" style={{ color: "#F4EFE7" }}><strong>Sign in</strong></Link> or continue as guest below.
                </div>
              )}

              {!user && (
                <>
                  <label className="checkout-full">
                    Full name
                    <input
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Ihsaan Ali"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                    />
                  </label>
                  <label className="checkout-full">
                    Email address (for order receipt)
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder="e.g. name@example.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                    />
                  </label>
                </>
              )}

              <label className="checkout-full">
                Phone number (for delivery courier)
                <input
                  type="tel"
                  autoComplete="tel"
                  placeholder="03XXXXXXXXX"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  required
                  minLength="7"
                  maxLength="50"
                />
              </label>

              <div className="checkout-full checkout-whatsapp-card">
                <label className="checkout-whatsapp-check">
                  <input
                    type="checkbox"
                    checked={hasWhatsapp}
                    onChange={(event) => {
                      setHasWhatsapp(event.target.checked);
                      if (!event.target.checked) setDiffWhatsapp(false);
                    }}
                  />
                  <span className="checkout-whatsapp-label">
                    <span className="checkout-whatsapp-title">💬 WhatsApp available on this number</span>
                    <small>Receive order confirmation & courier tracking updates directly on WhatsApp</small>
                  </span>
                </label>

                {hasWhatsapp && (
                  <div className="checkout-whatsapp-diff-wrap">
                    <label className="checkout-whatsapp-diff-toggle">
                      <input
                        type="checkbox"
                        checked={diffWhatsapp}
                        onChange={(event) => setDiffWhatsapp(event.target.checked)}
                      />
                      <span>My WhatsApp number is different from my calling number</span>
                    </label>

                    {diffWhatsapp && (
                      <input
                        type="tel"
                        className="checkout-whatsapp-diff-input"
                        placeholder="Enter your WhatsApp number (03XXXXXXXXX)"
                        value={whatsappNumber}
                        onChange={(event) => setWhatsappNumber(event.target.value)}
                        required={diffWhatsapp}
                        minLength="7"
                        maxLength="50"
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="checkout-section" aria-labelledby="checkout-delivery-heading">
            <div className="checkout-section-heading">
              <span className="checkout-step">02</span>
              <h2 id="checkout-delivery-heading">Delivery address</h2>
            </div>
            <div className="checkout-fields">
              <label className="checkout-full">Address line 1<input autoComplete="address-line1" placeholder="House / Flat / Street" value={address} onChange={(event) => setAddress(event.target.value)} required /></label>
              <label className="checkout-full">Address line 2 (optional)<input autoComplete="address-line2" placeholder="Apartment, suite, unit, building" value={address2} onChange={(event) => setAddress2(event.target.value)} /></label>
              <label>City<input autoComplete="address-level2" placeholder="e.g. Lahore / Karachi / Islamabad" value={city} onChange={(event) => setCity(event.target.value)} required /></label>
              <label>Province / Region (optional)<input autoComplete="address-level1" placeholder="e.g. Punjab / Sindh" value={region} onChange={(event) => setRegion(event.target.value)} /></label>
              <label>Postal code (optional)<input autoComplete="postal-code" placeholder="e.g. 54000" value={postalCode} onChange={(event) => setPostalCode(event.target.value)} /></label>
              <label>Country<input autoComplete="country-name" value={country} onChange={(event) => setCountry(event.target.value)} required /></label>
            </div>
          </section>

          <section className="checkout-section" aria-labelledby="checkout-payment-heading">
            <div className="checkout-section-heading">
              <span className="checkout-step">03</span>
              <h2 id="checkout-payment-heading">Payment method</h2>
            </div>
            <fieldset className="checkout-payment">
              <legend>Select payment method</legend>
              
              <label>
                <input type="radio" name="payment" value="cash_on_delivery" checked={paymentMethod === "cash_on_delivery"} onChange={() => setPaymentMethod("cash_on_delivery")} />
                <span>Cash on Delivery (COD)</span>
              </label>

              <label>
                <input type="radio" name="payment" value="bank_transfer" checked={paymentMethod === "bank_transfer"} onChange={() => setPaymentMethod("bank_transfer")} />
                <span>Direct Bank Transfer (IBFT)</span>
              </label>
              {paymentMethod === "bank_transfer" && (
                <div className="checkout-payment-details" style={{ margin: "10px 0 16px 26px", padding: "16px", background: "#12110F", border: "1px solid rgba(194, 160, 106, 0.35)", borderRadius: "8px", fontSize: "14px", color: "#F4EEE4" }}>
                  <p style={{ margin: "0 0 8px", fontWeight: "bold", color: "#F4EFE7", fontSize: "15px" }}>Our Bank Account Details:</p>
                  <p style={{ margin: "0 0 5px", color: "#C2A06A" }}><b style={{ color: "#F4EEE4" }}>Bank:</b> {bankDetails?.bankName || "Meezan Bank Ltd"}</p>
                  <p style={{ margin: "0 0 5px", color: "#C2A06A" }}><b style={{ color: "#F4EEE4" }}>Account Title:</b> {bankDetails?.accountTitle || "Maison Ihsaan Ali Pvt Ltd"}</p>
                  <p style={{ margin: "0 0 5px", color: "#C2A06A" }}><b style={{ color: "#F4EEE4" }}>Account No:</b> {bankDetails?.accountNumber || "01020304050607"}</p>
                  <p style={{ margin: "0 0 10px", color: "#C2A06A" }}><b style={{ color: "#F4EEE4" }}>IBAN:</b> {bankDetails?.iban || "PK65MEZN0001020304050607"}</p>
                  <label style={{ display: "block", marginTop: "12px", color: "#F4EFE7" }}>
                    Transaction ID / Reference Number (optional)
                    <input
                      type="text"
                      placeholder="e.g. IBFT-12345678"
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      style={{ marginTop: "6px" }}
                    />
                  </label>
                </div>
              )}

              <label>
                <input type="radio" name="payment" value="jazzcash" checked={paymentMethod === "jazzcash"} onChange={() => setPaymentMethod("jazzcash")} />
                <span>JazzCash Mobile Account</span>
              </label>
              {paymentMethod === "jazzcash" && (
                <div className="checkout-payment-details" style={{ margin: "10px 0 16px 26px", padding: "16px", background: "#12110F", border: "1px solid rgba(194, 160, 106, 0.35)", borderRadius: "8px", fontSize: "14px", color: "#F4EEE4" }}>
                  <label style={{ display: "block", marginBottom: "10px", color: "#F4EFE7" }}>
                    JazzCash Registered Mobile Number
                    <input
                      type="tel"
                      placeholder="03XXXXXXXXX"
                      value={jazzcashMobile}
                      onChange={(e) => setJazzcashMobile(e.target.value)}
                      required
                      style={{ marginTop: "6px" }}
                    />
                  </label>
                  <label style={{ display: "block", color: "#F4EFE7" }}>
                    Last 6 digits of CNIC (optional for Sandbox)
                    <input
                      type="text"
                      placeholder="123456"
                      maxLength="6"
                      value={jazzcashCnic}
                      onChange={(e) => setJazzcashCnic(e.target.value)}
                      style={{ marginTop: "6px" }}
                    />
                  </label>
                  <p style={{ marginTop: "12px", fontSize: "15px", color: "#F4EEE4", fontWeight: 600 }}>
                    Send payment to <b style={{ color: "#F4EFE7" }}>{walletMerchant?.name || "AHSAN ALI"}</b> at mobile <b style={{ color: "#F4EFE7" }}>{walletMerchant?.mobile || "03276474637"}</b>.
                  </p>
                </div>
              )}

              <label>
                <input type="radio" name="payment" value="easypaisa" checked={paymentMethod === "easypaisa"} onChange={() => setPaymentMethod("easypaisa")} />
                <span>EasyPaisa Mobile Account</span>
              </label>
              {paymentMethod === "easypaisa" && (
                <div className="checkout-payment-details" style={{ margin: "10px 0 16px 26px", padding: "16px", background: "#12110F", border: "1px solid rgba(194, 160, 106, 0.35)", borderRadius: "8px", fontSize: "14px", color: "#F4EEE4" }}>
                  <label style={{ display: "block", color: "#F4EFE7" }}>
                    EasyPaisa Registered Mobile Number
                    <input
                      type="tel"
                      placeholder="03XXXXXXXXX"
                      value={easypaisaMobile}
                      onChange={(e) => setEasypaisaMobile(e.target.value)}
                      required
                      style={{ marginTop: "6px" }}
                    />
                  </label>
                  <p style={{ marginTop: "12px", fontSize: "15px", color: "#F4EEE4", fontWeight: 600 }}>
                    Send payment to <b style={{ color: "#F4EFE7" }}>{walletMerchant?.name || "AHSAN ALI"}</b> at mobile <b style={{ color: "#F4EFE7" }}>{walletMerchant?.mobile || "03276474637"}</b>.
                  </p>
                </div>
              )}

              {cardAvailable && (
                <label>
                  <input type="radio" name="payment" value="stripe" checked={paymentMethod === "stripe"} onChange={() => setPaymentMethod("stripe")} />
                  <span>Credit / Debit Card (Stripe)</span>
                </label>
              )}
            </fieldset>
            <p className="checkout-payment-note">All transactions are encrypted and processed through secure authenticated channels.</p>
          </section>

          <div className="checkout-actions">
            <p className="status-message" role="alert">{error}</p>
            <button className="btn cap" disabled={loading}>
              {loading ? "Processing your order…" :
               paymentMethod === "stripe" ? "Continue to card payment" :
               paymentMethod === "bank_transfer" ? "Confirm bank transfer order" :
               paymentMethod === "jazzcash" ? "Pay with JazzCash" :
               paymentMethod === "easypaisa" ? "Pay with EasyPaisa" :
               "Place Cash on Delivery order"}
            </button>
          </div>
        </form>
        <aside className="sum checkout-summary">
          <h2 className="checkout-summary-title">Order summary</h2>
          {items.map(({ product, quantity }) => (
            <div className="rw" key={product.id}>
              <span>{product.short} × {quantity}</span>
              <span>{money(product.price * quantity)}</span>
            </div>
          ))}
          <div className="rw"><span>Subtotal</span><span>{money(subtotal)}</span></div>
          <div className="rw"><span>Standard shipping</span><span>{shippingCost() ? money(shippingCost()) : "Free"}</span></div>
          <div className="rw t"><span>Total payable</span><b>{money(total())}</b></div>
        </aside>
      </div>
    </main>
  );
}

function WishlistPage() {
  const { wishlist, productById: getProductById } = useStore();
  return <main className={`${pageClass} wrap page`}><span className="cap dk">Saved</span><h1 className="ph">Your wishlist</h1><div style={{ marginTop: 24 }}><ProductGrid products={wishlist.map(getProductById).filter(Boolean)} empty="Your wishlist is empty. Tap the heart on a fragrance to save it." /></div></main>;
}

function OrderPage() {
  const [sessionId, setSessionId] = useState("");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [isNew, setIsNew] = useState(false);
  const { productById: getProductById } = useStore();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setSessionId(params.get("session_id") || "");
    setIsNew(params.has("new"));
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    async function loadOrder() {
      for (let attempt = 0; attempt < 10; attempt += 1) {
        try {
          const response = await fetch(`/api/orders/session?session_id=${encodeURIComponent(sessionId)}`);
          const result = await response.json();
          if (response.status === 202) {
            if (attempt === 9) throw new Error("Payment is confirmed; your order is still processing. Refresh this page shortly.");
            await new Promise((resolve) => setTimeout(resolve, 1200));
            continue;
          }
          if (!response.ok) throw new Error(result.error || "We couldn’t load this order.");
          if (!cancelled) setOrder(result);
          return;
        } catch (loadError) {
          if (!cancelled) setError(loadError.message || "We couldn’t load this order.");
          return;
        }
      }
      if (!cancelled) setError("Payment is confirmed; your order is still processing. Refresh this page shortly.");
    }
    loadOrder();
    return () => { cancelled = true; };
  }, [sessionId]);

  if (!sessionId) return <main className={`${pageClass} wrap page`}><h1 className="ph">Order lookup</h1><p className="empty">Use the order tracking page to look up an order. <Link className="ul" href="/track">Track an order</Link>.</p></main>;
  if (!order) return <main className={`${pageClass} wrap page`}><p className={error ? "notice" : "empty"} role={error ? "alert" : "status"}>{error || "Confirming your payment and preparing your order…"}</p></main>;
  const stageIndex = order.status === "delivered" ? 3 : order.status === "shipped" ? 2 : order.status === "packed" ? 1 : 0;

  return (
    <main className={`${pageClass} wrap page`}>
      <span className="cap dk">{isNew ? "Thank you" : "Order details"}</span>
      <h1 className="ph">{order.status === "refunded" ? "Your payment was refunded" : isNew ? "Your order is confirmed" : `Order ${order.id}`}</h1>
      <p className="lead">Order <b>{order.id}</b> · {new Date(order.createdAt).toLocaleString()}</p>
      <p className="lead">Your order is linked to your customer account. Sign in there to follow delivery progress.</p>
      {order.status === "refunded" ? <p className="notice">We were unable to reserve all items, so your payment has been refunded. Please contact the store if you need help.</p> : (
        <>
          <div className="tl cap">{STAGES.map((stage, index) => <div key={stage} className={index <= stageIndex ? "on" : ""}>{stage}</div>)}</div>
          <section className="sum" style={{ maxWidth: 680 }}>
            <h2 style={{ fontSize: 30 }}>Items</h2>
            {order.items.map((item) => {
              const product = getProductById(item.product_id) || catalogProductById(item.product_id);
              return <div className="rw" key={item.product_id}><span>{product?.name || "Store product"} × {item.quantity}</span><span>{money(item.total_cents / 100)}</span></div>;
            })}
            <div className="rw t"><span>Total paid</span><b>{money(order.total / 100)}</b></div>
          </section>
          {order.statusHistory?.length > 0 && (
            <ol className="order-status-history">
              {order.statusHistory.map((event) => <li key={`${event.status}-${event.created_at}`}><b>{event.status.replaceAll("_", " ")}</b><time dateTime={event.created_at}>{new Date(event.created_at).toLocaleString()}</time></li>)}
            </ol>
          )}
        </>
      )}
      <p className="notice" style={{ marginTop: 22 }}>A receipt will be sent to the email address entered at checkout.</p>
    </main>
  );
}

const TRACKING_STEPS = [
  { key: "pending", label: "Placed", icon: "⏳", progress: 10, note: "Order placed" },
  { key: "paid", label: "Confirmed", icon: "💳", progress: 32, note: "Payment verified" },
  { key: "packed", label: "Packed", icon: "📦", progress: 55, note: "Packed & sealed" },
  { key: "shipped", label: "Dispatched", icon: "🚚", progress: 78, note: "In transit" },
  { key: "delivered", label: "Delivered", icon: "✅", progress: 100, note: "Delivered" },
];

function getStageIndex(status) {
  switch (status) {
    case "pending": return 0;
    case "paid": return 1;
    case "packed": return 2;
    case "shipped": return 3;
    case "delivered": return 4;
    default: return 0;
  }
}

function getStatusMessage(status, customerName) {
  const name = customerName ? customerName.split(" ")[0] : "Valued Customer";
  switch (status) {
    case "pending":
      return `Assalam-o-Alaikum ${name}! Your order has been placed and is currently awaiting fulfillment at our atelier.`;
    case "paid":
      return `Payment confirmed! Your order is queued for fragrance bottling and luxury packaging.`;
    case "packed":
      return `Your fragrance has been handcrafted, sealed and securely packaged in our signature box. Waiting for courier pickup.`;
    case "shipped":
      return `Your parcel is on the way! Our courier partner is delivering your package to your doorstep.`;
    case "delivered":
      return `Delivered! We hope you love wearing your Maison Ihsaan Ali signature fragrance.`;
    case "refunded":
      return `This order was cancelled or refunded. Please contact our client care if you need any assistance.`;
    default:
      return `Your order status is ${status ? status.replaceAll("_", " ") : "processing"}.`;
  }
}

function TrackPage() {
  const { user, authLoading, productById: getProductById } = useStore();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ordersList, setOrdersList] = useState([]);
  const [activeOrderId, setActiveOrderId] = useState("");

  const activeOrder = useMemo(() => {
    if (!ordersList.length) return null;
    return ordersList.find((o) => o.id === activeOrderId) || ordersList[0];
  }, [ordersList, activeOrderId]);

  const performLookup = useCallback(async ({ queryVal, idVal, emailVal }) => {
    const q = (queryVal !== undefined ? queryVal : "").trim();
    const id = (idVal !== undefined ? idVal : "").trim().toUpperCase();
    const em = (emailVal !== undefined ? emailVal : "").trim().toLowerCase();

    if (!q && !id && !em) {
      setError("Please enter your Tracking Number (e.g. IH070C77B7FA) or your Email address.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q,
          orderId: id,
          email: em,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Order not found.");

      const list = result.orders || (result.id ? [result] : []);
      if (!list.length) throw new Error("No orders found matching your search.");

      setOrdersList(list);
      if (id) {
        const found = list.find((o) => o.id === id);
        setActiveOrderId(found ? found.id : list[0].id);
      } else {
        setActiveOrderId(list[0].id);
      }
    } catch (lookupError) {
      setError(lookupError.message || "We couldn’t look up this order.");
      setOrdersList([]);
      setActiveOrderId("");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialOrder = params.get("order") || params.get("id") || "";
    const initialEmail = params.get("email") || "";

    if (initialOrder || initialEmail) {
      const initialVal = initialOrder || initialEmail;
      setQuery(initialVal);
      performLookup({ idVal: initialOrder, emailVal: initialEmail, queryVal: initialVal });
    } else if (user && user.email) {
      setQuery(user.email);
      performLookup({ emailVal: user.email, queryVal: user.email });
    }
  }, [user, performLookup]);

  function handleSearch(event) {
    if (event) event.preventDefault();
    performLookup({ queryVal: query });
  }

  const currentStageIndex = activeOrder ? getStageIndex(activeOrder.status) : 0;
  const currentStageConfig = TRACKING_STEPS[currentStageIndex] || TRACKING_STEPS[0];

  return (
    <main className={`${pageClass} wrap page`}>
      <div className="track-header-block">
        <span className="cap dk">REAL-TIME FULFILMENT TRACKING</span>
        <h1 className="ph">Track your fragrance order</h1>
        <p className="lead">
          Track by <b>Tracking Number</b> (e.g. IH070C77B7FA) or by <b>Email Address</b>. Neither is strictly required together — you can look up by either one!
        </p>
      </div>

      {/* Modern Search Bar */}
      <form className="track-search-card" onSubmit={handleSearch}>
        <div className="track-search-input-wrap">
          <span className="track-search-icon" aria-hidden="true">🔍</span>
          <input
            type="text"
            className="track-search-input"
            placeholder="Enter Order Tracking ID (e.g. IH070C77B7FA) or Email..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
            spellCheck="false"
          />
          {query && (
            <button
              type="button"
              className="track-clear-btn"
              onClick={() => {
                setQuery("");
                setError("");
              }}
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>
        <button className="btn cap track-search-submit" type="submit" disabled={loading}>
          {loading ? "Searching…" : "Track status →"}
        </button>
      </form>

      {error && (
        <div className="track-alert-card" role="alert">
          <span className="track-alert-icon">⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* Multi-Order Selector (Shown when customer has multiple orders) */}
      {ordersList.length > 1 && (
        <section className="track-multi-orders-section">
          <div className="track-multi-header">
            <div>
              <h3>Found {ordersList.length} orders for your search</h3>
              <p>Click on any order below to view its live status progress bar.</p>
            </div>
            <span className="track-multi-badge">{ordersList.length} orders</span>
          </div>

          <div className="track-orders-selector-grid">
            {ordersList.map((ord) => {
              const isSelected = ord.id === activeOrder?.id;
              const firstItem = ord.items?.[0];
              const itemCount = ord.items?.reduce((sum, i) => sum + (i.quantity || 1), 0) || 1;

              return (
                <button
                  key={ord.id}
                  type="button"
                  className={`track-order-card-btn ${isSelected ? "is-selected" : ""}`}
                  onClick={() => setActiveOrderId(ord.id)}
                >
                  <div className="track-card-btn-top">
                    <span className="track-card-id">{ord.id}</span>
                    <span className={`track-card-status status-${ord.status}`}>
                      <i className="track-status-dot" />
                      {ord.status === "pending" ? "Pending" :
                       ord.status === "paid" ? "Confirmed" :
                       ord.status === "packed" ? "Packed" :
                       ord.status === "shipped" ? "Shipped" :
                       ord.status === "delivered" ? "Delivered" :
                       ord.status.replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="track-card-btn-middle">
                    <span className="track-card-item-name">
                      {firstItem?.product_name || "Maison Ihsaan Ali"}
                      {itemCount > 1 && ` (+${itemCount - 1} more)`}
                    </span>
                    <b className="track-card-price">{money((ord.total || 0) / 100)}</b>
                  </div>

                  <div className="track-card-btn-footer">
                    <time dateTime={ord.createdAt}>
                      {new Date(ord.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </time>
                    <span className="track-card-action">
                      {isSelected ? "Currently viewing ✓" : "View bar →"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Slim Tracking Module with Live Status Bar */}
      {activeOrder && (
        <section className="track-slim-card" aria-label={`Tracking for Order ${activeOrder.id}`}>
          {/* Slim Header */}
          <div className="track-slim-topbar">
            <div className="track-slim-id-wrap">
              <span className="track-eyebrow">LIVE FULFILMENT STATUS</span>
              <h2>Order #{activeOrder.id}</h2>
              <time dateTime={activeOrder.createdAt}>
                Placed on {new Date(activeOrder.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
              </time>
            </div>

            <div className="track-slim-badges-wrap">
              <span className={`track-status-pill status-${activeOrder.status}`}>
                <span className="track-pill-pulse" />
                {activeOrder.status === "pending" ? "⏳ Fulfillment: Order Placed" :
                 activeOrder.status === "paid" ? "💳 Fulfillment: Confirmed" :
                 activeOrder.status === "packed" ? "📦 Fulfillment: Packed" :
                 activeOrder.status === "shipped" ? "🚚 Fulfillment: Dispatched" :
                 activeOrder.status === "delivered" ? "✅ Fulfillment: Delivered" :
                 activeOrder.status.replaceAll("_", " ")}
              </span>

              <span className={`track-payment-status-pill pay-${activeOrder.paymentStatus || "pending"}`}>
                {activeOrder.paymentStatus === "paid" ? "✅ Payment: Paid & Verified" :
                 activeOrder.paymentStatus === "submitted" ? "🔍 Payment: Slip Under Verification" :
                 activeOrder.paymentMethod === "cash_on_delivery" ? `💵 Cash on Delivery (Payable to Rider: Rs. ${((activeOrder.total || 0) / 100).toLocaleString()})` :
                 "⏳ Payment: Pending"}
              </span>

              {activeOrder.courierCn && (
                <span className="track-courier-pill">
                  📦 {activeOrder.courierName || "Courier"}: <b>{activeOrder.courierCn}</b>
                </span>
              )}
            </div>
          </div>

          {/* The Slim Visual Status Bar */}
          <div className="track-slim-progress-wrapper">
            <div className="track-progress-track">
              <div
                className="track-progress-fill"
                style={{ width: `${currentStageConfig.progress}%` }}
              >
                {/* Animated Moving Shipping Van */}
                <div className="track-animated-van-wrapper" title={`Current Stage: ${currentStageConfig.label}`}>
                  <div className="track-animated-van">
                    <span className="track-van-smoke" aria-hidden="true">💨</span>
                    <span className="track-van-icon" aria-hidden="true">🚚</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="track-steps-row">
              {TRACKING_STEPS.map((step, idx) => {
                const isDone = idx < currentStageIndex;
                const isCurrent = idx === currentStageIndex;
                const isFuture = idx > currentStageIndex;

                const historyEvent = (activeOrder.statusHistory || []).find((h) => h.status === step.key);

                return (
                  <div
                    key={step.key}
                    className={`track-step-item ${isDone ? "is-done" : ""} ${isCurrent ? "is-current" : ""} ${isFuture ? "is-future" : ""}`}
                  >
                    <div className="track-step-node">
                      <span className="track-node-icon">
                        {isDone ? "✓" : step.icon}
                      </span>
                      {isCurrent && <span className="track-node-halo" />}
                    </div>
                    <div className="track-step-info">
                      <strong>{step.label}</strong>
                      <small>
                        {historyEvent
                          ? new Date(historyEvent.created_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })
                          : step.note}
                      </small>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Status Message Banner */}
          <div className={`track-status-message-banner status-${activeOrder.status}`}>
            <span className="track-message-icon">
              {activeOrder.status === "pending" ? "⏳" :
               activeOrder.status === "paid" ? "💳" :
               activeOrder.status === "packed" ? "📦" :
               activeOrder.status === "shipped" ? "🚚" :
               activeOrder.status === "delivered" ? "✅" : "ℹ️"}
            </span>
            <p>{getStatusMessage(activeOrder.status, activeOrder.customerName)}</p>
          </div>

          {/* Dual Completed Confirmation Banner */}
          {activeOrder.status === "delivered" && activeOrder.paymentStatus === "paid" && (
            <div className="track-complete-celebration-banner">
              <span className="track-celebration-icon">🎉</span>
              <div>
                <strong>Order Delivery & Payment 100% Completed!</strong>
                <p>Your luxury package has been safely delivered and payment is confirmed & settled. Thank you for choosing Maison Ihsaan Ali.</p>
              </div>
            </div>
          )}

          {/* Collapsible Order Items & Details */}
          <details className="track-details-accordion" open>
            <summary>
              <span>Package Items & Delivery Details ({(activeOrder.items || []).length} items)</span>
              <b>Total: {money((activeOrder.total || 0) / 100)}</b>
            </summary>

            <div className="track-accordion-content">
              <div className="track-items-grid">
                {(activeOrder.items || []).map((item) => {
                  const product = getProductById(item.product_id) || catalogProductById(item.product_id);
                  const imageSrc = item.product_img || product?.img || "/assets/images/product-eau-de-parfum.jpg";
                  return (
                    <div className="track-item-card" key={item.product_id}>
                      <img src={imageSrc} alt="" className="track-item-thumb" />
                      <div className="track-item-info">
                        <b>{item.product_name || product?.name || "Maison Ihsaan Ali"}</b>
                        <small>{product?.size || "50 ml"} · Qty: {item.quantity}</small>
                        <span>{money((item.total_cents || item.unit_price_cents * item.quantity) / 100)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="track-footer-row">
                {activeOrder.address && (
                  <div className="track-address-box">
                    <span>Delivery destination:</span>
                    <b>{activeOrder.address}</b>
                  </div>
                )}
                <div className="track-total-box">
                  <span>Order total:</span>
                  <strong>{money((activeOrder.total || 0) / 100)}</strong>
                </div>
              </div>

              {activeOrder.statusHistory?.length > 0 && (
                <div className="track-history-log">
                  <h4>Status Timeline Log</h4>
                  <ol className="order-status-history">
                    {activeOrder.statusHistory.map((event) => (
                      <li key={`${event.status}-${event.created_at}`}>
                        <b>{event.status.replaceAll("_", " ")}</b>
                        <time dateTime={event.created_at}>
                          {new Date(event.created_at).toLocaleString()}
                        </time>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </details>
        </section>
      )}
    </main>
  );
}

function ContactPage() {
  const [feedback, setFeedback] = useState({ text: "", isError: false });
  const [busy, setBusy] = useState(false);

  async function send(event) {
    event.preventDefault();
    setFeedback({ text: "", isError: false });
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));

    if (!data.name.trim() || !EMAIL.test(data.email) || !data.msg.trim()) {
      setFeedback({ text: "Please enter your name, a valid email, and your message.", isError: true });
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name.trim(),
          email: data.email.trim(),
          message: data.msg.trim(),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not deliver your inquiry.");
      setFeedback({ text: result.message || "Thank you. Your inquiry has been dispatched to our concierge care.", isError: false });
      form.reset();
    } catch (err) {
      setFeedback({ text: err.message || "Message delivery failed. Please reach us at care@ehsaanali.com", isError: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={`${pageClass} wrap page`}>
      <span className="cap dk">Concierge</span><h1 className="ph">Client care & inquiry</h1>
      <div className="story">
        <section>
          <details><summary>How long does delivery take?</summary><p>Standard delivery across Pakistan takes 2–4 business days. Express courier delivery is available in major cities.</p></details>
          <details><summary>What payment methods are supported?</summary><p>We accept Cash on Delivery (COD), Direct Bank Transfer (IBFT), JazzCash, EasyPaisa, and major credit/debit cards.</p></details>
          <details><summary>Can I return or exchange a fragrance?</summary><p>Unopened bottles with their original box seal intact may be exchanged within 7 days. Please review our <Link className="ul" href="/policies#returns">returns policy</Link>.</p></details>
        </section>
        <form className="cf checkout-form" onSubmit={send}>
          <label>Full name<input name="name" autoComplete="name" placeholder="Your name" required /></label>
          <label>Email address<input name="email" type="email" autoComplete="email" placeholder="name@example.com" required /></label>
          <label>Message<textarea name="msg" rows="5" placeholder="How may our concierge assist your fragrance selection?" required /></label>
          {feedback.text && (
            <p className={feedback.isError ? "status-message" : "notice"} style={{ margin: "10px 0" }} role="status">
              {feedback.text}
            </p>
          )}
          <button className="btn cap" disabled={busy}>{busy ? "Transmitting…" : "Send message"}</button>
        </form>
      </div>
    </main>
  );
}

function StoryPage() {
  const { products } = useStore();
  const [customerReviews, setCustomerReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsLoadError, setReviewsLoadError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setReviewsLoading(true);
    setReviewsLoadError(false);
    Promise.all(products.map(async (product) => {
      const response = await fetch(`/api/reviews?productId=${encodeURIComponent(product.id)}`, { signal: controller.signal });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Customer reviews are temporarily unavailable.");
      return (result.reviews || []).map((review) => ({ ...review, productName: product.short }));
    }))
      .then((reviewsByProduct) => {
        const reviews = reviewsByProduct.flat().sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setCustomerReviews(reviews.slice(0, 3));
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setCustomerReviews([]);
          setReviewsLoadError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setReviewsLoading(false);
      });
    return () => controller.abort();
  }, [products]);

  return (
    <main className={`${pageClass} page client-story`}>
      <section className="story-intro">
        <span className="cap dk">The Ihsaan point of view</span>
        <h1 className="ph">A fragrance should feel like yours.</h1>
        <p className="lead">We compose each signature with room for individuality: three distinct fragrances, built to the same uncompromising standard. The right choice is the one that feels at home on you.</p>
        <Link className="btn cap" href="/shop">Discover the Collection <span>→</span></Link>
      </section>

      <section className="client-experience" id="client-experience">
        <div className="client-experience-heading">
          <span className="cap gold">Made personal</span>
          <h2>Your experience, at every step.</h2>
          <p>Explore at your pace. Get the details you need. Come back and tell us what you think.</p>
        </div>
        <div className="client-care-grid">
          <article className="client-care-card">
            <span className="client-care-number">01</span>
            <h3>Find your expression</h3>
            <p>Compare Eau de Parfum, Eau de Toilette and Extrait de Parfum to find the concentration that suits your style.</p>
            <Link href="/shop">Explore the collection <span aria-hidden="true">→</span></Link>
          </article>
          <article className="client-care-card">
            <span className="client-care-number">02</span>
            <h3>Stay in the know</h3>
            <p>Sign in to your account to look up an order and follow its status as it is packed, shipped and delivered.</p>
            <Link href="/track">Track an order <span aria-hidden="true">→</span></Link>
          </article>
          <article className="client-care-card">
            <span className="client-care-number">03</span>
            <h3>Your words matter</h3>
            <p>After trying a fragrance, share an honest review. Published reviews are shown here—never invented or pre-written.</p>
            <Link href={products[0] ? `/product?id=${products[0].id}#reviews` : "/shop"}>Read and write reviews <span aria-hidden="true">→</span></Link>
          </article>
        </div>
      </section>

      <section className="client-voices" aria-labelledby="client-voices-title">
        <div className="client-voices-heading">
          <div>
            <span className="cap dk">In their own words</span>
            <h2 id="client-voices-title">Notes from our clients.</h2>
          </div>
          <p>Reviews are shared by customers and published after moderation.</p>
        </div>
        {reviewsLoading ? <p className="empty" role="status">Loading customer reviews…</p> : reviewsLoadError ? (
          <p className="notice" role="alert">Customer reviews are temporarily unavailable. Please try again later.</p>
        ) : customerReviews.length ? (
          <div className="client-review-grid">
            {customerReviews.map((review) => (
              <article className="client-review-card" key={review.id}>
                <div className="client-review-meta">
                  <span className="stars" aria-label={`${review.stars} out of 5 stars`}>{"★".repeat(review.stars)}{"☆".repeat(5 - review.stars)}</span>
                  {review.verifiedPurchase && <span className="review-verified">Verified purchase</span>}
                </div>
                <blockquote>{review.text}</blockquote>
                <div className="client-review-byline"><b>{review.name}</b><span>{review.productName}</span></div>
              </article>
            ))}
          </div>
        ) : (
          <div className="client-review-empty">
            <p>Our first customer notes will appear here as reviews are approved.</p>
            <Link className="ul" href="/shop">Explore the collection</Link>
          </div>
        )}
      </section>
    </main>
  );
}

function PoliciesPage() {
  return (
    <main className={`${pageClass} wrap page`}>
      <span className="cap dk">Maison Protocol</span>
      <h1 className="ph">Shipping, returns & authenticity</h1>
      <p className="lead">
        Maison Ihsaan Ali operates under strict artisanal standards. Each bottle is individually inspected and shipped in secure luxury presentation packaging.
      </p>
      <section id="shipping" className="post">
        <h3>Nationwide Courier Shipping (Pakistan)</h3>
        <p>
          We provide complimentary courier shipping on all orders across Pakistan via Trax, TCS, and Leopards Courier. Orders placed before 3:00 PM PKT are dispatched same-day. Delivery timeline is 2–3 business days for Karachi, Lahore, and Islamabad/Rawalpindi, and 3–4 business days for all other cities and regions. Cash on Delivery (COD) and Direct Bank Transfer (IBFT / JazzCash / EasyPaisa) are fully supported.
        </p>
      </section>
      <section id="returns" className="post">
        <h3>7-Day Exchange & Returns Policy</h3>
        <p>
          If your fragrance arrives damaged or defective, or if you wish to exchange an unopened bottle, contact our Client Concierge within 7 days of delivery. For hygiene and artisanal preservation, bottles with broken tamper-evident seals cannot be returned.
        </p>
      </section>
      <section id="privacy" className="post">
        <h3>French Concentrates & Quality Guarantee</h3>
        <p>
          All Maison Ihsaan Ali extraits and perfumes are formulated using pure French fragrance absolutes and aged denatured organic alcohol. We never dilute our batches or use synthetic fillers. Each batch has a guaranteed longevity of 12–14+ hours.
        </p>
      </section>
      <section id="terms" className="post">
        <h3>Data Protection & Client Privacy</h3>
        <p>
          Your personal details, contact number, and delivery address are strictly encrypted and used solely for courier fulfillment and order tracking notifications. We never share customer data with third parties.
        </p>
      </section>
    </main>
  );
}

function NotFoundPage() {
  return <main className={`${pageClass} wrap page`}><span className="cap dk">404</span><h1 className="ph">This page isn’t here.</h1><p className="lead">The link may be old or mistyped.</p><Link className="btn cap" href="/shop">Back to the shop</Link></main>;
}

export default function Storefront({ kind }) {
  const pages = {
    home: HomePage,
    shop: ShopPage,
    product: ProductPage,
    cart: CartPage,
    checkout: CheckoutPage,
    wishlist: WishlistPage,
    order: OrderPage,
    track: TrackPage,
    contact: ContactPage,
    story: StoryPage,
    policies: PoliciesPage,
    notFound: NotFoundPage,
  };
  const Page = pages[kind] || NotFoundPage;
  return <Page />;
}
