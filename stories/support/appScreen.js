import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { seedAnnouncementRecord } from './announcements.js';
import { prepareVisualScenario } from './visualScenario.js';

const catalogPlaceholder = { template: '<div />' };
const catalogRouteNames = ['Browse', 'Submit', 'Idea', 'Bookmarks', 'MyActions', 'TestDiagram', 'PresentationTV', 'PresentationAudience', 'PresentationRemote', 'RemoteController', 'RemoteIdeas', 'RemoteStyles', 'RemoteAudience'];

export function resetCatalogRoutes(router) {
  for (const name of catalogRouteNames) if (router.hasRoute(name)) router.removeRoute(name);
  router.addRoute({ path: '/', name: 'Browse', component: catalogPlaceholder });
  router.addRoute({ path: '/submit', name: 'Submit', component: catalogPlaceholder });
  router.addRoute({ path: '/suggestion/:id', name: 'Idea', component: catalogPlaceholder });
  router.addRoute({ path: '/bookmarks', name: 'Bookmarks', component: catalogPlaceholder });
  router.addRoute({ path: '/my-actions', name: 'MyActions', component: catalogPlaceholder });
  router.addRoute({ path: '/test', name: 'TestDiagram', component: catalogPlaceholder });
  router.addRoute({ path: '/tv', name: 'PresentationTV', component: catalogPlaceholder, meta: { shell: 'presentation' } });
  router.addRoute({ path: '/audience', name: 'PresentationAudience', component: catalogPlaceholder, meta: { shell: 'presentation' } });
  router.addRoute({ path: '/remote', name: 'PresentationRemote', component: catalogPlaceholder, meta: { shell: 'presentation' }, children: [
    { path: '', name: 'RemoteController', component: catalogPlaceholder },
    { path: 'ideas', name: 'RemoteIdeas', component: catalogPlaceholder },
    { path: 'styles', name: 'RemoteStyles', component: catalogPlaceholder },
    { path: 'audience', name: 'RemoteAudience', component: catalogPlaceholder },
  ] });
}

export function installCatalogRoutes(router, routes = []) {
  for (const name of catalogRouteNames) if (router.hasRoute(name)) router.removeRoute(name);
  for (const route of routes) router.addRoute(route);
}

export function appScreenRender({ App, routes, to, configure, prepare, suppressAnnouncement = true }) {
  return () => ({
    components: { App },
    setup() {
      const router = useRouter();
      installCatalogRoutes(router, routes);
      if (suppressAnnouncement) seedAnnouncementRecord();
      configure?.();
      if (prepare) prepareVisualScenario(prepare.findControl, prepare.activate);
      const ready = ref(false);
      void router.replace(to).then(() => { ready.value = true; });
      return { ready };
    },
    template: '<App v-if="ready" />',
  });
}
