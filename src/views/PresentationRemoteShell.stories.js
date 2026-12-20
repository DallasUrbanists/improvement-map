import { expect, userEvent, within } from 'storybook/test';
import App from '../App.vue';
import PresentationRemoteShell from './PresentationRemoteShell.vue';
import PresentationRemoteController from './PresentationRemoteController.vue';
import PresentationRemoteIdeas from './PresentationRemoteIdeas.vue';
import PresentationRemoteStyles from './PresentationRemoteStyles.vue';
import PresentationRemoteAudience from './PresentationRemoteAudience.vue';
import { appScreenRender } from '../../stories/support/appScreen.js';
import { configurePresentationSessionScenario } from '../../stories/support/presentationSession.js';

export default {
  title: 'Screens/Presentation/Remote',
  component: PresentationRemoteShell,
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: 'Draft. Each story uses the production remote shell and route child with a configured in-memory controller session. The catalog adapter disables live transport and external services.' } },
  },
};

const routes = [{
  path: '/remote',
  name: 'PresentationRemote',
  component: PresentationRemoteShell,
  meta: { shell: 'presentation' },
  children: [
    { path: '', name: 'RemoteController', component: PresentationRemoteController },
    { path: 'ideas', name: 'RemoteIdeas', component: PresentationRemoteIdeas },
    { path: 'styles', name: 'RemoteStyles', component: PresentationRemoteStyles },
    { path: 'audience', name: 'RemoteAudience', component: PresentationRemoteAudience },
  ],
}];

function remoteScreen(name) {
  return appScreenRender({
    App,
    routes,
    to: { name },
    configure: () => configurePresentationSessionScenario({ role: 'controller', status: 'active' }),
  });
}

export const Controller = {
  tags: ['screen', 'visual'],
  render: remoteScreen('RemoteController'),
  play: async ({ canvasElement }) => expect(within(canvasElement).findByRole('region', { name: 'Presenter remote' })).resolves.toBeTruthy(),
};

export const FindIdeas = {
  name: 'Find ideas',
  tags: ['screen', 'visual'],
  render: remoteScreen('RemoteIdeas'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.findByRole('region', { name: 'Find ideas' })).resolves.toBeTruthy();
    await expect(canvas.findByRole('region', { name: 'Public improvement ideas' })).resolves.toBeTruthy();
    const trigger = canvas.getByRole('button', { name: 'Open remote menu' });
    await userEvent.click(trigger);
    await userEvent.keyboard('{End}');
    await expect(canvas.getByRole('menuitem', { name: 'End presentation' })).toHaveFocus();
    await userEvent.keyboard('{Home}{ArrowDown}');
    await expect(canvas.getByRole('menuitem', { name: 'Find ideas' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect(trigger).toHaveFocus();
  },
};

export const StyleSettings = {
  name: 'Style settings',
  tags: ['screen', 'visual'],
  render: remoteScreen('RemoteStyles'),
  play: async ({ canvasElement }) => expect(within(canvasElement).findByRole('region', { name: 'Style Settings' })).resolves.toBeTruthy(),
};

export const AudienceControls = {
  tags: ['screen', 'visual'],
  render: remoteScreen('RemoteAudience'),
  play: async ({ canvasElement }) => expect(within(canvasElement).findByRole('region', { name: 'Audience controls' })).resolves.toBeTruthy(),
};
