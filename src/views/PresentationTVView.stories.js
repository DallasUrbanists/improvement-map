import { expect, userEvent, within } from 'storybook/test';
import App from '../App.vue';
import PresentationTVView from './PresentationTVView.vue';
import { appScreenRender } from '../../stories/support/appScreen.js';
import { configurePresentationSessionScenario } from '../../stories/support/presentationSession.js';

export default {
  title: 'Screens/Presentation/TV',
  component: PresentationTVView,
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: 'Draft. Active TV receiver scenario uses the memory presentation session and local media fixture. No live presentation service, credential or remote transport is used.' } },
  },
};

export const ActiveReceiver = {
  name: 'Active receiver',
  tags: ['screen', 'visual'],
  render: appScreenRender({
    App,
    routes: [{ path: '/tv', name: 'PresentationTV', component: PresentationTVView, meta: { shell: 'presentation' } }],
    to: { name: 'PresentationTV' },
    configure: () => configurePresentationSessionScenario({ role: 'receiver', status: 'active' }),
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.findByRole('region', { name: 'TV presentation' })).resolves.toBeTruthy();
    await expect(canvasElement.querySelector('.tv-idea-overlay h1')).toHaveTextContent('Make the Elm Street crossing safer');
    const trigger = canvas.getByRole('button', { name: 'Open TV controls' });
    await userEvent.click(trigger);
    await expect(canvas.getByRole('menuitem', { name: 'Fullscreen' })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    await expect(canvas.getByRole('menuitem', { name: 'End presentation' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect(trigger).toHaveFocus();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  },
};
