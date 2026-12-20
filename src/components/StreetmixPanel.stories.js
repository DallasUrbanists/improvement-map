import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import StreetmixPanel from './StreetmixPanel.vue';
import { idea } from '../../stories/support/fixtures.js';
import { configureStreetmixScenario, streetmixInitialReadCompleted } from '../../stories/support/streetmix.js';
import { prepareVisualScenario } from '../../stories/support/visualScenario.js';

export default {
  title: 'Components/Media/StreetmixPanel', component: StreetmixPanel,
  args: { idea: { ...idea, id: '101', author: { name: 'Morgan Lee', email: 'morgan@example.test', uid: 'author-1' }, content: { ...idea.content, details: 'A safer crossing.' } }, refreshVersion: 0, fixtureState: 'empty', onSaved: fn() },
  argTypes: { idea: { control: 'object' }, refreshVersion: { control: 'number' }, fixtureState: { control: 'select', options: ['empty', 'success', 'pending', 'expired', 'unauthorized-selection', 'error'] }, onSaved: { table: { disable: true } } },
  parameters: { layout: 'fullscreen', docs: { story: { inline: false, height: 568 }, description: { component: 'Draft. Streetmix workflow and saved-design preview. The story uses in-memory service operations so opening, retrying and recovering a design never contacts Streetmix or the app API. Visual workflow previews open the production dialog once in an isolated harness; play functions only verify the resulting state.' } } },
  render: args => ({ components: { StreetmixPanel }, setup() {
    configureStreetmixScenario({ state: args.fixtureState });
    return { args };
  }, template: '<StreetmixPanel :idea="args.idea" :refresh-version="args.refreshVersion" @saved="args.onSaved" />' }),
};
export const NoSavedDesign = { name: 'No saved design', args: { fixtureState: 'empty' }, tags: ['visual'], play: async ({ canvasElement }) => {
  const button = within(canvasElement).getByRole('button', { name: 'Create design' });
  await waitFor(() => expect(button).toBeEnabled());
} };
export const SavedDesign = { args: { fixtureState: 'success' }, tags: ['visual'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.findByRole('link', { name: 'Open in Streetmix' })).resolves.toBeVisible();
  await expect(canvas.getByRole('status')).toHaveTextContent('Preview unavailable.');
} };
export const PendingGeneration = { name: 'Pending generation', args: { fixtureState: 'pending' }, tags: ['interaction'], play: async ({ canvasElement }) => {
  const opener = within(canvasElement).getByRole('button', { name: 'Create design' });
  await waitFor(() => expect(opener).toBeEnabled());
  await userEvent.click(opener);
  const dialog = await within(document.body).findByRole('dialog', { name: 'Streetmix' });
  await expect(within(dialog).findByText('Creating design… About a minute.')).resolves.toBeVisible();
} };
export const ExpiredSelection = { name: 'Expired selection', args: { fixtureState: 'expired' }, tags: ['interaction'], play: async ({ canvasElement }) => {
  const opener = within(canvasElement).getByRole('button', { name: 'Create design' });
  await waitFor(() => expect(opener).toBeEnabled());
  await userEvent.click(opener);
  const dialog = await within(document.body).findByRole('dialog', { name: 'Streetmix' });
  await expect(within(dialog).findByText('Street selection expired.')).resolves.toBeVisible();
  await expect(within(dialog).getByRole('button', { name: 'Start again' })).toBeEnabled();
} };
export const UnauthorizedReplacement = { name: 'Unauthorized replacement', args: { fixtureState: 'unauthorized-selection' }, tags: ['interaction'], play: async ({ canvasElement }) => {
  const opener = await within(canvasElement).findByRole('button', { name: 'Choose street' });
  await waitFor(() => expect(opener).toBeEnabled());
  await userEvent.click(opener);
  const dialog = await within(document.body).findByRole('dialog', { name: 'Streetmix' });
  await expect(within(dialog).findByText('Only the author or staff can confirm a replacement.')).resolves.toBeVisible();
  await expect(within(dialog).queryByRole('button', { name: 'Use this street' })).toBeNull();
} };
export const ErrorAndRetry = { args: { fixtureState: 'error' }, tags: ['interaction'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Create design' }));
  const page = within(document.body);
  await expect(page.findByRole('dialog', { name: 'Streetmix' })).resolves.toBeVisible();
  await expect(page.getByRole('alert')).toBeTruthy();
  await userEvent.click(page.getByRole('button', { name: 'Reload design' }));
  await expect(page.getByRole('alert')).toBeTruthy();
} };

function workflowPreview(state) {
  return args => ({ components: { StreetmixPanel }, setup() {
    configureStreetmixScenario({ state });
    prepareVisualScenario(() => streetmixInitialReadCompleted() && document.querySelector('.streetmix-content button'));
    return { args };
  }, template: '<StreetmixPanel :idea="args.idea" :refresh-version="args.refreshVersion" @saved="args.onSaved" />' });
}
export const PendingGenerationPreview = { name: 'Pending generation preview', tags: ['visual'], render: workflowPreview('pending'), play: async ({ canvasElement }) => {
  const dialog = await within(canvasElement.ownerDocument.body).findByRole('dialog', { name: 'Streetmix' });
  await expect(within(dialog).findByText('Creating design… About a minute.')).resolves.toBeVisible();
} };
export const ExpiredSelectionPreview = { name: 'Expired selection preview', tags: ['visual'], render: workflowPreview('expired'), play: async ({ canvasElement }) => {
  const dialog = await within(canvasElement.ownerDocument.body).findByRole('dialog', { name: 'Streetmix' });
  await expect(within(dialog).findByText('Street selection expired.')).resolves.toBeVisible();
  await expect(within(dialog).getByRole('button', { name: 'Start again' })).toBeEnabled();
} };
export const UnauthorizedReplacementPreview = { name: 'Unauthorized replacement preview', tags: ['visual'], render: workflowPreview('unauthorized-selection'), play: async ({ canvasElement }) => {
  const dialog = await within(canvasElement.ownerDocument.body).findByRole('dialog', { name: 'Streetmix' });
  await expect(within(dialog).findByText('Only the author or staff can confirm a replacement.')).resolves.toBeVisible();
  await expect(within(dialog).queryByRole('button', { name: 'Use this street' })).toBeNull();
} };
