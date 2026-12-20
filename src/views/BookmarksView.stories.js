import { expect, userEvent, waitFor, within } from 'storybook/test';
import App from '../App.vue';
import BookmarksView from './BookmarksView.vue';
import { appScreenRender } from '../../stories/support/appScreen.js';
import { seedBookmarks } from '../../stories/support/bookmarks.js';
import { idea } from '../../stories/support/fixtures.js';

export default {
  title: 'Screens/Saved Ideas',
  component: BookmarksView,
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: 'Draft. Saved ideas screen runs inside the production App and MapWorkspace with an isolated in-memory bookmark and browse API fixture.' } },
  },
};

function screen(saved) {
  return appScreenRender({
    App,
    routes: [{ path: '/bookmarks', name: 'Bookmarks', component: BookmarksView }],
    to: { name: 'Bookmarks' },
    configure: () => { if (saved) seedBookmarks([idea]); },
  });
}

export const SavedIdea = {
  name: 'Saved idea',
  tags: ['screen', 'visual'],
  render: screen(true),
  play: async ({ canvasElement }) => expect(within(canvasElement).findByRole('dialog', { name: 'Saved ideas' })).resolves.toBeTruthy(),
};

export const Empty = {
  tags: ['screen', 'visual'],
  render: screen(false),
  play: async ({ canvasElement }) => expect(within(canvasElement).findByText('No saved ideas')).resolves.toBeTruthy(),
};

export const UndoRemoval = {
  name: 'Remove and restore a saved idea',
  tags: ['interaction'],
  render: screen(true),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const remove = await canvas.findByRole('button', { name: 'Remove bookmark' });
    remove.focus();
    await userEvent.keyboard('{Enter}');
    const undo = await canvas.findByRole('button', { name: 'Undo' });
    await waitFor(() => expect(undo).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByRole('link', { name: /Make the Elm Street crossing safer/ })).toHaveFocus());
  },
};
