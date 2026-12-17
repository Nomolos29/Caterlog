"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation } from "@/hooks/use-async";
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

  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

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

  const saveNoteMutation = useAsyncMutation(
    async (cust: CustomerProfile, noteText: string) => {
      const trimmed = noteText.trim();
      const existingNotes = customerNotes[cust.phone] ?? cust.notes ?? "";
      const combined = existingNotes
        ? `${existingNotes}\n• ${trimmed}`
        : `• ${trimmed}`;
      setCustomerNotes((prev) => ({ ...prev, [cust.phone]: combined }));
      setNewNoteInput("");
      const res = await api.upsertCustomer({
        whatsappPhone: cust.phone,
        name: cust.name,
        notes: combined,
      });
      onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not save customer note. Please try again.",
      onSuccess: () => {
        notify.success("Customer note saved to PostgreSQL!");
      },
    },
  );

  const createCustomerMutation = useAsyncMutation(
    async () => {
      const res = await api.upsertCustomer({
        whatsappPhone: newCustPhone.trim(),
        name: newCustName.trim(),
        email: newCustEmail.trim() || undefined,
        defaultAddress: newCustAddress.trim() || undefined,
        segmentOverride: newCustSegment,
        notes: newCustNote.trim() ? `• ${newCustNote.trim()}` : undefined,
      });
      onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not save customer. Please try again.",
      onSuccess: (res) => {
        setShowAddCustomerModal(false);
        setNewCustName("");
        setNewCustPhone("+234");
        setNewCustEmail("");
        setNewCustAddress("");
        setNewCustNote("");
        notify.success(
          `Added ${res.customer.name} to Customers CRM in PostgreSQL!`,
        );
      },
    },
  );

  const sendBroadcastMutation = useAsyncMutation(
    async () => {
      const res = await api.sendCustomerBroadcast({
        segment: bcastSegment,
        channel: bcastChannel,
        messageText: bcastMessage.trim(),
        includePromoCode: bcastPromoCode.trim() || undefined,
        includeStoreLink: bcastIncludeLink,
      });
      onStateChangeRef.current?.(res.state);
      setBroadcastReceipt({
        recipientCount: res.recipientCount,
        segment: res.segment,
        channel: res.channel,
      });
      return res;
    },
    {
      fallbackErrorMessage: "Could not dispatch broadcast. Please try again.",
    },
  );

  const handleAddNote = useCallback(
    async (cust: CustomerProfile) => {
      if (!newNoteInput.trim()) return;
      await saveNoteMutation.run(cust, newNoteInput);
    },
    [newNoteInput, saveNoteMutation],
  );

  const handleCreateCustomerSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newCustName.trim() || !newCustPhone.trim()) return;
      await createCustomerMutation.run();
    },
    [newCustName, newCustPhone, createCustomerMutation],
  );

  const handleSendBroadcastSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!bcastMessage.trim()) return;
      await sendBroadcastMutation.run();
    },
    [bcastMessage, sendBroadcastMutation],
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
    savingNote: saveNoteMutation.loading,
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
    savingCustomer: createCustomerMutation.loading,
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
    sendingBroadcast: sendBroadcastMutation.loading,
    broadcastReceipt,
    handleSendBroadcastSubmit,
    handleExportCSV,
  };
}
