import { expect, fn, userEvent, within } from 'storybook/test';
import ContentRow from './ContentRow.vue';

export default {
  title: 'Components/Rows/ContentRow',
  component: ContentRow,
  args: {
    as: 'div', label: 'Project update', subtitle: '', theme: undefined, variant: 'neutral', surfaceLevel: 1,
    buttons: [], actionTarget: 'buttons', symbolType: 'none', emoji: '', icon: '', onButtonClick: fn(),
  },
  argTypes: {
    as: { control: 'inline-radio', options: ['div', 'header', 'li'], description: 'Native root semantics. A list item must be placed inside a list.' },
    theme: { control: 'inline-radio', options: ['light', 'dark'], description: 'Overrides the theme toolbar; when unset, follows it.' },
    variant: { control: 'inline-radio', options: ['neutral', 'primary', 'secondary'] },
    surfaceLevel: { control: { type: 'select', labels: { transparent: 'Transparent' } }, options: ['transparent', 0, 1, 2, 3, 4, 5], mapping: { transparent: null } },
    label: { control: 'text' },
    subtitle: { control: 'text' },
    buttons: { control: 'object', description: 'Each action accepts icon, label, optional variant and disabled.' },
    actionTarget: { control: 'inline-radio', options: ['buttons', 'row'], description: 'Use row only when exactly one action is present.' },
    symbolType: { control: 'inline-radio', options: ['none', 'emoji', 'icon', 'checkbox'] },
    emoji: { control: 'text' },
    icon: { control: 'text', description: 'Font Awesome solid name when symbolType is icon.' },
    onButtonClick: { table: { disable: true } },
  },
  parameters: {
    layout: 'fullscreen',
    controls: { include: ['as', 'theme', 'variant', 'surfaceLevel', 'label', 'subtitle', 'buttons', 'actionTarget', 'symbolType', 'emoji', 'icon'] },
    docs: { description: { component: 'Draft. ContentRow replaces HeaderBar and RowItem. It supports header, div, and list-item semantics; label/subtitle text; emoji, icon, or independent checkbox symbols; and square icon actions. Actions emit button-click with { button, index }. actionTarget="row" uses the existing full-row hit area and requires exactly one action; the checkbox remains above that target and independent. A null surfaceLevel makes a neutral row transparent. Existing dimensions, ellipsis, and action button treatments are preserved.' } },
  },
  render: (args, { globals }) => ({
    components: { ContentRow },
    setup: () => ({ args, globalTheme: globals.theme }),
    template: '<ul v-if="args.as === \'li\'" class="content-row-story-host"><ContentRow v-bind="args" :theme="args.theme || globalTheme" @button-click="args.onButtonClick" /></ul><ContentRow v-else v-bind="args" :theme="args.theme || globalTheme" @button-click="args.onButtonClick" />',
  }),
  play: async ({ canvasElement, args }) => {
    const row = canvasElement.querySelector('.content-row');
    await expect(row).toBeTruthy();
    await expect(row).toHaveTextContent(args.label);
    await expect(row).toHaveAttribute('data-surface-level', args.surfaceLevel === null ? 'transparent' : String(args.surfaceLevel));
    await expect(row.tagName.toLowerCase()).toBe(args.as);
    const subtitle = row.querySelector('.content-row__subtitle');
    if (args.subtitle) await expect(subtitle).toHaveTextContent(args.subtitle);
    else await expect(subtitle).toBeNull();
    const checkbox = row.querySelector('input[type="checkbox"]');
    if (args.symbolType === 'checkbox') await expect(checkbox).toHaveAccessibleName(args.label);
    else await expect(checkbox).toBeNull();
    const buttons = Array.from(row.querySelectorAll('.content-row__action'));
    await expect(buttons).toHaveLength(args.buttons.length);
    for (const [index, item] of args.buttons.entries()) {
      await expect(buttons[index]).toHaveAccessibleName(item.label);
      await expect(buttons[index]).toHaveAttribute('title', item.label);
      if (item.disabled) await expect(buttons[index]).toBeDisabled();
    }
  },
};

const actions = [{ icon: 'bookmark', label: 'Save' }, { icon: 'bars', label: 'Open menu' }];
export const Playground = { args: { label: 'Project update', subtitle: 'A short supporting line' }, tags: ['visual'] };
export const Header = { args: { as: 'header', label: 'Map tray', buttons: [{ icon: 'xmark', label: 'Close' }] }, tags: ['visual'] };
export const EmojiSymbol = { args: { label: 'Create idea', symbolType: 'emoji', emoji: '💡' }, tags: ['visual'] };
export const IconSymbol = { args: { label: 'Nearby locations', symbolType: 'icon', icon: 'location-dot' }, tags: ['visual'] };
export const CheckboxSymbol = { args: { label: 'Select this location', symbolType: 'checkbox' }, tags: ['visual'] };
export const CheckboxInteraction = {
  args: { label: 'Select this location', symbolType: 'checkbox' }, tags: ['interaction'],
  play: async ({ canvasElement, args }) => {
    const checkbox = within(canvasElement).getByRole('checkbox', { name: args.label });
    await userEvent.click(checkbox);
    await expect(checkbox).toBeChecked();
    await userEvent.click(checkbox);
    await expect(checkbox).not.toBeChecked();
  },
};
export const SingleRowAction = { args: { label: 'Open this idea', subtitle: 'One row-wide target', actionTarget: 'row', buttons: [{ icon: 'arrow-right', label: 'Open idea' }] }, tags: ['visual'] };
export const SingleRowActionInteraction = {
  args: { label: 'Open this idea', actionTarget: 'row', buttons: [{ icon: 'arrow-right', label: 'Open idea' }] }, tags: ['interaction'],
  play: async ({ canvasElement, args }) => {
    const row = canvasElement.querySelector('.content-row');
    const button = within(canvasElement).getByRole('button', { name: 'Open idea' });
    const rowRect = row.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    expect(buttonRect.width).toBeCloseTo(rowRect.width, 0);
    expect(buttonRect.height).toBeCloseTo(rowRect.height, 0);
    await userEvent.click(button);
    await expect(args.onButtonClick).toHaveBeenCalledTimes(1);
    await expect(args.onButtonClick).toHaveBeenLastCalledWith({ button: args.buttons[0], index: 0 });
    button.focus();
    await expect(button).toHaveFocus();
    await expect(button.matches(':focus-visible')).toBe(true);
    await userEvent.keyboard('{Enter}');
    await expect(args.onButtonClick).toHaveBeenCalledTimes(2);
    await userEvent.keyboard(' ');
    await expect(args.onButtonClick).toHaveBeenCalledTimes(3);
  },
};
export const MultipleActions = { args: { label: 'Idea with actions', buttons: actions, actionTarget: 'buttons' }, tags: ['visual'] };
export const MultipleActionsInteraction = {
  args: { label: 'Idea with actions', buttons: actions, actionTarget: 'buttons' }, tags: ['interaction'],
  play: async ({ canvasElement, args }) => {
    const buttons = within(canvasElement).getAllByRole('button');
    await userEvent.click(buttons[0]);
    await expect(args.onButtonClick).toHaveBeenCalledTimes(1);
    await expect(args.onButtonClick).toHaveBeenLastCalledWith({ button: args.buttons[0], index: 0 });
    await userEvent.click(buttons[1]);
    await expect(args.onButtonClick).toHaveBeenCalledTimes(2);
    await expect(args.onButtonClick).toHaveBeenLastCalledWith({ button: args.buttons[1], index: 1 });
  },
};
export const LongContent = { args: { as: 'li', label: 'A deliberately long row title that should remain on a single line and truncate cleanly', subtitle: 'Long supporting details should also truncate without moving the independent action', buttons: actions }, tags: ['visual'] };
