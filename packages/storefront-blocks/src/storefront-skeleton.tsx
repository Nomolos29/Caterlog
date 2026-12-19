"use client";

import React from "react";

function Bone({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-slate-200/80 ${className}`} />;
}

export function StorefrontPageSkeleton() {
  return (
    <div className="min-h-screen bg-white text-slate-900" aria-busy="true" aria-label="Loading storefront">
      <div className="border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Bone className="h-7 w-32" />
          <div className="hidden md:flex items-center gap-4">
            <Bone className="h-4 w-16" />
            <Bone className="h-4 w-16" />
            <Bone className="h-4 w-20" />
            <Bone className="h-4 w-16" />
          </div>
          <div className="flex items-center gap-2">
            <Bone className="h-9 w-9 rounded-full" />
            <Bone className="h-9 w-24 rounded-full" />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <Bone className="h-4 w-28" />
            <Bone className="h-10 sm:h-14 w-4/5" />
            <Bone className="h-10 sm:h-14 w-3/5" />
            <Bone className="h-4 w-full max-w-xl" />
            <Bone className="h-4 w-5/6 max-w-lg" />
            <div className="flex gap-3 pt-2">
              <Bone className="h-11 w-36 rounded-xl" />
              <Bone className="h-11 w-36 rounded-xl" />
            </div>
          </div>
          <Bone className="aspect-[4/5] w-full rounded-2xl" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div className="space-y-2">
            <Bone className="h-7 w-44" />
            <Bone className="h-4 w-64 max-w-full" />
          </div>
          <Bone className="h-9 w-24 rounded-xl hidden sm:block" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <Bone className="aspect-[4/5] w-full rounded-2xl" />
              <Bone className="h-4 w-4/5" />
              <Bone className="h-4 w-2/5" />
              <Bone className="h-9 w-full rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProductPageSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50" aria-busy="true" aria-label="Loading product">
      <div className="border-b bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Bone className="h-7 w-28" />
          <Bone className="h-9 w-24 rounded-full" />
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid lg:grid-cols-2 gap-8">
        <div className="space-y-3">
          <Bone className="aspect-square w-full rounded-3xl" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => <Bone key={i} className="aspect-square rounded-xl" />)}
          </div>
        </div>
        <div className="space-y-4">
          <Bone className="h-4 w-24" />
          <Bone className="h-10 w-4/5" />
          <Bone className="h-6 w-32" />
          <Bone className="h-4 w-full" />
          <Bone className="h-4 w-5/6" />
          <Bone className="h-4 w-2/3" />
          <div className="flex gap-3 pt-4">
            <Bone className="h-12 flex-1 rounded-xl" />
            <Bone className="h-12 flex-1 rounded-xl" />
          </div>
          <Bone className="h-12 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
