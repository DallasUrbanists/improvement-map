import { expect, fn, userEvent, within } from 'storybook/test';
import MapControlButton from './MapControlButton.vue';

export default {
  title: 'Components/Controls/MapControlButton',
  component: MapControlButton,
  args: { disabled: false, pressed: undefined, onClick: fn() },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button');
    await expect(button).toHaveAccessibleName(args['aria-label']);
    if (args.pressed !== undefined) await expect(button).toHaveAttribute('aria-pressed', String(args.pressed));
    else await expect(button).not.toHaveAttribute('aria-pressed');
  },
  argTypes: {
    disabled: { control: 'boolean', description: 'Uses native disabled behavior.' },
    pressed: { control: 'boolean', description: 'Omit for an action or set true/false for a toggle.' },
    onClick: { table: { disable: true } },
  },
  parameters: {
    controls: { include: ['disabled', 'pressed'] },
    docs: { description: { component: 'Draft. Small native action primitive for map surfaces. It forwards native attributes and listeners and keeps browser button keyboard and disabled behavior.' } },
  },
};

export const Playground = {
  args: { 'aria-label': 'Zoom in' },
  render: args => ({
    components: { MapControlButton },
    setup() { return { args }; },
    template: '<MapControlButton v-bind="args"><i class="fa-solid fa-plus" aria-hidden="true"></i></MapControlButton>',
  }),
  tags: ['visual'],
};

export const Toggle = {
  args: { pressed: true, 'aria-label': 'Show list' },
  render: args => ({
    components: { MapControlButton },
    setup() { return { args }; },
    template: '<MapControlButton v-bind="args"><i class="fa-solid fa-list" aria-hidden="true"></i></MapControlButton>',
  }),
  tags: ['visual'],
};

export const Disabled = {
  args: { disabled: true, 'aria-label': 'Unavailable control' },
  render: args => ({
    components: { MapControlButton },
    setup() { return { args }; },
    template: '<MapControlButton v-bind="args"><i class="fa-solid fa-location-crosshairs" aria-hidden="true"></i></MapControlButton>',
  }),
  tags: ['interaction'],
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Unavailable control' });
    await expect(button).toBeDisabled();
    await userEvent.click(button);
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};

export const KeyboardInteraction = {
  args: { 'aria-label': 'Map layers', 'data-testid': 'map-control-native-forwarding' },
  render: args => ({
    components: { MapControlButton },
    setup() { return { args }; },
    template: '<MapControlButton v-bind="args"><i class="fa-solid fa-layer-group" aria-hidden="true"></i></MapControlButton>',
  }),
  tags: ['interaction'],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button', { name: 'Map layers' });
    await expect(button).toHaveAttribute('data-testid', 'map-control-native-forwarding');
    button.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await expect(args.onClick).toHaveBeenCalledTimes(2);
    await expect(button).toHaveFocus();
  },
};
