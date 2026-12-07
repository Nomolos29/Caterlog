import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const revalidate = 180;
export const alt = "Caterlog Storefront Preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.API_BASE_URL ||
  "https://caterlog-backend.vercel.app"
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
    hero?: {
      badge?: string;
      headline?: string;
      subheadline?: string;
      ctaLabel?: string;
      imageUrl?: string;
    };
    announcementBar?: {
      enabled?: boolean;
      text?: string;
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

function isRenderableImage(url?: string): boolean {
  if (!url) return false;
  return (
    url.startsWith("data:image/jpeg") ||
    url.startsWith("data:image/png") ||
    url.startsWith("https://") ||
    url.startsWith("http://")
  );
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
  const accent = data?.storefrontConfig?.theme?.accentColor || "#0d5c3a";
  const surfaceMode = data?.storefrontConfig?.theme?.surfaceMode || "light";

  const isDark = surfaceMode === "dark";
  const isWarm = surfaceMode === "warm";

  const canvasBg = isDark
    ? "linear-gradient(135deg, #090d16 0%, #111827 55%, #0f172a 100%)"
    : isWarm
    ? "linear-gradient(135deg, #f8f3ec 0%, #f2e9dc 55%, #ede2d2 100%)"
    : "linear-gradient(135deg, #f8fafc 0%, #eef2f6 55%, #e6edf5 100%)";

  const frameBg = isDark ? "#0f172a" : "#ffffff";
  const heroBg = isDark ? "#1e293b" : isWarm ? "#faf6f0" : "#f8fafc";
  const cardBg = isDark ? "#162033" : "#ffffff";
  const textPrimary = isDark ? "#f8fafc" : "#0f172a";
  const textMuted = isDark ? "#94a3b8" : "#64748b";
  const borderCol = isDark ? "#263348" : "#e2e8f0";

  const allProducts = data?.products || [];
  const bestSellers = (
    data?.bestSellers && data.bestSellers.length > 0
      ? data.bestSellers
      : allProducts.slice(0, 4)
  ).slice(0, 4);

  const heroHeadline =
    data?.storefrontConfig?.hero?.headline || `Elevate Your Everyday Style`;
  const heroWords = heroHeadline.trim().split(/\s+/);
  const heroFirstPart = heroWords.slice(0, Math.max(1, heroWords.length - 2)).join(" ");
  const heroHighlightPart =
    heroWords.length > 2 ? heroWords.slice(heroWords.length - 2).join(" ") : "";

  const heroSub =
    data?.storefrontConfig?.hero?.subheadline ||
    `Modern essentials crafted for quality, value, and instant doorstep delivery from ${businessName}.`;
  const heroCta = data?.storefrontConfig?.hero?.ctaLabel || "SHOP COLLECTION";
  const heroBadge = data?.storefrontConfig?.hero?.badge || "FEATURED COLLECTION";

  const rawHeroImage =
    data?.storefrontConfig?.hero?.imageUrl || bestSellers[0]?.primaryImageUrl || "";
  const heroImage = isRenderableImage(rawHeroImage) ? rawHeroImage : "";

  const announcement =
    data?.storefrontConfig?.announcementBar?.enabled &&
    data?.storefrontConfig?.announcementBar?.text
      ? data.storefrontConfig.announcementBar.text
      : `VERIFIED ONLINE STORE · ${data?.vendor?.baseCity || "LAGOS"}, ${data?.vendor?.baseState || "NIGERIA"} · INSTANT CHECKOUT`;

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
          padding: "20px 34px 18px",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top Editorial Showcase Header (Inspired by shared storelink.jpg & 2jpg) */}
        <div
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 10px 6px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "10px",
                background: accent,
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "17px",
                fontWeight: 900,
                boxShadow: "0 8px 20px rgba(0,0,0,0.16)",
              }}
            >
              {businessName.slice(0, 1).toUpperCase()}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: "20px",
                  fontWeight: 900,
                  color: textPrimary,
                  letterSpacing: "-0.5px",
                  lineHeight: 1.05,
                }}
              >
                {businessName.slice(0, 34).toUpperCase()}
              </span>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: textMuted,
                  letterSpacing: "0.8px",
                }}
              >
                @{cleanSlug} · OFFICIAL ONLINE STOREFRONT
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {isVerified && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 14px",
                  borderRadius: "999px",
                  background: isDark ? "#064e3b" : "#ecfdf5",
                  border: `1px solid ${isDark ? "#059669" : "#a7f3d0"}`,
                  color: isDark ? "#6ee7b7" : "#065f46",
                  fontSize: "12px",
                  fontWeight: 800,
                }}
              >
                <span>✓</span>
                <span>Verified Store</span>
              </div>
            )}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "6px 14px",
                borderRadius: "999px",
                background: cardBg,
                border: `1px solid ${borderCol}`,
                color: textPrimary,
                fontSize: "12px",
                fontWeight: 800,
              }}
            >
              {allProducts.length} {allProducts.length === 1 ? "Product" : "Products"} Ready
            </div>
          </div>
        </div>

        {/* Elevated Tablet / Browser Storefront Mockup Frame */}
        <div
          style={{
            width: "1132px",
            height: "524px",
            display: "flex",
            flexDirection: "column",
            background: frameBg,
            borderRadius: "22px",
            border: `2px solid ${borderCol}`,
            overflow: "hidden",
            boxShadow: "0 28px 65px rgba(15, 23, 42, 0.22)",
          }}
        >
          {/* Announcement Bar */}
          <div
            style={{
              width: "100%",
              height: "24px",
              background: "#0f172a",
              color: "#f8fafc",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "10px",
              fontWeight: 700,
              letterSpacing: "1.5px",
              textTransform: "uppercase",
            }}
          >
            {announcement.slice(0, 92)}
          </div>

          {/* Mini Store Nav Bar */}
          <div
            style={{
              width: "100%",
              height: "42px",
              padding: "0 28px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: `1px solid ${borderCol}`,
            }}
          >
            <span
              style={{
                fontSize: "15px",
                fontWeight: 900,
                color: textPrimary,
                letterSpacing: "1px",
                textTransform: "uppercase",
              }}
            >
              {businessName.slice(0, 26)}
            </span>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "18px",
                fontSize: "11px",
                fontWeight: 600,
                color: textMuted,
              }}
            >
              <span>Home</span>
              <span>Shop</span>
              <span>Best Sellers</span>
              <span>Track Order</span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "4px 10px",
                borderRadius: "999px",
                background: accent,
                color: "#ffffff",
                fontSize: "10px",
                fontWeight: 800,
              }}
            >
              <span>SHOP LIVE</span>
            </div>
          </div>

          {/* Editorial Hero Banner */}
          <div
            style={{
              width: "100%",
              height: "194px",
              background: heroBg,
              padding: "18px 32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "24px",
              borderBottom: `1px solid ${borderCol}`,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                maxWidth: "600px",
                gap: "7px",
              }}
            >
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 800,
                  letterSpacing: "1.8px",
                  textTransform: "uppercase",
                  color: accent,
                }}
              >
                {heroBadge.slice(0, 32)}
              </span>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                  fontSize: "32px",
                  fontWeight: 900,
                  lineHeight: 1.08,
                  letterSpacing: "-0.7px",
                  color: textPrimary,
                }}
              >
                <span>{heroFirstPart.slice(0, 36)}</span>
                {heroHighlightPart && (
                  <span style={{ color: accent }}>{heroHighlightPart.slice(0, 24)}</span>
                )}
              </div>
              <div
                style={{
                  fontSize: "13px",
                  lineHeight: 1.38,
                  color: textMuted,
                }}
              >
                {heroSub.slice(0, 112)}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "4px" }}>
                <div
                  style={{
                    background: accent,
                    color: "#ffffff",
                    padding: "9px 20px",
                    borderRadius: "8px",
                    fontSize: "11px",
                    fontWeight: 800,
                    letterSpacing: "0.9px",
                    textTransform: "uppercase",
                  }}
                >
                  {heroCta.slice(0, 22)}
                </div>
                <span style={{ fontSize: "11px", fontWeight: 700, color: textMuted }}>
                  ★★★★★ Trusted Merchant
                </span>
              </div>
            </div>

            {/* Hero Showcase Image */}
            <div
              style={{
                width: "360px",
                height: "158px",
                borderRadius: "14px",
                overflow: "hidden",
                background: isDark ? "#0f172a" : "#e2e8f0",
                border: `1px solid ${borderCol}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 12px 28px rgba(15, 23, 42, 0.14)",
              }}
            >
              {heroImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={heroImage}
                  alt={businessName}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <span style={{ fontSize: "16px", fontWeight: 800, color: textMuted }}>
                  {businessName}
                </span>
              )}
            </div>
          </div>

          {/* 4-Column Trust Strip (Just like shared storelink.jpg) */}
          <div
            style={{
              width: "100%",
              height: "34px",
              padding: "0 32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: `1px solid ${borderCol}`,
              fontSize: "10px",
              fontWeight: 700,
              color: textMuted,
              letterSpacing: "0.4px",
            }}
          >
            <span>🚚 FAST DOORSTEP DELIVERY</span>
            <span>🔒 SECURE ESCROW CHECKOUT</span>
            <span>✨ VERIFIED QUALITY ITEMS</span>
            <span>📦 LIVE ORDER TRACKING</span>
          </div>

          {/* Best Sellers Grid (4 Real Product Cards) */}
          <div
            style={{
              flex: 1,
              padding: "12px 28px 14px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "8px",
              }}
            >
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 900,
                  letterSpacing: "2px",
                  textTransform: "uppercase",
                  color: textPrimary,
                }}
              >
                BEST SELLERS
              </span>
            </div>

            <div style={{ display: "flex", gap: "14px", width: "100%" }}>
              {bestSellers.length > 0 ? (
                bestSellers.map((prod) => {
                  const pImg = isRenderableImage(prod.primaryImageUrl) ? prod.primaryImageUrl : "";
                  const priceLabel =
                    prod.basePriceFormatted ||
                    (prod.basePriceNaira
                      ? `₦${Number(prod.basePriceNaira).toLocaleString("en-NG")}`
                      : "");
                  return (
                    <div
                      key={prod.id}
                      style={{
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                        background: cardBg,
                        borderRadius: "12px",
                        border: `1px solid ${borderCol}`,
                        overflow: "hidden",
                        padding: "8px",
                        gap: "6px",
                        boxShadow: "0 4px 12px rgba(15, 23, 42, 0.05)",
                      }}
                    >
                      <div
                        style={{
                          width: "100%",
                          height: "104px",
                          borderRadius: "8px",
                          overflow: "hidden",
                          background: heroBg,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {pImg ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={pImg}
                            alt={prod.name}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : (
                          <span style={{ fontSize: "11px", color: textMuted, fontWeight: 700 }}>
                            {prod.name.slice(0, 14)}
                          </span>
                        )}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "3px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 800,
                            color: textPrimary,
                            textAlign: "center",
                          }}
                        >
                          {prod.name.slice(0, 22)}
                        </span>
                        <span
                          style={{
                            fontSize: "12px",
                            fontWeight: 900,
                            color: accent,
                          }}
                        >
                          {priceLabel}
                        </span>
                        <div
                          style={{
                            width: "100%",
                            textAlign: "center",
                            background: accent,
                            color: "#ffffff",
                            fontSize: "9px",
                            fontWeight: 800,
                            letterSpacing: "0.8px",
                            padding: "4px 0",
                            borderRadius: "6px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          ADD TO CART
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div
                  style={{
                    flex: 1,
                    height: "160px",
                    borderRadius: "14px",
                    background: heroBg,
                    border: `1px solid ${borderCol}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: textMuted,
                    fontSize: "14px",
                    fontWeight: 700,
                  }}
                >
                  Tap to explore {businessName}&apos;s live online catalog
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Subtle Brand Attribution */}
        <div
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "24px",
            fontSize: "10px",
            fontWeight: 700,
            color: textMuted,
            letterSpacing: "0.8px",
            textTransform: "uppercase",
          }}
        >
          <span>INSTANT CHECKOUT</span>
          <span>·</span>
          <span>VERIFIED INVENTORY</span>
          <span>·</span>
          <span>POWERED BY CATERLOG</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
