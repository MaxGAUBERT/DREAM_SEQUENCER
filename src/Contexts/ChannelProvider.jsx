import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from "react";
import * as Tone from "tone";

const SampleContext = createContext(null);
export const useSampleContext = () => useContext(SampleContext);

export const ChannelProvider = ({ children }) => {
  const samplers = useRef(new Map());
  const pending = useRef(new Map());

  const cancelLoad = useCallback((name) => {
    const request = pending.current.get(name);
    if (!request) return;

    pending.current.delete(name);
    request.sampler?.dispose();
    request.reject(new DOMException("Chargement annulé", "AbortError"));
  }, []);

  const loadSample = useCallback((name, url) => {
    if (!name || typeof url !== "string" || !url) {
      return Promise.reject(new Error("Nom de canal ou URL de sample invalide"));
    }

    const currentRequest = pending.current.get(name);
    if (currentRequest?.url === url) return currentRequest.promise;
    cancelLoad(name);

    const previous = samplers.current.get(name);
    if (previous?.url === url) return Promise.resolve(previous.sampler);

    const request = { url };
    request.promise = new Promise((resolve, reject) => {
      request.resolve = resolve;
      request.reject = reject;
    });
    pending.current.set(name, request);

    const fail = (error) => {
      if (pending.current.get(name) !== request) return;
      pending.current.delete(name);
      request.sampler?.dispose();
      request.reject(error);
    };

    try {
      request.sampler = new Tone.Sampler({
        urls: { C4: url },
        onload: () => queueMicrotask(() => {
          if (pending.current.get(name) !== request) return;
          pending.current.delete(name);
          previous?.sampler.dispose();
          samplers.current.set(name, { url, sampler: request.sampler });
          request.resolve(request.sampler);
        }),
        onerror: (error) => queueMicrotask(() => fail(error)),
      });
      request.sampler.toDestination();
    } catch (error) {
      fail(error);
    }

    return request.promise;
  }, [cancelLoad]);

  const unloadSample = useCallback((name) => {
    cancelLoad(name);
    samplers.current.get(name)?.sampler.dispose();
    samplers.current.delete(name);
  }, [cancelLoad]);

  useEffect(() => {
    const loaded = samplers.current;
    const loading = pending.current;
    return () => {
      for (const name of loading.keys()) cancelLoad(name);
      for (const { sampler } of loaded.values()) sampler.dispose();
      loaded.clear();
    };
  }, [cancelLoad]);

  const getSampler = useCallback((name) => samplers.current.get(name)?.sampler ?? null, []);
  const isLoading = useCallback((name) => pending.current.has(name), []);
  const value = useMemo(
    () => ({ loadSample, unloadSample, getSampler, isLoading }),
    [loadSample, unloadSample, getSampler, isLoading]
  );

  return <SampleContext.Provider value={value}>{children}</SampleContext.Provider>;
};

export default ChannelProvider;
