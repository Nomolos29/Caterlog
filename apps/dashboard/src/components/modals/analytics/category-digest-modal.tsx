"use client";

import dynamic from "next/dynamic";

const ProfitabilityDigestModal = dynamic(
  () => import("./profitability-digest-modal"),
  { ssr: false },
);
const FunnelDigestModal = dynamic(() => import("./funnel-digest-modal"), {
  ssr: false,
});
const MerchandisingDigestModal = dynamic(
  () => import("./merchandising-digest-modal"),
  { ssr: false },
);
const TrustDigestModal = dynamic(() => import("./trust-digest-modal"), {
  ssr: false,
});

export type DigestCategory =
  | "PROFITABILITY"
  | "FUNNEL"
  | "MERCHANDISING"
  | "TRUST";

export function CategoryDigestModal({
  digestModalCategory,
  setDigestModalCategory,
  timeRange,
  financialHealth,
  funnelAndChannels,
  merchandisingIntel,
  trustAndNetwork,
  formatKoboToNaira,
  handleQueueForBlast,
  setActiveQuestionTab,
}: {
  digestModalCategory: DigestCategory | null;
  setDigestModalCategory: (v: DigestCategory | null) => void;
  timeRange: string;
  financialHealth: any;
  funnelAndChannels: any;
  merchandisingIntel: any;
  trustAndNetwork: any;
  formatKoboToNaira: (kobo: bigint) => string;
  handleQueueForBlast: (sku: string, title: string) => void;
  setActiveQuestionTab: (tab: DigestCategory) => void;
}) {
  if (!digestModalCategory) return null;

  const handleClose = () => setDigestModalCategory(null);
  const handleOpenFullTab = () => {
    const target = digestModalCategory;
    setDigestModalCategory(null);
    setActiveQuestionTab(target);
  };

  if (digestModalCategory === "PROFITABILITY") {
    return (
      <ProfitabilityDigestModal
        open
        onClose={handleClose}
        onOpenFullTab={handleOpenFullTab}
        timeRange={timeRange}
        financialHealth={financialHealth}
        formatKoboToNaira={formatKoboToNaira}
      />
    );
  }

  if (digestModalCategory === "FUNNEL") {
    return (
      <FunnelDigestModal
        open
        onClose={handleClose}
        onOpenFullTab={handleOpenFullTab}
        timeRange={timeRange}
        funnelAndChannels={funnelAndChannels}
        formatKoboToNaira={formatKoboToNaira}
      />
    );
  }

  if (digestModalCategory === "MERCHANDISING") {
    return (
      <MerchandisingDigestModal
        open
        onClose={handleClose}
        onOpenFullTab={handleOpenFullTab}
        timeRange={timeRange}
        merchandisingIntel={merchandisingIntel}
        handleQueueForBlast={handleQueueForBlast}
      />
    );
  }

  return (
    <TrustDigestModal
      open
      onClose={handleClose}
      onOpenFullTab={handleOpenFullTab}
      timeRange={timeRange}
      trustAndNetwork={trustAndNetwork}
      formatKoboToNaira={formatKoboToNaira}
    />
  );
}

export default CategoryDigestModal;
