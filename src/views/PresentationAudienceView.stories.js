import { expect, userEvent, within } from 'storybook/test';
import App from '../App.vue';
import PresentationAudienceView from './PresentationAudienceView.vue';
import { appScreenRender } from '../../stories/support/appScreen.js';
import { configurePresentationSessionScenario } from '../../stories/support/presentationSession.js';

export default {
  title: 'Screens/Presentation/Audience',
  component: PresentationAudienceView,
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: 'Draft. Active audience viewing uses the in-memory presentation session and local media fixture. Audience controls remain scoped to this browser session.' } },
  },
};

export const ConnectedViewer = {
  name: 'Connected viewer',
  tags: ['screen', 'visual'],
  render: appScreenRender({
    App,
    routes: [{ path: '/audience', name: 'PresentationAudience', component: PresentationAudienceView, meta: { shell: 'presentation' } }],
    to: { name: 'PresentationAudience' },
    configure: () => configurePresentationSessionScenario({ role: 'audience', status: 'active' }),
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.findByRole('region', { name: 'Audience presentation' })).resolves.toBeTruthy();
    await expect(canvas.findByRole('group', { name: 'Choose personal view' })).resolves.toBeTruthy();
    await userEvent.click(canvas.getByRole('button', { name: 'Photos' }));
    await expect(canvas.getByRole('button', { name: 'Photos' })).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas.getByRole('button', { name: 'Next photo' })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: 'Return to presenter' }));
    await expect(canvas.getByRole('button', { name: 'Description' })).toHaveAttribute('aria-pressed', 'true');
  },
};

function audienceScreen(status) {
  return appScreenRender({
    App,
    routes: [{ path: '/audience', name: 'PresentationAudience', component: PresentationAudienceView, meta: { shell: 'presentation' } }],
    to: { name: 'PresentationAudience' },
    configure: () => configurePresentationSessionScenario({ role: 'audience', status }),
  });
}

export const Disconnected = {
  tags: ['screen', 'visual'], render: audienceScreen('disconnected'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.findByRole('heading', { name: 'Join the audience' })).resolves.toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Join presentation' })).toBeEnabled();
  },
};

export const Ended = {
  tags: ['screen', 'visual'], render: audienceScreen('ended'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.findByRole('heading', { name: 'Presentation ended' })).resolves.toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Join presentation' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Leave ended presentation' })).toBeEnabled();
  },
};
