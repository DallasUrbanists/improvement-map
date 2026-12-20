import { expect, userEvent, waitFor, within } from 'storybook/test';
import App from '../App.vue';
import IdeaView from './IdeaView.vue';
import { appScreenRender } from '../../stories/support/appScreen.js';
import { configureApiScenario } from '../../stories/support/api.js';

export default {
  title: 'Screens/Idea',
  component: IdeaView,
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: 'Draft. The actual idea route runs in the production App and MapWorkspace. The API and recommendation responses are deterministic catalog fixtures; the public /suggestion/:id route is retained.' } },
  },
};

function ideaScreen(state, id = '101') {
  return appScreenRender({
    App,
    routes: [{ path: '/suggestion/:id', name: 'Idea', component: IdeaView }],
    to: { name: 'Idea', params: { id } },
    configure: () => configureApiScenario({ state }),
  });
}

export const Default = {
  tags: ['screen', 'visual'],
  render: ideaScreen('success'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const detailRegion = await canvas.findByRole('complementary', { name: 'Idea details' });
    await waitFor(() => expect(detailRegion).not.toHaveAttribute('aria-busy', 'true'), { timeout: 5000 });
    await expect(canvas.getByRole('button', { name: 'Photos' })).toBeVisible();
    await expect(within(detailRegion).queryByRole('button', { name: 'Refresh idea' })).toBeNull();
    await waitFor(() => expect(canvasElement.querySelector('.detail-description-inner p')).toHaveTextContent('Safer crossing visibility at Elm Street.'));
  },
};

export const Unavailable = {
  name: 'Unavailable idea',
  tags: ['screen', 'visual'],
  render: ideaScreen('success', 'missing'),
  play: async ({ canvasElement }) => expect(within(canvasElement).findByRole('heading', { name: 'Idea unavailable' })).resolves.toBeTruthy(),
};

export const RetryAfterOutage = {
  name: 'Retry after an outage',
  tags: ['screen', 'interaction'],
  render: ideaScreen('error'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tray = within(await canvas.findByRole('complementary', { name: 'Idea details' }));
    await expect(tray.findByRole('alert')).resolves.toHaveTextContent('could not be loaded');
    configureApiScenario({ state: 'success' });
    await userEvent.click(tray.getByRole('button', { name: 'Retry' }));
    await expect(tray.findByRole('button', { name: 'Photos' })).resolves.toBeEnabled();
    await expect(tray.queryByRole('alert')).toBeNull();
  },
};

export const Loading = {
  tags: ['screen', 'visual'],
  render: ideaScreen('pending'),
  play: async ({ canvasElement }) => {
    const tray = await within(canvasElement).findByRole('complementary', { name: 'Idea details' });
    await waitFor(() => expect(tray).toHaveAttribute('aria-busy', 'true'));
    await expect(within(tray).getByRole('button', { name: 'Close idea' })).toBeEnabled();
    await expect(tray.querySelector('.tray__body')).not.toHaveAttribute('inert');
    await expect(within(canvasElement).getByRole('button', { name: 'Expand details' })).toBeDisabled();
    await expect(within(tray).queryByText(/loading idea/i)).toBeNull();
  },
};
