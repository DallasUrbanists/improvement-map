import { expect, fn, userEvent, within } from 'storybook/test';
import Toolbar from './Toolbar.vue';

const actionButtons = [
  { icon: 'bars', label: 'Menu' },
  { icon: 'magnifying-glass', label: 'Search' },
  { icon: 'bookmark', label: 'Saved' },
];
const tabButtons = [
  { id: 'toolbar-tab-map', controls: 'toolbar-panel-map', role: 'tab', icon: 'map', label: 'Map' },
  { id: 'toolbar-tab-list', controls: 'toolbar-panel-list', role: 'tab', icon: 'list', label: 'List' },
  { id: 'toolbar-tab-saved', controls: 'toolbar-panel-saved', role: 'tab', icon: 'bookmark', label: 'Saved' },
];

export default {
  title: 'Components/Navigation/Toolbar', component: Toolbar,
  args: { mode: 'actions', theme: undefined, variant: 'neutral', surfaceLevel: 1, buttons: [], leftButtons: [], rightButtons: [], selectedIndex: 0, buttonType: 'icon', onButtonClick: fn(), onSelectedIndexChange: fn() },
  argTypes: {
    mode: { control: 'inline-radio', options: ['actions', 'tabs'], description: 'Actions emit button-click. Tabs also maintain selectedIndex.' },
    theme: { control: 'inline-radio', options: ['light', 'dark'], description: 'Overrides the theme toolbar; when unset, follows it.' },
    variant: { control: 'inline-radio', options: ['neutral', 'primary', 'secondary'] },
    surfaceLevel: { control: { type: 'select', labels: { transparent: 'Transparent' } }, options: ['transparent', 0, 1, 2, 3, 4, 5], mapping: { transparent: null } },
    buttonType: { control: 'inline-radio', options: ['icon', 'text'] },
    buttons: { control: 'object', description: 'Each button accepts icon, label, optional disabled, variant and active state. Tabs also accept id, controls and role.' },
    leftButtons: { control: 'object', description: 'Optional left-aligned actions; payload indices are relative to this group.' },
    rightButtons: { control: 'object', description: 'Optional right-aligned actions; payload indices are relative to this group.' },
    selectedIndex: { control: false, table: { disable: true } },
    onButtonClick: { table: { disable: true } },
    onSelectedIndexChange: { table: { disable: true } },
  },
  parameters: {
    layout: 'fullscreen',
    controls: { include: ['mode', 'theme', 'variant', 'surfaceLevel', 'buttonType', 'buttons'] },
    docs: { description: { component: 'Draft. Toolbar composes ActionButton instances in action or tabs mode. Both modes preserve icon/text presentations, theme, palette, surface depth and the button-click payload { button, index }. Tabs mode is controlled by selectedIndex and emits update:selectedIndex, suppresses disabled actions, and dims inactive buttons. The caller supplies tablist/panel semantics; TabNavigation owns relationships and arrow-key navigation. Action mode never adds tab roles.' } },
  },
  render: (args, { globals }) => ({
    components: { Toolbar },
    setup: () => ({
      args,
      globalTheme: globals.theme,
      updateSelectedIndex(index) {
        args.selectedIndex = index;
        args.onSelectedIndexChange(index);
      },
    }),
    template: '<div><Toolbar :mode="args.mode" :theme="args.theme || globalTheme" :variant="args.variant" :surface-level="args.surfaceLevel" :button-type="args.buttonType" :buttons="args.buttons" :left-buttons="args.leftButtons" :right-buttons="args.rightButtons" :selected-index="args.selectedIndex" :role="args.mode === \'tabs\' ? \'tablist\' : undefined" :aria-label="args.mode === \'tabs\' ? \'Sections\' : undefined" @update:selected-index="updateSelectedIndex" @button-click="args.onButtonClick" /><div v-if="args.mode === \'tabs\'" role="tabpanel" :id="args.buttons[args.selectedIndex]?.controls" :aria-labelledby="args.buttons[args.selectedIndex]?.id">{{ args.buttons[args.selectedIndex]?.label }}</div></div>',
  }),
  play: async ({ canvasElement, args }) => {
    const toolbar = canvasElement.querySelector('.toolbar');
    await expect(toolbar).toHaveAttribute('data-mode', args.mode);
    if (args.mode === 'actions') await expect(toolbar).not.toHaveAttribute('role', 'tablist');
    else await expect(toolbar).toHaveAttribute('role', 'tablist');
    const buttons = within(toolbar).getAllByRole(args.mode === 'tabs' ? 'tab' : 'button');
    await expect(buttons).toHaveLength(args.buttons.length);
    for (const [index, item] of args.buttons.entries()) {
      await expect(buttons[index]).toHaveAttribute('data-layout', 'tight');
      await expect(buttons[index]).toHaveAccessibleName(item.label);
      if (args.buttonType === 'text') await expect(buttons[index]).toHaveTextContent(item.label);
      else await expect(buttons[index]).toHaveTextContent('');
      if (args.mode === 'tabs') await expect(buttons[index]).toHaveAttribute('data-toolbar-selected', String(index === args.selectedIndex));
      else await expect(buttons[index]).not.toHaveAttribute('role', 'tab');
      if (item.disabled) await expect(buttons[index]).toBeDisabled();
    }
  },
};

export const Playground = { args: { mode: 'actions', buttonType: 'icon', buttons: actionButtons }, tags: ['visual'] };
export const TextActions = { args: { mode: 'actions', buttonType: 'text', buttons: [{ icon: 'plus', label: 'New' }, { icon: 'location-crosshairs', label: 'Locate' }, { icon: '', label: 'Browse' }] }, tags: ['visual'] };
export const GroupedActions = {
  args: { leftButtons: [{ icon: 'chevron-left', label: 'Previous idea' }], rightButtons: [{ icon: 'xmark', label: 'Close idea' }] },
  tags: ['visual'],
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Previous idea' })).toBeVisible();
    await expect(within(canvasElement).getByRole('button', { name: 'Close idea' })).toBeVisible();
  },
};
export const GroupedActionsInteraction = {
  args: { leftButtons: [{ icon: 'chevron-left', label: 'Previous idea' }], rightButtons: [{ icon: 'xmark', label: 'Close idea' }] },
  tags: ['interaction'],
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Close idea' }));
    await expect(args.onButtonClick).toHaveBeenCalledTimes(1);
    await expect(args.onButtonClick).toHaveBeenLastCalledWith({ button: args.rightButtons[0], index: 0 });
  },
};
export const TabIcons = { args: { mode: 'tabs', buttonType: 'icon', selectedIndex: 0, buttons: tabButtons }, tags: ['visual'] };
export const TabLabels = { args: { mode: 'tabs', buttonType: 'text', selectedIndex: 1, buttons: tabButtons }, tags: ['visual'] };
export const TabsWithDisabledButton = { args: { mode: 'tabs', buttonType: 'text', selectedIndex: 0, buttons: [tabButtons[0], { ...tabButtons[1], disabled: true }, tabButtons[2]] }, tags: ['visual'] };
export const ActionInteraction = {
  args: { mode: 'actions', buttons: [{ icon: 'bookmark', label: 'Save' }] }, tags: ['interaction'],
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Save' });
    await userEvent.click(button);
    await expect(args.onButtonClick).toHaveBeenCalledTimes(1);
    await expect(args.onButtonClick).toHaveBeenLastCalledWith({ button: args.buttons[0], index: 0 });
    await expect(args.onSelectedIndexChange).not.toHaveBeenCalled();
  },
};
export const TabsInteraction = {
  args: { mode: 'tabs', buttonType: 'text', selectedIndex: 0, buttons: [tabButtons[0], { ...tabButtons[1], disabled: true }, tabButtons[2]] }, tags: ['interaction'],
  play: async ({ canvasElement, args }) => {
    const toolbar = within(canvasElement);
    const selected = toolbar.getByRole('tab', { name: 'Map' });
    const disabled = toolbar.getByRole('tab', { name: 'List' });
    const target = toolbar.getByRole('tab', { name: 'Saved' });
    await userEvent.click(disabled);
    await expect(disabled).toBeDisabled();
    await expect(selected).toHaveAttribute('data-toolbar-selected', 'true');
    await expect(args.onButtonClick).not.toHaveBeenCalled();
    await expect(args.onSelectedIndexChange).not.toHaveBeenCalled();
    await userEvent.click(target);
    await expect(target).toHaveAttribute('data-toolbar-selected', 'true');
    await expect(selected).toHaveAttribute('data-toolbar-selected', 'false');
    await expect(args.onButtonClick).toHaveBeenCalledTimes(1);
    await expect(args.onButtonClick).toHaveBeenLastCalledWith({ button: args.buttons[2], index: 2 });
    await expect(args.onSelectedIndexChange).toHaveBeenCalledTimes(1);
    await expect(args.onSelectedIndexChange).toHaveBeenLastCalledWith(2);
  },
};
