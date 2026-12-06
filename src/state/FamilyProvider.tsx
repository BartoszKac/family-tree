import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { Repositories } from '@/data/repositories';
import { seedSampleFamilyOnce } from '@/data/seed';
import { createSqliteRepositories } from '@/data/sqlite/SqliteRepositories';
import { Kinship } from '@/domain/kinship';
import type { FamilyGraph, PersonId } from '@/domain/models';
import { loadFamily } from '@/services/familyService';

type LoadState = 'loading' | 'ready' | 'error';

interface FamilyContextValue {
  repos: Repositories;
  status: LoadState;
  errorMessage?: string;
  graph: FamilyGraph;
  kinship: Kinship;
  centralId: PersonId | null;
  /** Person in the middle of the tree view. */
  focusId: PersonId | null;
  /** Person highlighted in the tree and shown in the bottom panel. */
  selectedId: PersonId | null;
  /** Re-reads data. With resetView the tree returns to the central person. */
  reload(options?: { resetView?: boolean }): Promise<FamilyGraph | null>;
  select(id: PersonId): void;
  /** Moves the tree so `id` becomes its centre, and selects it. */
  focus(id: PersonId): void;
  setCentral(id: PersonId): Promise<void>;
}

const EMPTY_GRAPH: FamilyGraph = { people: new Map(), relationships: [] };

const FamilyContext = createContext<FamilyContextValue | null>(null);

export function FamilyProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const repos = useMemo(() => createSqliteRepositories(db), [db]);

  const [status, setStatus] = useState<LoadState>('loading');
  const [errorMessage, setErrorMessage] = useState<string>();
  const [graph, setGraph] = useState<FamilyGraph>(EMPTY_GRAPH);
  const [centralId, setCentralId] = useState<PersonId | null>(null);
  const [focusId, setFocusId] = useState<PersonId | null>(null);
  const [selectedId, setSelectedId] = useState<PersonId | null>(null);

  const reload = useCallback(async (options?: { resetView?: boolean }) => {
    try {
      const snapshot = await loadFamily(repos);
      setGraph(snapshot.graph);
      setCentralId(snapshot.centralId);
      const keepIfPresent = (id: PersonId | null) =>
        !options?.resetView && id !== null && snapshot.graph.people.has(id) ? id : snapshot.centralId;
      setFocusId(keepIfPresent);
      setSelectedId(keepIfPresent);
      setStatus('ready');
      return snapshot.graph;
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : String(error));
      setStatus('error');
      return null;
    }
  }, [repos]);

  useEffect(() => {
    seedSampleFamilyOnce(repos)
      .then(() => reload())
      .catch((error: unknown) => {
        setErrorMessage(error instanceof Error ? error.message : String(error));
        setStatus('error');
      });
  }, [repos, reload]);

  const focus = useCallback((id: PersonId) => {
    setFocusId(id);
    setSelectedId(id);
  }, []);

  const setCentral = useCallback(
    async (id: PersonId) => {
      await repos.settings.setCentralPersonId(id);
      setCentralId(id);
    },
    [repos],
  );

  const kinship = useMemo(() => new Kinship(graph), [graph]);

  const value = useMemo<FamilyContextValue>(
    () => ({
      repos,
      status,
      errorMessage,
      graph,
      kinship,
      centralId,
      focusId,
      selectedId,
      reload,
      select: setSelectedId,
      focus,
      setCentral,
    }),
    [repos, status, errorMessage, graph, kinship, centralId, focusId, selectedId, reload, focus, setCentral],
  );

  return <FamilyContext.Provider value={value}>{children}</FamilyContext.Provider>;
}

export function useFamily(): FamilyContextValue {
  const context = useContext(FamilyContext);
  if (!context) throw new Error('useFamily must be used inside <FamilyProvider>.');
  return context;
}
