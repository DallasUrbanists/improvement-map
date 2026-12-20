import { nextTick, ref } from 'vue';

// The TV and remote have different layouts, but the same menu keyboard behavior.
export function usePresentationMenu() {
  const menuOpen = ref(false);
  const menuTrigger = ref(null);
  const menuPanel = ref(null);
  const items = () => [...(menuPanel.value?.querySelectorAll('[role="menuitem"]:enabled') || [])];

  function closeMenu() {
    menuOpen.value = false;
    nextTick(() => menuTrigger.value?.focus({ preventScroll: true }));
  }

  function toggleMenu() {
    if (menuOpen.value) return closeMenu();
    menuOpen.value = true;
    nextTick(() => items()[0]?.focus({ preventScroll: true }));
  }

  function onMenuKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeMenu();
      return;
    }
    const options = items();
    if (!options.length) return;
    const index = options.indexOf(event.target);
    const target = {
      ArrowDown: (index + 1) % options.length,
      ArrowUp: (index + options.length - 1) % options.length,
      Home: 0,
      End: options.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    options[target].focus();
  }

  function onMenuFocusOut(event) {
    if (event.relatedTarget && event.relatedTarget !== menuTrigger.value && !menuPanel.value?.contains(event.relatedTarget)) {
      menuOpen.value = false;
    }
  }

  return { menuOpen, menuTrigger, menuPanel, closeMenu, toggleMenu, onMenuKeydown, onMenuFocusOut };
}
