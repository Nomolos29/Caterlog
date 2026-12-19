"use client";

import React from "react";
import type { OrderDateFilter } from "@/lib/orders/orders-helpers";
import { Button, ModalShell } from "@/components/utility";

interface OrderAdvancedFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  channelFilter: string;
  onChannelFilterChange: (value: string) => void;
  dateFilter: OrderDateFilter;
  onDateFilterChange: (value: OrderDateFilter) => void;
  zoneFilter: string;
  onZoneFilterChange: (value: string) => void;
  uniqueOrderZones: string[];
  onReset: () => void;
}

export function OrderAdvancedFilterModal({
  isOpen,
  onClose,
  channelFilter,
  onChannelFilterChange,
  dateFilter,
  onDateFilterChange,
  zoneFilter,
  onZoneFilterChange,
  uniqueOrderZones,
  onReset,
}: OrderAdvancedFilterModalProps) {
  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      badge="Order Filters"
      title="Filter Orders"
      subtitle="Narrow orders by sales channel, date window, or delivery zone."
      size="sm"
      footer={
        <div className="flex gap-2 w-full">
          <Button variant="default" fullWidth onClick={onReset}>
            Reset
          </Button>
          <Button variant="solid" fullWidth onClick={onClose}>
            Apply Filters
          </Button>
        </div>
      }
    >
      <div className="space-y-3 text-xs">
        <div>
          <label className="block text-gray-500 font-semibold mb-1">
            Sales Channel
          </label>
          <select
            value={channelFilter}
            onChange={(e) => onChannelFilterChange(e.target.value)}
            className="w-full p-2.5 border border-gray-200 rounded-xl bg-white cursor-pointer"
          >
            <option value="ALL">All Channels</option>
            <option value="WHATSAPP">WhatsApp</option>
            <option value="STOREFRONT">Online Storefront</option>
            <option value="INSTAGRAM">Instagram</option>
            <option value="MANUAL_POS">Manual / POS</option>
          </select>
        </div>
        <div>
          <label className="block text-gray-500 font-semibold mb-1">
            Date Window
          </label>
          <select
            value={dateFilter}
            onChange={(e) =>
              onDateFilterChange(e.target.value as OrderDateFilter)
            }
            className="w-full p-2.5 border border-gray-200 rounded-xl bg-white cursor-pointer"
          >
            <option value="ALL">All Time</option>
            <option value="TODAY">Last 24 Hours</option>
            <option value="7D">Last 7 Days</option>
            <option value="30D">Last 30 Days</option>
          </select>
        </div>
        <div>
          <label className="block text-gray-500 font-semibold mb-1">
            Delivery Zone
          </label>
          <select
            value={zoneFilter}
            onChange={(e) => onZoneFilterChange(e.target.value)}
            className="w-full p-2.5 border border-gray-200 rounded-xl bg-white cursor-pointer"
          >
            <option value="ALL">All Delivery Zones</option>
            {uniqueOrderZones.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
        </div>
      </div>
    </ModalShell>
  );
}

export default OrderAdvancedFilterModal;
