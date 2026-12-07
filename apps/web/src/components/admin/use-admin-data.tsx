"use client";

import { useQuery } from "@tanstack/react-query";
import { adminApi } from "@/lib/admin-api";
import type { BrandId } from "@/lib/brand";

export const SITE_KEY = ["admin", "site"] as const;
export const ENROLLMENTS_KEY = ["admin", "enrollments"] as const;

/** With a brand, the content is that site's own; courses and areas are the same for both. */
export function useSiteData(brand: BrandId = "all") {
  return useQuery({ queryKey: [...SITE_KEY, brand], queryFn: () => adminApi.site(brand) });
}

/** One cached query ({ items, total }) shared by every screen that reads enrollments. */
export function useEnrollmentList() {
  return useQuery({ queryKey: ENROLLMENTS_KEY, queryFn: adminApi.enrollmentList });
}

export function useEnrollments() {
  return useQuery({
    queryKey: ENROLLMENTS_KEY,
    queryFn: adminApi.enrollmentList,
    select: (data) => data.items,
  });
}

export function LoadState({ error }: { error: Error | null }) {
  return error ? (
    <p className="admin-banner" role="alert">
      {error.message}
    </p>
  ) : (
    <p className="page-lead" role="status">
      Cargando…
    </p>
  );
}
