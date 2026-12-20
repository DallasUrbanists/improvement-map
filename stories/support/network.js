const installedKey = '__improvementMapStoryNetworkFixturesInstalled';

export function installCatalogNetworkFixtures(target = window) {
  if (target[installedKey]) return;

  const nativeFetch = target.fetch.bind(target);
  target.fetch = (input, init) => {
    let url;
    try {
      const value = typeof input === 'string' || input instanceof URL ? input.toString() : input.url;
      url = new URL(value, target.location.href);
    } catch {
      return nativeFetch(input, init);
    }

    const localOverpass = url.origin === target.location.origin && /^\/__overpass(?:-kumi)?$/.test(url.pathname);
    const builtOverpass = ['https://overpass.openstreetmap.fr', 'https://overpass.private.coffee'].includes(url.origin)
      && url.pathname === '/api/interpreter';
    if (localOverpass || builtOverpass) {
      if (init?.signal?.aborted) return Promise.reject(init.signal.reason || new DOMException('The request was aborted.', 'AbortError'));
      return Promise.resolve(new Response(JSON.stringify({ elements: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }));
    }

    return nativeFetch(input, init);
  };

  Object.defineProperty(target, installedKey, { value: true });
}
