import { expect, fn, userEvent, within } from 'storybook/test';
import ActionButton from './ActionButton.vue';

const icons = ['none', 'bars', 'list-ul', 'plus', 'xmark', 'magnifying-glass', 'location-crosshairs', 'bookmark', 'arrow-left', 'arrow-right', 'layer-group'];

async function inspectPresentation(canvasElement, args) {
  const button = within(canvasElement).getByRole('button', { name: args.label });
  await expect(button).toHaveAttribute('title', args.label);
  await expect(button).toHaveAttribute('data-presentation', args.presentation);
  if (args.presentation === 'square-icon') await expect(button).toHaveTextContent('');
  else await expect(button).toHaveTextContent(args.label);
  if (args.icon && args.icon !== 'none') await expect(button.querySelector('i')).toHaveClass(`fa-${args.icon}`);
  else if (args.presentation === 'text' || args.presentation === 'menu-row') await expect(button.querySelector('i')).toBeNull();
}

export default {
  title: 'Components/Actions/ActionButton',
  component: ActionButton,
  args: { presentation: 'text', theme: undefined, variant: 'neutral', layout: 'floating', icon: 'plus', label: 'Create idea', disabled: false, isActive: false, onClick: fn() },
  argTypes: {
    presentation: { control: 'inline-radio', options: ['text', 'square-icon', 'circle-label', 'menu-row'], description: 'Choose text, square-icon, circle-label, or menu-row.' },
    theme: { control: 'inline-radio', options: ['light', 'dark'], description: 'Overrides the theme toolbar; when unset, follows it.' },
    variant: { control: 'inline-radio', options: ['neutral', 'primary', 'secondary'], description: 'Palette treatment from the shared app colors.' },
    layout: { control: 'inline-radio', options: ['floating', 'tight'], description: 'Text and square-icon support both; circle-label is floating and menu-row is tight.' },
    icon: { control: 'select', options: icons, mapping: { none: '' }, description: 'Optional leading icon for text/menu-row; square/circle use their presentation default when empty.' },
    label: { control: 'text', description: 'Visible label where supported; always supplies the accessible name and native tooltip.' },
    disabled: { control: 'boolean' },
    isActive: { control: 'boolean', description: 'Applies the inherited active surface to text/square-icon presentations.' },
    surfaceLevel: { control: false, table: { disable: true }, description: 'Inherited surface depth used by the active state.' },
    onClick: { table: { disable: true } },
  },
  parameters: {
    controls: { include: ['presentation', 'theme', 'variant', 'layout', 'icon', 'label', 'disabled', 'isActive'] },
    docs: { description: { component: 'Draft. One native action primitive for the four established presentations: fit-content text, 48px square icon, 72px circular icon with label, and full-width menu row. It preserves the existing dimensions, palette, accessible names, tooltip, native disabled behavior and click event. Text and square-icon allow floating/tight layout; circle-label remains floating and menu-row remains tight.' } },
  },
  render: (args, { globals }) => ({
    components: { ActionButton },
    setup: () => ({ args, globalTheme: globals.theme }),
    template: '<ActionButton v-bind=\"args\" :theme=\"args.theme || globalTheme\" />',
  }),
};

export const Playground = { args: { presentation: 'text', icon: 'plus', label: 'Create idea' }, tags: ['visual'], play: ({ canvasElement, args }) => inspectPresentation(canvasElement, args) };
export const Text = { args: { presentation: 'text', icon: 'bars', label: 'Open menu' }, tags: ['visual'], play: ({ canvasElement, args }) => inspectPresentation(canvasElement, args) };
export const SquareIcon = { name: 'Square icon', args: { presentation: 'square-icon', icon: 'bars', label: 'Open menu' }, tags: ['visual'], play: ({ canvasElement, args }) => inspectPresentation(canvasElement, args) };
export const CircleLabel = { name: 'Circle label', args: { presentation: 'circle-label', icon: 'list-ul', label: 'List', layout: 'floating' }, tags: ['visual'], play: ({ canvasElement, args }) => inspectPresentation(canvasElement, args) };
export const MenuRow = { name: 'Menu row', args: { presentation: 'menu-row', icon: 'bars', label: 'Browse', layout: 'tight' }, tags: ['visual'], play: ({ canvasElement, args }) => inspectPresentation(canvasElement, args) };
export const Disabled = {
  args: { presentation: 'text', disabled: true },
  tags: ['interaction'],
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: args.label });
    await expect(button).toBeDisabled();
    await userEvent.click(button);
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};
export const Active = {
  args: { presentation: 'square-icon', icon: 'bookmark', label: 'Save idea', isActive: true, layout: 'tight' },
  tags: ['visual'],
  play: async ({ canvasElement, args }) => {
    await inspectPresentation(canvasElement, args);
    await expect(within(canvasElement).getByRole('button', { name: args.label })).toHaveAttribute('data-active', 'true');
  },
};
export const KeyboardInteraction = {
  name: 'Keyboard interaction',
  args: { presentation: 'text', icon: 'plus', label: 'Create idea', 'data-testid': 'action-button-native-forwarding', onClick: fn() },
  tags: ['interaction'],
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: args.label });
    await expect(button).toHaveAttribute('title', args.label);
    await expect(button).toHaveAttribute('data-testid', 'action-button-native-forwarding');
    await expect(button.querySelector('i')).toHaveClass('fa-plus');
    await userEvent.click(button);
    await expect(args.onClick).toHaveBeenCalledTimes(1);
    button.focus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onClick).toHaveBeenCalledTimes(2);
    await userEvent.keyboard(' ');
    await expect(args.onClick).toHaveBeenCalledTimes(3);
    await expect(button).toHaveFocus();
  },
};
