import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import { sampleResources } from '../data/modules';
import { getFirestoreErrorMessage } from '../utils/firebaseErrors';

const RESOURCES_STORAGE_KEY = 'shazax_resources_cache';
const DEFAULT_RESOURCE_LIMIT = 200;
const RESOURCE_CACHE_TTL_MS = 2 * 60 * 1000;
let resourcesCache = null;
let resourcesCacheExpiresAt = 0;
let resourcesRequest = null;

function isVisibleResource(resource) {
  return (
    resource?.status !== 'draft' &&
    resource?.status !== 'archived' &&
    resource?.visibility !== 'private' &&
    resource?.isDeleted !== true
  );
}

function filterResources(resources, includeArchived) {
  if (includeArchived) return resources;
  return resources.filter(isVisibleResource);
}

function readLocalResources() {
  try {
    const saved = window.localStorage.getItem(RESOURCES_STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : null;
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function saveLocalResources(resources) {
  try {
    window.localStorage.setItem(RESOURCES_STORAGE_KEY, JSON.stringify(resources));
  } catch {
    // Ignore localStorage failures.
  }
}

const publicKey = 'shyrmex:learn:resources:v1';
const requests = new Map();

function publicCopy(maxResults, allowExpired = false) {
  try {
    const copy = JSON.parse(localStorage.getItem(publicKey));
    if (copy?.limit !== maxResults || !Array.isArray(copy.rows)) return null;
    if (allowExpired || (Date.now() >= copy.time && Date.now() - copy.time < RESOURCE_CACHE_TTL_MS)) {
      return copy.rows;
    }
  } catch { /* Local storage may be disabled. */ }
  return null;
}

async function getLearnResources(maxResults, force) {
  const copy = !force && publicCopy(maxResults);
  if (copy) return copy;
  if (requests.has(maxResults)) return requests.get(maxResults);
  const request = (async () => {
    const response = await fetch('/api/resources?view=learn&limit=' + maxResults, {
      credentials: 'omit', cache: force ? 'reload' : 'default',
    });
    if (!response.ok) throw new Error('Catalogue temporairement indisponible.');
    const { resources: rows } = await response.json();
    if (!Array.isArray(rows)) throw new Error('Catalogue invalide.');
    try {
      localStorage.setItem(publicKey, JSON.stringify({ time: Date.now(), limit: maxResults, rows }));
    } catch { /* A network response is still usable. */ }
    return rows;
  })().finally(() => requests.delete(maxResults));
  requests.set(maxResults, request);
  return request;
}

async function fetchResources(maxResults, includeArchived, force = false) {
  if (!includeArchived) return getLearnResources(maxResults, force);
  if (resourcesCache && resourcesCacheExpiresAt > Date.now()) {
    return resourcesCache;
  }

  if (resourcesRequest) return resourcesRequest;

  resourcesRequest = (async () => {
    const resourcesQuery = query(
      collection(db, 'resources'),
      orderBy('createdAt', 'desc'),
      limit(maxResults),
    );
    const snapshot = await getDocs(resourcesQuery);

    const nextResources = snapshot.empty
      ? readLocalResources() || sampleResources
      : snapshot.docs.map((docItem) => ({ id: docItem.id, ...docItem.data() }));

    resourcesCache = nextResources;
    resourcesCacheExpiresAt = Date.now() + RESOURCE_CACHE_TTL_MS;
    saveLocalResources(nextResources);

    return nextResources;
  })().finally(() => {
    resourcesRequest = null;
  });

  return resourcesRequest;
}

export function useResources({
  enabled = true,
  includeArchived = false,
  maxResults = DEFAULT_RESOURCE_LIMIT,
} = {}) {
  const cachedRows = () => (!includeArchived && publicCopy(maxResults, true)) || readLocalResources();
  const [resources, setResources] = useState(() =>
    filterResources(cachedRows() || sampleResources, includeArchived),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadResources({ ignoreCache = false } = {}) {
    if (ignoreCache) {
      resourcesCache = null;
      resourcesCacheExpiresAt = 0;
      resourcesRequest = null;
    }

    setLoading(true);
    setError('');

    try {
      const nextResources = await fetchResources(maxResults, includeArchived, ignoreCache);
      setResources(filterResources(nextResources, includeArchived));
    } catch (loadError) {
      const message = getFirestoreErrorMessage(loadError);
      console.error('Failed to load resources', message);
      setError(message);
      const cached = cachedRows();
      setResources(filterResources(cached || sampleResources, includeArchived));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;

    async function guardedLoadResources() {
      setLoading(true);
      setError('');

      try {
        const nextResources = await fetchResources(maxResults, includeArchived);
        if (cancelled) return;
        setResources(filterResources(nextResources, includeArchived));
      } catch (loadError) {
        if (cancelled) return;
        const message = getFirestoreErrorMessage(loadError);
        console.error('Failed to load resources', message);
        setError(message);
        const cached = cachedRows();
        setResources(filterResources(cached || sampleResources, includeArchived));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    guardedLoadResources();

    return () => {
      cancelled = true;
    };
  }, [enabled, includeArchived, maxResults]);

  const addResource = async (resource) => {
    const id = resource.id || `resource-${Date.now()}`;
    const nextResource = {
      ...resource,
      id,
      createdAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'resources', id), nextResource);

    const cached = readLocalResources() || resources;
    const nextResources = [...cached, { ...resource, id, createdAt: new Date().toISOString() }];
    resourcesCache = nextResources;
    resourcesCacheExpiresAt = Date.now() + RESOURCE_CACHE_TTL_MS;
    saveLocalResources(nextResources);
    setResources(filterResources(nextResources, includeArchived));
  };

  const removeResource = async (resourceId) => {
    await setDoc(
      doc(db, 'resources', resourceId),
      {
        status: 'archived',
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    const cached = readLocalResources() || resources;
    const nextResources = cached.map((resource) =>
      resource.id === resourceId ? { ...resource, status: 'archived' } : resource,
    );
    resourcesCache = nextResources;
    resourcesCacheExpiresAt = Date.now() + RESOURCE_CACHE_TTL_MS;
    saveLocalResources(nextResources);
    setResources(filterResources(nextResources, includeArchived));
  };

  return {
    resources,
    loading,
    error,
    addResource,
    removeResource,
    refetch: () => loadResources({ ignoreCache: true }),
  };
}
