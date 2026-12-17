"use client";

import { useCallback, useMemo, useState } from "react";
import { useMarketingCrm } from "@/hooks/use-marketing-crm";
import { notify } from "@/components/utility/feedback-provider";
import {
  createDefaultUniversalFilter,
  type UniversalRecordFilterState,
} from "@/components/utility/universal-record-filter";
import type {
  CustomerRecordItem,
  OrderItem,
  VendorState,
} from "@/lib/types";
import {
  aggregateCustomerProfiles,
  computeCustomerSummaryStats,
  DEFAULT_BROADCAST_MESSAGE,
  exportCustomersToCsv,
  filterCustomerProfiles,
  type BroadcastChannel,
  type BroadcastReceipt,
  type BroadcastSegment,
  type CustomerDetailTab,
  type CustomerProfile,
  type CustomerSegment,
  type CustomerSegmentFilter,
} from "@/lib/customers/customers-helpers";

interface UseCustomersStateParams {
  orders: OrderItem[];
  dbCustomers: CustomerRecordItem[];
  onStateChange?: (state: VendorState) => void;
}

export function useCustomersState({
  orders,
  dbCustomers,
  onStateChange,
}: UseCustomersStateParams) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<CustomerSegmentFilter>("ALL");
  const [universalFilter, setUniversalFilter] =
    useState<UniversalRecordFilterState>(() =>
      createDefaultUniversalFilter("ALL", "ALL"),
    );

  // Customer Detail Modal state
  const [selectedCustomerPhone, setSelectedCustomerPhone] = useState<
    string | null
  >(null);
  const [activeTab, setActiveTab] = useState<CustomerDetailTab>("overview");
  const [customerNotes, setCustomerNotes] = useState<Record<string, string>>(
    {},
  );
  const [newNoteInput, setNewNoteInput] = useState("");

  // Add Customer Modal state
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [newCustName, setNewCustName] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("+234");
  const [newCustEmail, setNewCustEmail] = useState("");
  const [newCustAddress, setNewCustAddress] = useState("");
  const [newCustSegment, setNewCustSegment] = useState<CustomerSegment>("New");
  const [newCustNote, setNewCustNote] = useState("");

  // Broadcast Modal state
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [bcastSegment, setBcastSegment] = useState<BroadcastSegment>("ALL");
  const [bcastChannel, setBcastChannel] =
    useState<BroadcastChannel>("WHATSAPP");
  const [bcastMessage, setBcastMessage] = useState(DEFAULT_BROADCAST_MESSAGE);
  const [bcastPromoCode, setBcastPromoCode] = useState("");
  const [bcastIncludeLink, setBcastIncludeLink] = useState(true);
  const [broadcastReceipt, setBroadcastReceipt] =
    useState<BroadcastReceipt | null>(null);

  const [savingNote, setSavingNote] = useState(false);
  const [savingCustomer, setSavingCustomer] = useState(false);

  const {
    upsertCustomer,
    sendCustomerBroadcast,
    sendingCustomerBroadcast,
  } = useMarketingCrm({ onStateChange });

  const customers = useMemo(
    () => aggregateCustomerProfiles(orders, dbCustomers),
    [orders, dbCustomers],
  );

  const summaryStats = useMemo(
    () => computeCustomerSummaryStats(customers, orders),
    [customers, orders],
  );

  const selectedCustomer = useMemo(
    () =>
      selectedCustomerPhone
        ? (customers.find(
            (c) =>
              c.key === selectedCustomerPhone ||
              c.phone === selectedCustomerPhone,
          ) ?? null)
        : null,
    [customers, selectedCustomerPhone],
  );

  const filteredCustomers = useMemo(
    () =>
      filterCustomerProfiles(
        customers,
        searchQuery,
        selectedTag,
        universalFilter,
      ),
    [customers, searchQuery, selectedTag, universalFilter],
  );

  const handleUniversalFilterChange = useCallback(
    (next: UniversalRecordFilterState) => {
      setUniversalFilter(next);
      if (next.group !== universalFilter.group) {
        setSelectedTag(next.group as CustomerSegmentFilter);
      }
    },
    [universalFilter.group],
  );

  const handleAddNote = useCallback(
    async (cust: CustomerProfile) => {
      if (!newNoteInput.trim()) return;
      const trimmed = newNoteInput.trim();
      const existingNotes = customerNotes[cust.phone] ?? cust.notes ?? "";
      const combined = existingNotes
        ? `${existingNotes}\n• ${trimmed}`
        : `• ${trimmed}`;
      setCustomerNotes((prev) => ({ ...prev, [cust.phone]: combined }));
      setNewNoteInput("");
      setSavingNote(true);
      try {
        const res = await upsertCustomer({
          whatsappPhone: cust.phone,
          name: cust.name,
          notes: combined,
        });
        if (res) {
          notify.success("Customer note saved to PostgreSQL!");
        }
      } finally {
        setSavingNote(false);
      }
    },
    [newNoteInput, customerNotes, upsertCustomer],
  );

  const handleCreateCustomerSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newCustName.trim() || !newCustPhone.trim()) return;
      setSavingCustomer(true);
      try {
        const res = await upsertCustomer({
          whatsappPhone: newCustPhone.trim(),
          name: newCustName.trim(),
          email: newCustEmail.trim() || undefined,
          defaultAddress: newCustAddress.trim() || undefined,
          segmentOverride: newCustSegment,
          notes: newCustNote.trim() ? `• ${newCustNote.trim()}` : undefined,
        });
        if (res) {
          setShowAddCustomerModal(false);
          setNewCustName("");
          setNewCustPhone("+234");
          setNewCustEmail("");
          setNewCustAddress("");
          setNewCustNote("");
          notify.success(
            `Added ${res.customer.name} to Customers CRM in PostgreSQL!`,
          );
        }
      } finally {
        setSavingCustomer(false);
      }
    },
    [
      newCustName,
      newCustPhone,
      newCustEmail,
      newCustAddress,
      newCustSegment,
      newCustNote,
      upsertCustomer,
    ],
  );

  const handleSendBroadcastSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!bcastMessage.trim()) return;
      const res = await sendCustomerBroadcast({
        segment: bcastSegment,
        channel: bcastChannel,
        messageText: bcastMessage.trim(),
        includePromoCode: bcastPromoCode.trim() || undefined,
        includeStoreLink: bcastIncludeLink,
      });
      if (res) {
        setBroadcastReceipt({
          recipientCount: res.recipientCount,
          segment: res.segment,
          channel: res.channel,
        });
      }
    },
    [
      bcastMessage,
      bcastSegment,
      bcastChannel,
      bcastPromoCode,
      bcastIncludeLink,
      sendCustomerBroadcast,
    ],
  );

  const handleExportCSV = useCallback(() => {
    exportCustomersToCsv(filteredCustomers);
  }, [filteredCustomers]);

  const openBroadcastModal = useCallback(() => {
    setBroadcastReceipt(null);
    setShowBroadcastModal(true);
  }, []);

  return {
    customers,
    filteredCustomers,
    summaryStats,
    searchQuery,
    setSearchQuery,
    selectedTag,
    setSelectedTag,
    universalFilter,
    handleUniversalFilterChange,
    selectedCustomer,
    setSelectedCustomerPhone,
    activeTab,
    setActiveTab,
    customerNotes,
    newNoteInput,
    setNewNoteInput,
    savingNote,
    handleAddNote,
    showAddCustomerModal,
    setShowAddCustomerModal,
    newCustName,
    setNewCustName,
    newCustPhone,
    setNewCustPhone,
    newCustEmail,
    setNewCustEmail,
    newCustAddress,
    setNewCustAddress,
    newCustSegment,
    setNewCustSegment,
    newCustNote,
    setNewCustNote,
    savingCustomer,
    handleCreateCustomerSubmit,
    showBroadcastModal,
    setShowBroadcastModal,
    openBroadcastModal,
    bcastSegment,
    setBcastSegment,
    bcastChannel,
    setBcastChannel,
    bcastMessage,
    setBcastMessage,
    bcastPromoCode,
    setBcastPromoCode,
    bcastIncludeLink,
    setBcastIncludeLink,
    sendingBroadcast: sendingCustomerBroadcast,
    broadcastReceipt,
    handleSendBroadcastSubmit,
    handleExportCSV,
  };
}
