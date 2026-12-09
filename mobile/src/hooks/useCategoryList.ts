import { useCallback } from "react";
import { useRequest } from "@/hooks/useRequest";
import { useCategoryStore } from "@/stores/useCategoryStore";
import type { CategoryScope } from "@/types/store";

export const useCategoryList = (scope: CategoryScope) => {
  const load = useCategoryStore((state) => state.load);
  const cached = useCategoryStore((state) => state.lists[scope]);
  const request = useRequest(useCallback(() => load(scope), [load, scope]));

  return { ...request, data: request.data ?? cached, loading: request.loading && !cached };
};
