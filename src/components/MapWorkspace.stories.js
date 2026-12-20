import { expect, within } from 'storybook/test';
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import MapWorkspace from './MapWorkspace.vue';
import BrowseView from '../views/BrowseView.vue';
import IdeaView from '../views/IdeaView.vue';
import { installCatalogRoutes } from '../../stories/support/appScreen.js';
import { configureApiScenario } from '../../stories/support/api.js';

export default {
  title: 'Components/Maps/MapWorkspace', component: MapWorkspace,
  args: { fixtureState: 'success' },
  argTypes: { fixtureState: { control: 'inline-radio', options: ['success', 'empty', 'error'], description: 'In-memory Browse API response selected before the workspace mounts.' } },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Persistent map/workspace shell, routed view host and map action layer. Its story installs memory routes and service adapters; the Google Maps canvas reports its normal no-credentials state in this local catalog.' } } },
  render: args => ({ components: { MapWorkspace }, setup() {
    const router = useRouter();
    configureApiScenario({ state: args.fixtureState });
    installCatalogRoutes(router, [
      { path: '/', name: 'Browse', component: BrowseView },
      { path: '/suggestion/:id', name: 'Idea', component: IdeaView },
    ]);
    const ready = ref(false);
    void router.replace({ name: 'Browse', query: { view: 'list' } }).then(() => { ready.value = true; });
    return { ready };
  }, template: '<MapWorkspace v-if="ready" />' }),
};
export const BrowseList = { tags: ['screen', 'visual'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.findByRole('dialog', { name: 'Browse ideas' })).resolves.toBeTruthy();
  await expect(canvas.findByRole('link', { name: /Make the Elm Street crossing safer/ })).resolves.toBeTruthy();
  await expect(canvasElement.querySelector('[data-testid="persistent-map"]')).toHaveAttribute('data-local-map', 'ready');
} };
export const EmptyBrowse = { args: { fixtureState: 'empty' }, tags: ['screen', 'visual'], play: async ({ canvasElement }) => expect(within(canvasElement).findByText('No ideas yet')).resolves.toBeTruthy() };
