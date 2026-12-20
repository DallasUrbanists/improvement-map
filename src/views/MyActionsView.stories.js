import { expect, userEvent, waitFor, within } from 'storybook/test';
import App from '../App.vue';
import MyActionsView from './MyActionsView.vue';
import { appScreenRender } from '../../stories/support/appScreen.js';
import { configureLocalActions } from '../../stories/support/localActions.js';

export default {
  title: 'Screens/My Actions',
  component: MyActionsView,
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: 'Draft. The production saved-action screen reads and updates the catalog-only in-memory actions store. No browser persistence is used.' } },
  },
};

const sampleAction = {
  id: 'catalog-crossing-audit',
  key: '["crossing-1","catalog","catalog-crossing-audit"]',
  catalogId: 'catalog-crossing-audit',
  summary: 'Request a crossing safety audit',
  instructions: 'Document sight lines, traffic speed and pedestrian volumes.',
  reason: 'A field audit helps the city choose a practical treatment.',
  sourceUrl: 'https://example.test/crossing-audit',
  expirationDate: null,
  status: null,
};

function screen(withAction) {
  return appScreenRender({
    App,
    routes: [{ path: '/my-actions', name: 'MyActions', component: MyActionsView }],
    to: { name: 'MyActions' },
    configure: () => configureLocalActions({ saved: withAction ? [{ action: sampleAction, suggestionId: 'crossing-1', suggestionSummary: 'Make the Elm Street crossing safer', savedAt: '2026-10-01T12:00:00.000Z' }] : [] }),
  });
}

export const SavedActions = {
  tags: ['screen', 'visual'],
  render: screen(true),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.findByRole('dialog', { name: 'Saved actions' })).resolves.toBeTruthy();
    await expect(canvas.findByText('Request a crossing safety audit')).resolves.toBeTruthy();
  },
};

export const Empty = {
  tags: ['screen', 'visual'],
  render: screen(false),
  play: async ({ canvasElement }) => expect(within(canvasElement).findByText('No saved actions yet. Save an action from an idea’s recommendations.')).resolves.toBeTruthy(),
};

export const UndoRemoval = {
  name: 'Remove and restore a saved action',
  tags: ['interaction'],
  render: screen(true),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Remove' }));
    const undo = await canvas.findByRole('button', { name: 'Undo' });
    await waitFor(() => expect(undo).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'View action' })).toHaveFocus());
  },
};
