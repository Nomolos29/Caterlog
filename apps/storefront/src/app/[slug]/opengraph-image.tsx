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

  const outerBg = isDark ? "#0b1120" : isWarm ? "#f5efe6" : "#f1f5f9";
  const cardBg = isDark ? "#111827" : "#ffffff";
  const heroBg = isDark ? "#1e293b" : isWarm ? "#faf6f0" : "#f8fafc";
  const textPrimary = isDark ? "#f8fafc" : "#0f172a";
  const textMuted = isDark ? "#94a3b8" : "#64748b";
  const borderCol = isDark ? "#1f2937" : "#e2e8f0";

  const bestSellers = (
    data?.bestSellers && data.bestSellers.length > 0
      ? data.bestSellers
      : (data?.products || []).slice(0, 4)
  ).slice(0, 4);

  const heroHeadline =
    data?.storefrontConfig?.hero?.headline || `Elevate Your Everyday with ${businessName}`;
  const heroSub =
    data?.storefrontConfig?.hero?.subheadline ||
    `Shop curated best sellers from ${businessName} with verified checkout & doorstep delivery.`;
  const heroCta = data?.storefrontConfig?.hero?.ctaLabel || "SHOP NOW";
  const heroBadge = data?.storefrontConfig?.hero?.badge || "NEW COLLECTION";

  const rawHeroImage =
    data?.storefrontConfig?.hero?.imageUrl || bestSellers[0]?.primaryImageUrl || "";
  const heroImage = isRenderableImage(rawHeroImage) ? rawHeroImage : "";

  const announcement =
    data?.storefrontConfig?.announcementBar?.enabled &&
    data?.storefrontConfig?.announcementBar?.text
      ? data.storefrontConfig.announcementBar.text
      : `VERIFIED STOREFRONT · INSTANT CHECKOUT · ${data?.vendor?.baseCity || "LAGOS"}, ${data?.vendor?.baseState || "NIGERIA"}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: outerBg,
          padding: "24px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Browser / Storefront Frame (Inspired by shared storelink.jpg) */}
        <div
          style={{
            width: "1152px",
            height: "582px",
            display: "flex",
            flexDirection: "column",
            background: cardBg,
            borderRadius: "24px",
            border: `2px solid ${borderCol}`,
            overflow: "hidden",
            boxShadow: "0 24px 60px rgba(15, 23, 42, 0.16)",
          }}
        >
          {/* Announcement Bar */}
          <div
            style={{
              width: "100%",
              height: "28px",
              background: "#0f172a",
              color: "#f8fafc",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "1.4px",
              textTransform: "uppercase",
            }}
          >
            {announcement.slice(0, 88)}
          </div>

          {/* Store Navigation Header */}
          <div
            style={{
              width: "100%",
              height: "52px",
              padding: "0 32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: `1px solid ${borderCol}`,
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
                  fontSize: "14px",
                  fontWeight: 900,
                }}
              >
                {businessName.slice(0, 1).toUpperCase()}
              </div>
              <span
                style={{
                  fontSize: "18px",
                  fontWeight: 900,
                  color: textPrimary,
                  letterSpacing: "-0.3px",
                }}
              >
                {businessName.slice(0, 32)}
              </span>
              {isVerified && (
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#065f46",
                    background: "#d1fae5",
                    padding: "3px 9px",
                    borderRadius: "999px",
                  }}
                >
                  ✓ Verified
                </span>
              )}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "20px",
                fontSize: "12px",
                fontWeight: 600,
                color: textMuted,
              }}
            >
              <span>Shop</span>
              <span>Best Sellers</span>
              <span>Track Order</span>
              <span
                style={{
                  color: accent,
                  fontWeight: 800,
                }}
              >
                @{cleanSlug}
              </span>
            </div>
          </div>

          {/* Dynamic Store Hero Section */}
          <div
            style={{
              width: "100%",
              height: "228px",
              background: heroBg,
              padding: "22px 36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "28px",
              borderBottom: `1px solid ${borderCol}`,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                maxWidth: "630px",
                gap: "10px",
              }}
            >
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  letterSpacing: "1.6px",
                  textTransform: "uppercase",
                  color: accent,
                }}
              >
                {heroBadge.slice(0, 36)}
              </span>
              <div
                style={{
                  fontSize: "34px",
                  fontWeight: 900,
                  lineHeight: 1.12,
                  color: textPrimary,
                  letterSpacing: "-0.6px",
                }}
              >
                {heroHeadline.slice(0, 62)}
              </div>
              <div
                style={{
                  fontSize: "14px",
                  lineHeight: 1.4,
                  color: textMuted,
                }}
              >
                {heroSub.slice(0, 115)}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "4px" }}>
                <div
                  style={{
                    background: accent,
                    color: "#ffffff",
                    padding: "10px 22px",
                    borderRadius: "10px",
                    fontSize: "12px",
                    fontWeight: 800,
                    letterSpacing: "0.8px",
                    textTransform: "uppercase",
                  }}
                >
                  {heroCta.slice(0, 20)}
                </div>
                <span style={{ fontSize: "12px", fontWeight: 600, color: textMuted }}>
                  Fast Delivery · Escrow Protected
                </span>
              </div>
            </div>

            {/* Hero Product / Cover Photo */}
            <div
              style={{
                width: "340px",
                height: "184px",
                borderRadius: "16px",
                overflow: "hidden",
                background: isDark ? "#0f172a" : "#e2e8f0",
                border: `1px solid ${borderCol}`,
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
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    color: textMuted,
                    fontSize: "16px",
                    fontWeight: 800,
                  }}
                >
                  <span>{businessName}</span>
                </div>
              )}
            </div>
          </div>

          {/* Best Sellers Strip (Top 4 Dynamic Products) */}
          <div
            style={{
              flex: 1,
              padding: "16px 32px 18px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "10px",
              }}
            >
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 900,
                  letterSpacing: "1.6px",
                  textTransform: "uppercase",
                  color: textPrimary,
                }}
              >
                BEST SELLERS
              </span>
              <span style={{ fontSize: "11px", fontWeight: 600, color: textMuted }}>
                Powered by Caterlog Storefront
              </span>
            </div>

            <div
              style={{
                display: "flex",
                gap: "16px",
                width: "100%",
              }}
            >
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
                        background: heroBg,
                        borderRadius: "14px",
                        border: `1px solid ${borderCol}`,
                        overflow: "hidden",
                        padding: "10px",
                        gap: "8px",
                      }}
                    >
                      <div
                        style={{
                          width: "100%",
                          height: "118px",
                          borderRadius: "10px",
                          overflow: "hidden",
                          background: isDark ? "#0f172a" : "#ffffff",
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
                          <span style={{ fontSize: "12px", color: textMuted, fontWeight: 700 }}>
                            {prod.name.slice(0, 12)}
                          </span>
                        )}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "3px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "13px",
                            fontWeight: 800,
                            color: textPrimary,
                          }}
                        >
                          {prod.name.slice(0, 22)}
                        </span>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                          }}
                        >
                          <span style={{ fontSize: "13px", fontWeight: 900, color: accent }}>
                            {priceLabel}
                          </span>
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 800,
                              color: "#ffffff",
                              background: accent,
                              padding: "3px 8px",
                              borderRadius: "6px",
                            }}
                          >
                            SHOP
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div
                  style={{
                    flex: 1,
                    height: "180px",
                    borderRadius: "14px",
                    background: heroBg,
                    border: `1px solid ${borderCol}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: textMuted,
                    fontSize: "15px",
                    fontWeight: 700,
                  }}
                >
                  Tap to explore {businessName}&apos;s live online catalog
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
