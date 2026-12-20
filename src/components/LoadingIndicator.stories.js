import { expect, within } from 'storybook/test';
import LoadingIndicator from './LoadingIndicator.vue';

export default {
  title: 'Components/Feedback/LoadingIndicator',
  component: LoadingIndicator,
  args: { size: 'medium', label: '' },
  argTypes: {
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    label: { control: 'text', description: 'Optional accessible name. Leave empty when an enclosing status already provides context.' },
  },
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'Draft. App-owned material-style activity indicator. Decorative by default; set label only when the component itself needs to expose a status.' } },
  },
  render: args => ({ components: { LoadingIndicator }, setup: () => ({ args }), template: '<LoadingIndicator v-bind="args" />' }),
  play: async ({ canvasElement, args }) => {
    const indicator = canvasElement.querySelector('.loading-indicator');
    await expect(indicator).toHaveClass(`loading-indicator--${args.size}`);
    if (args.label) await expect(within(canvasElement).getByRole('status', { name: args.label })).toBeVisible();
    else await expect(indicator).toHaveAttribute('aria-hidden', 'true');
  },
};

export const Playground = { args: { size: 'medium' }, tags: ['visual'] };
export const Inline = { args: { size: 'small' }, tags: ['visual'] };
export const AccessibleStatus = { args: { size: 'large', label: 'Loading recommendations' }, tags: ['visual'] };
