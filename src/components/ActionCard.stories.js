import { expect, fn, userEvent, within } from 'storybook/test';
import ActionCard from './ActionCard.vue';

const action = {
  key: 'catalog-crossing-audit', summary: 'Request a crossing safety audit',
  instructions: 'Document sight lines, traffic speed and pedestrian volumes.\nShare the results with the district office.',
  reason: 'A field audit helps the city choose a practical treatment.', sourceUrl: 'https://example.test/crossing-audit',
  expirationDate: '2099-01-01T00:00:00Z', status: 'Available',
};
export default {
  title: 'Components/Recommendations/ActionCard', component: ActionCard,
  args: { action, saved: false, hidden: false, inMyActions: false, compact: false, onSave: fn(), onHide: fn() },
  argTypes: {
    action: { control: 'object', description: 'Recommendation summary, instructions, status and optional source/expiration.' },
    saved: { control: 'boolean' }, hidden: { control: 'boolean' }, inMyActions: { control: 'boolean' }, compact: { control: 'boolean' },
    onSave: { table: { disable: true } }, onHide: { table: { disable: true } },
  },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Recommendation card. Parent-owned save and hide actions emit save and hide; the card owns opening its detail sheet.' } } },
  render: args => ({ components: { ActionCard }, setup: () => ({ args }), template: '<div class="map-ui actions-panel"><ActionCard v-bind="args" @save="args.onSave" @hide="args.onHide" /></div>' }),
};
export const Available = { tags: ['visual'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByRole('article', { name: action.summary })).toBeTruthy();
  await expect(canvas.getByRole('button', { name: 'Add to My actions' })).toBeEnabled();
} };
export const Expired = { args: { action: { ...action, expirationDate: '2000-01-01T00:00:00Z' } }, tags: ['visual'], play: async ({ canvasElement }) => expect(canvasElement.querySelector('.action-expired')).toBeTruthy() };
export const CompactSaved = { args: { compact: true, saved: true }, tags: ['visual'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.queryByRole('button', { name: 'Hide' })).toBeNull();
  await expect(canvas.getByRole('button', { name: 'Remove from My actions' })).toBeTruthy();
} };
export const DetailsAndActions = { name: 'Details and parent actions', tags: ['interaction'], play: async ({ canvasElement, args }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'View action' }));
  const dialog = within(document.body).getByRole('dialog', { name: 'Action details' });
  await expect(dialog).toBeVisible();
  await expect(within(dialog).getByText(action.reason)).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await userEvent.click(canvas.getByRole('button', { name: 'Add to My actions' }));
  await expect(args.onSave).toHaveBeenCalledTimes(1);
  await userEvent.click(canvas.getByRole('button', { name: 'Hide' }));
  await expect(args.onHide).toHaveBeenCalledTimes(1);
} };
