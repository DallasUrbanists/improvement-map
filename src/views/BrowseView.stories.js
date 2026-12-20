import { expect, userEvent, waitFor, within } from 'storybook/test';
import App from '../App.vue';
import BrowseView from './BrowseView.vue';
import { appScreenRender } from '../../stories/support/appScreen.js';
import { configureApiScenario } from '../../stories/support/api.js';

export default {
  title: 'Screens/Browse',
  component: BrowseView,
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: 'Draft. The production App shell, persistent MapWorkspace and BrowseView use the catalog memory adapters. An offline map fixture is used; map/list navigation and the idea rows remain production code.' } },
  },
};

const browseScreen = state => appScreenRender({
  App,
  routes: [{ path: '/', name: 'Browse', component: BrowseView }],
  to: { name: 'Browse', query: { view: 'list' } },
  configure: () => configureApiScenario({ state }),
});

export const Default = {
  tags: ['screen', 'visual'],
  render: browseScreen('success'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.findByRole('dialog', { name: 'Browse ideas' })).resolves.toBeTruthy();
    await expect(canvas.findByRole('link', { name: /Make the Elm Street crossing safer/ })).resolves.toBeTruthy();
    await waitFor(() => expect(canvas.getByTestId('persistent-map')).toHaveAttribute('data-local-map', 'ready'));
  },
};

export const MapMode = {
  name: 'Map mode', tags: ['screen', 'visual'],
  render: appScreenRender({
    App, routes: [{ path: '/', name: 'Browse', component: BrowseView }],
    to: { name: 'Browse', query: { view: 'map' } },
    configure: () => configureApiScenario({ state: 'success' }),
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByTestId('persistent-map')).toHaveAttribute('data-local-map', 'ready'));
    await expect(canvas.getByRole('button', { name: 'List', exact: true })).toBeVisible();
    await expect(canvas.queryByRole('dialog', { name: 'Browse ideas' })).toBeNull();
  },
};

export const Empty = {
  tags: ['screen', 'visual'],
  render: browseScreen('empty'),
  play: async ({ canvasElement }) => expect(within(canvasElement).findByText('No ideas yet')).resolves.toBeTruthy(),
};

export const Loading = {
  tags: ['screen', 'visual'],
  render: browseScreen('pending'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.findByText('Loading ideas…')).resolves.toHaveAttribute('role', 'status');
    await expect(canvas.queryByText('No ideas to show.')).toBeNull();
    await expect(canvas.queryByText('No ideas yet')).toBeNull();
  },
};

export const ServiceError = {
  tags: ['screen', 'interaction'],
  render: browseScreen('error'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.findByRole('alert')).resolves.toBeTruthy();
    const retry = await canvas.findByRole('button', { name: 'Retry' });
    configureApiScenario({ state: 'success' });
    await userEvent.click(retry);
    await expect(canvas.findByRole('link', { name: /Make the Elm Street crossing safer/ })).resolves.toBeVisible();
    await expect(canvas.queryByRole('alert')).toBeNull();
  },
};
