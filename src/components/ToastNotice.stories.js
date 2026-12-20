import { expect, within } from 'storybook/test';
import ToastNotice from './ToastNotice.vue';

export default {
  title: 'Components/Feedback/ToastNotice',
  component: ToastNotice,
  tags: ['visual'],
  play: async () => {
    const notice = within(document.body).getByRole('status');
    await expect(notice).toHaveAttribute('aria-live', 'polite');
    await expect(notice.textContent.trim()).not.toBe('');
  },
};

export const Processing = {
  render: () => ({
    components: { ToastNotice },
    template: `<div><ToastNotice class="map-ui"><span class="toast-story-content"><i class="fa-solid fa-spinner" aria-hidden="true"></i><span>Compressing and optimizing images…</span><button type="button" class="map-ui-button" aria-label="Dismiss notification"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></span></ToastNotice></div>`,
  }),
};

export const ErrorNotice = {
  render: () => ({
    components: { ToastNotice },
    template: `<div><ToastNotice class="map-ui"><span class="toast-story-content"><i class="fa-solid fa-microphone-slash" aria-hidden="true"></i><span>Microphone access is blocked.</span><button type="button" class="map-ui-button" aria-label="Dismiss notification"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></span></ToastNotice></div>`,
  }),
};
