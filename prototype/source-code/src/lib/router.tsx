import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface RouterContextValue {
  pathname: string;
  search: string;
  navigate: (to: string, replace?: boolean) => void;
}

const RouterContext = createContext<RouterContextValue>({
  pathname: '/',
  search: '',
  navigate: () => {},
});

export function splitPathAndSearch(raw: string): { pathname: string; search: string; hash: string } {
  const hashIndex = raw.indexOf('#');
  const hash = hashIndex === -1 ? '' : raw.slice(hashIndex);
  const withoutHash = hashIndex === -1 ? raw : raw.slice(0, hashIndex);
  const qIndex = withoutHash.indexOf('?');
  if (qIndex === -1) {
    return { pathname: withoutHash || '/', search: '', hash };
  }
  return {
    pathname: withoutHash.slice(0, qIndex) || '/',
    search: withoutHash.slice(qIndex),
    hash,
  };
}

interface RouterProviderProps {
  children: React.ReactNode;
  initialPath?: string;
  initialSearch?: string;
}

export function RouterProvider({
  children,
  initialPath,
  initialSearch,
}: RouterProviderProps) {
  const [locationState, setLocationState] = useState<{ pathname: string; search: string }>(() => {
    if (initialPath !== undefined) {
      const parsed = splitPathAndSearch(initialPath);
      return {
        pathname: parsed.pathname,
        search: initialSearch !== undefined ? initialSearch : parsed.search,
      };
    }
    if (typeof window !== 'undefined') {
      return {
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
      };
    }
    return { pathname: '/', search: '' };
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      setLocationState({
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string, replace = false) => {
    const parsed = splitPathAndSearch(to);
    if (typeof window !== 'undefined') {
      if (replace) {
        window.history.replaceState({}, '', to);
      } else {
        window.history.pushState({}, '', to);
      }
      if (parsed.hash && parsed.hash.length > 1) {
        const targetId = parsed.hash.slice(1);
        window.requestAnimationFrame(() => {
          const el = document.getElementById(targetId);
          if (el) {
            el.scrollIntoView({ behavior: 'auto' });
          } else {
            window.scrollTo({ top: 0, behavior: 'auto' });
          }
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
    setLocationState({ pathname: parsed.pathname, search: parsed.search });
  }, []);

  return (
    <RouterContext.Provider
      value={{
        pathname: locationState.pathname,
        search: locationState.search,
        navigate,
      }}
    >
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter(): RouterContextValue {
  return useContext(RouterContext);
}

export function Link({
  to,
  children,
  className,
  onClick,
  ...rest
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  const { navigate } = useRouter();
  return (
    <a
      href={to}
      className={className}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
          return;
        }
        e.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}
