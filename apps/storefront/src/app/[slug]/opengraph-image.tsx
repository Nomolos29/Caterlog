import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const revalidate = 180;
export const alt = "Caterlog Storefront Preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.API_BASE_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://caterlog-backend.vercel.app"
    : "http://127.0.0.1:4000")
).replace(/\/+$/, "");

interface OgStorefrontData {
  vendor: {
    businessName: string;
    slug: string;
    verificationStatus?: string;
    baseCity?: string;
    baseState?: string;
  };
  storefrontConfig?: {
    theme?: {
      accentColor?: string;
      surfaceMode?: "light" | "warm" | "dark";
    };
    copy?: {
      announcementText?: string;
      heroSubtitle?: string;
      heroTitle?: string;
      heroDescription?: string;
      heroPrimaryCta?: string;
      heroImageUrl?: string;
    };
    visibility?: {
      showAnnouncementBar?: boolean;
    };
  };
  products?: Array<{
    id: string;
    name: string;
    basePriceFormatted?: string;
    basePriceNaira?: number;
    primaryImageUrl?: string;
    availableStock?: number;
  }>;
  bestSellers?: Array<{
    id: string;
    name: string;
    basePriceFormatted?: string;
    basePriceNaira?: number;
    primaryImageUrl?: string;
    availableStock?: number;
  }>;
}

function resolveOgImageUrl(url?: string): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (trimmed.startsWith("/api/v1/media/")) {
    return `${API_BASE}${trimmed}`;
  }
  if (
    trimmed.startsWith("data:image/jpeg") ||
    trimmed.startsWith("data:image/png") ||
    trimmed.startsWith("data:image/webp") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  ) {
    return trimmed;
  }
  return "";
}

export default async function StorefrontOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cleanSlug = decodeURIComponent(slug || "").trim();

  let data: OgStorefrontData | null = null;
  try {
    const res = await fetch(
      `${API_BASE}/api/v1/public/storefront/${encodeURIComponent(cleanSlug)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      data = (await res.json()) as OgStorefrontData;
    }
  } catch {
    data = null;
  }

  const businessName = data?.vendor?.businessName || cleanSlug || "Caterlog Store";
  const isVerified = data?.vendor?.verificationStatus === "VERIFIED";
  const accent = data?.storefrontConfig?.theme?.accentColor || "#556B45";
  const surfaceMode = data?.storefrontConfig?.theme?.surfaceMode || "light";

  const isDark = surfaceMode === "dark";
  const isWarm = surfaceMode === "warm";

  // Studio white/pearl backdrop matching shared storelink.jpg & shared storelink.2jpg.jpg
  const canvasBg = isDark
    ? "linear-gradient(155deg, #0b1120 0%, #111827 55%, #0f172a 100%)"
    : isWarm
    ? "linear-gradient(155deg, #fdfbf7 0%, #f5efe6 55%, #eee5d8 100%)"
    : "linear-gradient(155deg, #ffffff 0%, #f8fafc 55%, #f1f5f9 100%)";

  const frameBg = isDark ? "#0f172a" : "#ffffff";
  const heroBg = isDark ? "#1e293b" : isWarm ? "#f8f4ee" : "#f3f4f3";
  const cardImgBg = isDark ? "#162033" : "#f4f5f6";
  const textPrimary = isDark ? "#f8fafc" : "#111827";
  const textMuted = isDark ? "#94a3b8" : "#64748b";
  const borderCol = isDark ? "#263348" : "#e5e7eb";

  const allProducts = data?.products || [];
  const bestSellers = (
    data?.bestSellers && data.bestSellers.length > 0
      ? data.bestSellers
      : allProducts.slice(0, 4)
  ).slice(0, 4);

  const heroHeadline =
    data?.storefrontConfig?.copy?.heroTitle || "Elevate Your Everyday";
  const heroWords = heroHeadline.trim().split(/\s+/);
  const heroFirstLine = heroWords.slice(0, Math.ceil(heroWords.length / 2)).join(" ");
  const heroSecondLine = heroWords.slice(Math.ceil(heroWords.length / 2)).join(" ");

  const heroSub =
    data?.storefrontConfig?.copy?.heroDescription ||
    `Timeless quality & curated essentials from ${businessName}. Instant doorstep delivery.`;
  const heroCta = (data?.storefrontConfig?.copy?.heroPrimaryCta || "SHOP NOW").toUpperCase();
  const heroBadge = (data?.storefrontConfig?.copy?.heroSubtitle || "NEW COLLECTION").toUpperCase();

  const heroImage =
    resolveOgImageUrl(data?.storefrontConfig?.copy?.heroImageUrl) ||
    resolveOgImageUrl(bestSellers[0]?.primaryImageUrl);

  const announcement =
    data?.storefrontConfig?.visibility?.showAnnouncementBar !== false &&
    data?.storefrontConfig?.copy?.announcementText
      ? data.storefrontConfig.copy.announcementText.toUpperCase()
      : `VERIFIED ONLINE STOREFRONT · ${(data?.vendor?.baseCity || "LAGOS").toUpperCase()}, ${(data?.vendor?.baseState || "NIGERIA").toUpperCase()} · INSTANT CHECKOUT`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          background: canvasBg,
          padding: "16px 46px 14px",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top Centered Editorial Showcase Header (Exact match to shared storelink.jpg) */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "4px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "8px",
                background: accent,
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "15px",
                fontWeight: 900,
              }}
            >
              {businessName.charAt(0).toUpperCase()}
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 900,
                letterSpacing: "0.04em",
                color: textPrimary,
                display: "flex",
              }}
            >
              {businessName.toUpperCase().slice(0, 32)}
            </div>
            {isVerified && (
              <div
                style={{
                  fontSize: "10px",
                  fontWeight: 800,
                  color: "#ffffff",
                  background: accent,
                  padding: "3px 9px",
                  borderRadius: "999px",
                  display: "flex",
                }}
              >
                ✓ VERIFIED
              </div>
            )}
          </div>
          <div
            style={{
              width: "44px",
              height: "3px",
              borderRadius: "999px",
              background: accent,
              display: "flex",
            }}
          />
          <div
            style={{
              fontSize: "11px",
              fontWeight: 600,
              letterSpacing: "0.06em",
              color: textMuted,
              display: "flex",
            }}
          >
            Official Online Storefront • Best Sellers &amp; Instant Checkout • caterlog.store/{cleanSlug}
          </div>
        </div>

        {/* Elevated Browser / Tablet Storefront Mockup Frame */}
        <div
          style={{
            width: "1060px",
            height: "512px",
            display: "flex",
            flexDirection: "column",
            background: frameBg,
            borderRadius: "20px",
            border: `1px solid ${borderCol}`,
            boxShadow: isDark
              ? "0 28px 70px rgba(0,0,0,0.65)"
              : "0 26px 65px rgba(15,23,42,0.16)",
            overflow: "hidden",
          }}
        >
          {/* Black Announcement Bar */}
          <div
            style={{
              width: "100%",
              height: "24px",
              background: "#111827",
              color: "#f8fafc",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "9px",
              fontWeight: 700,
              letterSpacing: "0.14em",
            }}
          >
            {announcement.slice(0, 96)}
          </div>

          {/* Storefront Navbar */}
          <div
            style={{
              width: "100%",
              height: "40px",
              padding: "0 28px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: `1px solid ${borderCol}`,
            }}
          >
            <div
              style={{
                fontSize: "14px",
                fontWeight: 900,
                letterSpacing: "0.12em",
                color: textPrimary,
                display: "flex",
              }}
            >
              {businessName.toUpperCase().slice(0, 22)}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "24px",
                fontSize: "10px",
                fontWeight: 700,
                letterSpacing: "0.08em",
                color: textMuted,
              }}
            >
              <span style={{ color: textPrimary }}>SHOP</span>
              <span>COLLECTIONS</span>
              <span>BEST SELLERS</span>
              <span>ABOUT</span>
              <span>CONTACT</span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                fontSize: "11px",
                fontWeight: 700,
                color: textPrimary,
              }}
            >
              <span>🔍</span>
              <span>👤</span>
              <div
                style={{
                  background: accent,
                  color: "#ffffff",
                  padding: "2px 8px",
                  borderRadius: "999px",
                  fontSize: "10px",
                  fontWeight: 800,
                  display: "flex",
                }}
              >
                🛍 {allProducts.length}
              </div>
            </div>
          </div>

          {/* Split Editorial Hero Banner */}
          <div
            style={{
              width: "100%",
              height: "204px",
              background: heroBg,
              padding: "18px 34px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "24px",
            }}
          >
            <div
              style={{
                width: "46%",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div
                style={{
                  fontSize: "10px",
                  fontWeight: 800,
                  letterSpacing: "0.16em",
                  color: textMuted,
                  display: "flex",
                }}
              >
                {heroBadge.slice(0, 30)}
              </div>
              <div
                style={{
                  fontSize: "30px",
                  fontWeight: 900,
                  lineHeight: 1.08,
                  color: textPrimary,
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <span>{heroFirstLine.slice(0, 26)}</span>
                {heroSecondLine ? (
                  <span style={{ color: accent }}>{heroSecondLine.slice(0, 26)}</span>
                ) : null}
              </div>
              <div
                style={{
                  fontSize: "11px",
                  lineHeight: 1.4,
                  color: textMuted,
                  display: "flex",
                }}
              >
                {heroSub.slice(0, 96)}
              </div>
              <div style={{ display: "flex", marginTop: "4px" }}>
                <div
                  style={{
                    background: accent,
                    color: "#ffffff",
                    fontSize: "10px",
                    fontWeight: 800,
                    letterSpacing: "0.1em",
                    padding: "8px 18px",
                    borderRadius: "4px",
                    display: "flex",
                  }}
                >
                  {heroCta.slice(0, 20)}
                </div>
              </div>
            </div>

            <div
              style={{
                width: "50%",
                height: "174px",
                borderRadius: "10px",
                overflow: "hidden",
                background: isDark ? "#0f172a" : "#e5e7eb",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {heroImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={heroImage}
                  alt={businessName}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
              ) : (
                <div
                  style={{
                    fontSize: "18px",
                    fontWeight: 800,
                    color: accent,
                    display: "flex",
                  }}
                >
                  {businessName}
                </div>
              )}
            </div>
          </div>

          {/* 4-Column Trust Strip */}
          <div
            style={{
              width: "100%",
              height: "42px",
              padding: "0 34px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: `1px solid ${borderCol}`,
              borderBottom: `1px solid ${borderCol}`,
            }}
          >
            {[
              { icon: "📦", title: "FAST DELIVERY", sub: "Doorstep dispatch" },
              { icon: "★", title: "PREMIUM QUALITY", sub: "Carefully curated" },
              { icon: "↺", title: "VERIFIED SELLER", sub: "Trusted storefront" },
              { icon: "🔒", title: "SECURE CHECKOUT", sub: "Instant confirmation" },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <div
                  style={{
                    fontSize: "13px",
                    color: accent,
                    display: "flex",
                  }}
                >
                  {item.icon}
                </div>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span
                    style={{
                      fontSize: "9px",
                      fontWeight: 800,
                      letterSpacing: "0.06em",
                      color: textPrimary,
                    }}
                  >
                    {item.title}
                  </span>
                  <span style={{ fontSize: "8px", color: textMuted }}>{item.sub}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Best Sellers 4-Column Product Grid */}
          <div
            style={{
              flex: 1,
              width: "100%",
              padding: "10px 34px 12px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            <div
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "center",
                fontSize: "11px",
                fontWeight: 900,
                letterSpacing: "0.14em",
                color: textPrimary,
              }}
            >
              BEST SELLERS
            </div>

            <div
              style={{
                width: "100%",
                flex: 1,
                display: "flex",
                gap: "14px",
              }}
            >
              {(bestSellers.length > 0
                ? bestSellers
                : [
                    { id: "1", name: "Signature Collection", basePriceFormatted: "Shop Now" },
                    { id: "2", name: "New Arrival", basePriceFormatted: "Shop Now" },
                    { id: "3", name: "Featured Essential", basePriceFormatted: "Shop Now" },
                    { id: "4", name: "Top Rated Item", basePriceFormatted: "Shop Now" },
                  ]
              ).map((item) => {
                const imgUrl = resolveOgImageUrl(item.primaryImageUrl);
                const priceText =
                  item.basePriceFormatted ||
                  (typeof item.basePriceNaira === "number"
                    ? `₦${item.basePriceNaira.toLocaleString()}`
                    : "Shop Now");

                return (
                  <div
                    key={item.id}
                    style={{
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "5px",
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        height: "102px",
                        borderRadius: "8px",
                        background: cardImgBg,
                        border: `1px solid ${borderCol}`,
                        overflow: "hidden",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {imgUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imgUrl}
                          alt={item.name}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      ) : (
                        <span style={{ fontSize: "22px" }}>🛍️</span>
                      )}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "2px",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "9px",
                          fontWeight: 800,
                          letterSpacing: "0.04em",
                          color: textPrimary,
                          display: "flex",
                        }}
                      >
                        {item.name.toUpperCase().slice(0, 20)}
                      </div>
                      <div
                        style={{
                          fontSize: "10px",
                          fontWeight: 700,
                          color: textMuted,
                          display: "flex",
                        }}
                      >
                        {priceText}
                      </div>
                    </div>

                    <div
                      style={{
                        background: accent,
                        color: "#ffffff",
                        fontSize: "8px",
                        fontWeight: 800,
                        letterSpacing: "0.08em",
                        padding: "5px 14px",
                        borderRadius: "4px",
                        display: "flex",
                      }}
                    >
                      ADD TO CART
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
