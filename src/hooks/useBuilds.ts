import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useBuilds() {
  return useQuery({
    queryKey: ['builds'],
    queryFn: async () => (await api.listBuilds()).builds,
  });
}

export function useBuild(buildId: string | null) {
  return useQuery({
    queryKey: ['build', buildId],
    queryFn: async () => (await api.getBuild(buildId!)).build,
    enabled: Boolean(buildId),
  });
}

export function useStores() {
  return useQuery({
    queryKey: ['stores'],
    queryFn: async () => (await api.listStores()).stores,
  });
}

export function useLibrary(slotKey?: string) {
  return useQuery({
    queryKey: ['library', slotKey || 'all'],
    queryFn: async () => (await api.listLibrary(slotKey)).items,
  });
}

export function useBuildMutations(activeBuildId: string | null) {
  const qc = useQueryClient();

  const invalidateBuild = () => {
    qc.invalidateQueries({ queryKey: ['builds'] });
    if (activeBuildId) {
      qc.invalidateQueries({ queryKey: ['build', activeBuildId] });
    }
  };

  const createBuild = useMutation({
    mutationFn: api.createBuild,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['builds'] }),
  });

  const updateBuild = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof api.updateBuild>[1];
    }) => api.updateBuild(id, payload),
    onSuccess: invalidateBuild,
  });

  const duplicateBuild = useMutation({
    mutationFn: api.duplicateBuild,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['builds'] }),
  });

  const deleteBuild = useMutation({
    mutationFn: api.deleteBuild,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['builds'] }),
  });

  const addCustomItem = useMutation({
    mutationFn: ({
      buildId,
      payload,
    }: {
      buildId: string;
      payload: Parameters<typeof api.addCustomItem>[1];
    }) => api.addCustomItem(buildId, payload),
    onSuccess: invalidateBuild,
  });

  const updateItem = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof api.updateItem>[1];
    }) => api.updateItem(id, payload),
    onSuccess: () => {
      invalidateBuild();
      qc.invalidateQueries({ queryKey: ['library'] });
    },
  });

  const applyLibraryItem = useMutation({
    mutationFn: ({ itemId, libraryId }: { itemId: string; libraryId: string }) =>
      api.applyLibraryItem(itemId, libraryId),
    onSuccess: invalidateBuild,
  });

  const deleteOrResetItem = useMutation({
    mutationFn: api.deleteOrResetItem,
    onSuccess: invalidateBuild,
  });

  const createStore = useMutation({
    mutationFn: api.createStore,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stores'] });
      invalidateBuild();
    },
  });

  const deleteStore = useMutation({
    mutationFn: api.deleteStore,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stores'] });
      invalidateBuild();
    },
  });

  return {
    createBuild,
    updateBuild,
    duplicateBuild,
    deleteBuild,
    addCustomItem,
    updateItem,
    applyLibraryItem,
    deleteOrResetItem,
    createStore,
    deleteStore,
  };
}
