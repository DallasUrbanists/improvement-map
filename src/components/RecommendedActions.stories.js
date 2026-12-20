import { expect, userEvent, waitFor, within } from 'storybook/test';
import RecommendedActions from './RecommendedActions.vue';
import { idea } from '../../stories/support/fixtures.js';
import { configureApiScenario } from '../../stories/support/api.js';
import { configureLocalActions, recommendationInput } from '../../stories/support/localActions.js';

export default {
  title: 'Components/Recommendations/RecommendedActions', component: RecommendedActions,
  args: { idea: { ...idea, id: '101', content: { ...idea.content, details: 'Improve visibility at the crossing and add curb ramps.' } }, refreshVersion: 0, fixtureState: 'success' },
  argTypes: { idea: { control: 'object' }, refreshVersion: { control: 'number' }, fixtureState: { control: 'inline-radio', options: ['success', 'empty', 'error', 'pending'] } },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Loads attached recommendations on demand, generates suggestions when none exist, supports saving/hiding and restores focus when a hidden card is removed from view. API and My actions services use resettable memory fixtures.' } } },
  render: args => ({ components: { RecommendedActions }, setup() {
    configureApiScenario({ state: args.fixtureState });
    if (args.cached) configureLocalActions({ generated: {
      [args.idea.id]: {
        fingerprint: JSON.stringify(recommendationInput(args.idea)),
        actions: [{ key: 'prior-result', summary: 'Request a sidewalk inspection', instructions: '', reason: '', sourceUrl: '' }],
      },
    } });
    return { args };
  }, template: '<RecommendedActions :idea="args.idea" :refresh-version="args.refreshVersion" />' }),
};
export const Playground = { tags: ['visual'], play: async ({ canvasElement }) => {
  await expect(within(canvasElement).findByRole('button', { name: 'Request a crossing safety audit' })).resolves.toBeVisible();
} };
export const Empty = { args: { fixtureState: 'empty' }, tags: ['visual'], play: async ({ canvasElement }) => {
  await expect(within(canvasElement).findByText('Not searched for recommendations yet.')).resolves.toBeVisible();
} };
export const Loading = { args: { fixtureState: 'pending' }, tags: ['visual'], play: async ({ canvasElement }) => {
  await expect(within(canvasElement).findByText('Loading recommended actions…')).resolves.toBeVisible();
} };
export const Error = { args: { fixtureState: 'error' }, tags: ['visual'], play: async ({ canvasElement }) => {
  await expect(within(canvasElement).findByRole('alert')).resolves.toHaveTextContent('Catalog service is temporarily unavailable.');
} };
export const CachedDuringOutage = { args: { fixtureState: 'error', cached: true }, tags: ['interaction'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.findByRole('alert')).resolves.toHaveTextContent('previously generated');
  await expect(canvas.getByRole('button', { name: 'Request a sidewalk inspection' })).toBeEnabled();
  configureApiScenario({ state: 'success' });
  await userEvent.click(canvas.getByRole('button', { name: 'Retry loading' }));
  await expect(canvas.findByRole('button', { name: 'Request a crossing safety audit' })).resolves.toBeVisible();
  await expect(canvas.queryByRole('alert')).toBeNull();
} };
export const SaveInteraction = { tags: ['interaction'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const row = (await canvas.findByRole('button', { name: 'Request a crossing safety audit' })).closest('article');
  await userEvent.click(within(row).getByRole('button', { name: 'Save' }));
  await expect(within(row).getByRole('button', { name: 'Unsave' })).toHaveAttribute('aria-pressed', 'true');
  const notice = await within(canvasElement.ownerDocument.body).findByText('Saved to My actions on this device.');
  await waitFor(() => expect(notice).toBeVisible());
} };
export const GenerateInteraction = { args: { fixtureState: 'empty' }, tags: ['interaction'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await canvas.findByText('Not searched for recommendations yet.');
  await userEvent.click(canvas.getByRole('button', { name: 'Generate recommended actions' }));
  await expect(canvas.findByText('No recommendations found.')).resolves.toBeVisible();
} };
export const GeneratePending = { args: { fixtureState: 'empty' }, tags: ['interaction'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await canvas.findByText('Not searched for recommendations yet.');
  configureApiScenario({ state: 'pending' });
  await userEvent.click(canvas.getByRole('button', { name: 'Generate recommended actions' }));
  await expect(canvas.getByRole('button', { name: 'Generating…' })).toBeDisabled();
  await expect(canvas.getByRole('status')).toHaveTextContent('Finding relevant actions…');
} };
export const RetryInteraction = { args: { fixtureState: 'error' }, tags: ['interaction'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.findByRole('alert')).resolves.toHaveTextContent('Catalog service is temporarily unavailable.');
  await userEvent.click(canvas.getByRole('button', { name: 'Retry loading' }));
  await expect(canvas.findByRole('alert')).resolves.toHaveTextContent('Catalog service is temporarily unavailable.');
} };
