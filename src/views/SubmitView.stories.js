import { expect, userEvent, within } from 'storybook/test';
import App from '../App.vue';
import SubmitView from './SubmitView.vue';
import { appScreenRender } from '../../stories/support/appScreen.js';
import { saveWizardDraft } from '../../stories/support/storage.js';
import { configureApiScenario } from '../../stories/support/api.js';
import { googleMapsAuthError } from '../services/googleMaps.js';

export default {
  title: 'Screens/Create Idea',
  component: SubmitView,
  parameters: {
    layout: 'fullscreen',
    docs: { story: { inline: false, height: 568 }, description: { component: 'Draft. Production submission view and App shell with an isolated in-memory draft. Fixture steps are saved before the route mounts so the normal refresh-recovery path reads them. Outcome previews submit once through the production control with isolated fixtures; their play functions only verify the settled state.' } },
  },
};

const draft = step => ({
  step,
  summary: 'Safer crossing at Elm Street',
  details: 'Improve visibility and provide a safer crossing for people walking to the bus stop.',
  location: { latitude: 32.78, longitude: -96.8, address: 'Elm Street, Dallas, TX', description: '' },
  photos: [],
  author: { name: 'Morgan Lee', email: 'morgan@example.test' },
});

function submitScreen(step, configure = () => {}, prepare) {
  return appScreenRender({
    App,
    routes: [{ path: '/submit', name: 'Submit', component: SubmitView }],
    to: { name: 'Submit' },
    configure: () => { saveWizardDraft(draft(step)); configureApiScenario({ state: 'success' }); configure(); },
    prepare,
  });
}

function stepStory(step, title) {
  return {
    name: title,
    render: submitScreen(step),
    play: async ({ canvasElement }) => {
      if (step === 1) await expect(within(canvasElement).findByTestId('submit-map-frame')).resolves.toBeTruthy();
      else if (step === 2) await expect(within(canvasElement.ownerDocument.body).findByRole('dialog', { name: title, exact: true })).resolves.toBeTruthy();
      else await expect(within(canvasElement).findByRole('region', { name: title, exact: true })).resolves.toBeTruthy();
    },
  };
}

export const Locate = { ...stepStory(1, 'Locate'), tags: ['screen', 'visual'] };
export const LocateWithoutMap = {
  name: 'Locate without a map', tags: ['screen', 'interaction'],
  beforeEach: () => {
    const previous = googleMapsAuthError.value;
    return () => { googleMapsAuthError.value = previous; };
  },
  render: submitScreen(1, () => {
    saveWizardDraft({ ...draft(1), location: { latitude: null, longitude: null, address: '' } });
    googleMapsAuthError.value = 'The map is unavailable.';
  }),
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const picker = within(await body.findByRole('dialog', { name: 'Set your location' }));
    const field = picker.getByRole('textbox', { name: 'Latitude, longitude' });
    const apply = picker.getByRole('button', { name: 'Set pin and continue' });
    await expect(apply).toBeDisabled();
    await userEvent.type(field, '32.78, -96.8');
    await expect(apply).toBeEnabled();
    await userEvent.click(apply);
    await expect(body.findByRole('dialog', { name: 'Attach photos' })).resolves.toBeTruthy();
  },
};
export const AttachPhotos = { ...stepStory(2, 'Attach photos'), tags: ['screen', 'visual'] };
export const Describe = { ...stepStory(3, 'Describe your idea'), tags: ['screen', 'visual'] };
export const Review = { ...stepStory(4, 'Review submission'), tags: ['screen', 'visual'] };

export const ReviewValidation = {
  name: 'Review validation', tags: ['screen', 'interaction'], render: submitScreen(4),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.clear(await canvas.findByLabelText(/Your display name/));
    await userEvent.clear(canvas.getByLabelText(/Your email/));
    await userEvent.type(canvas.getByLabelText(/Your email/), 'invalid');
    await userEvent.click(canvas.getByRole('button', { name: 'Submit', exact: true }));
    await expect(canvas.getByText('Author name is required.')).toBeVisible();
    await expect(canvas.getByText('Please enter a valid email address.')).toBeVisible();
    await expect(canvas.getByLabelText(/Your display name/)).toHaveFocus();
    await expect(canvas.getByLabelText(/Your display name/)).toHaveAccessibleDescription('Author name is required.');
    await expect(canvas.getByLabelText(/Your email/)).toHaveAttribute('aria-invalid', 'true');
  },
};

export const SubmissionPending = {
  name: 'Submission pending', tags: ['screen', 'interaction'], render: submitScreen(4),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const submit = await canvas.findByRole('button', { name: 'Submit', exact: true });
    configureApiScenario({ state: 'pending' });
    await userEvent.click(submit);
    await expect(within(document.body).findByRole('heading', { name: 'Submitting Your Idea...' })).resolves.toBeVisible();
    await expect(within(document.body).getByRole('progressbar', { name: 'Submission progress' })).toBeVisible();
  },
};

export const SubmissionFailureAndRetry = {
  name: 'Submission failure and retry', tags: ['screen', 'interaction'], render: submitScreen(4),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), page = within(document.body);
    const submit = await canvas.findByRole('button', { name: 'Submit', exact: true });
    configureApiScenario({ failWrites: true });
    await userEvent.click(submit);
    await expect(page.findByRole('heading', { name: 'Submission Failed' }, { timeout: 10000 })).resolves.toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Submission Failed' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit details' })).toHaveFocus();
    configureApiScenario({ failWrites: false });
    await userEvent.click(page.getByRole('button', { name: 'Retry submission' }));
    await expect(page.findByRole('heading', { name: 'Submission complete!' }, { timeout: 10000 })).resolves.toBeVisible();
    await expect(page.getByRole('button', { name: 'View idea' })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'View idea' })).toHaveFocus();
  },
};

function submissionPreview(state) {
  return submitScreen(4, () => {}, {
    findControl: root => [...root.querySelectorAll('[data-testid="step-four-navigation"] button')]
      .find(button => button.textContent.trim() === 'Submit'),
    activate: button => {
      if (state === 'pending') configureApiScenario({ pendingSubmission: true });
      if (state === 'failure') configureApiScenario({ failWrites: true });
      button.click();
    },
  });
}
export const SubmissionPendingPreview = {
  name: 'Submission pending preview', tags: ['screen', 'visual'], render: submissionPreview('pending'),
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await expect(page.findByRole('heading', { name: 'Submitting Your Idea...' }, { timeout: 15000 })).resolves.toBeVisible();
    await expect(page.getByRole('progressbar', { name: 'Submission progress' })).toHaveAttribute('value', '85', { timeout: 15000 });
    await expect(page.getByText('Submitting suggestion...')).toBeVisible();
  },
};
export const SubmissionFailurePreview = {
  name: 'Submission failure preview', tags: ['screen', 'visual'], render: submissionPreview('failure'),
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await expect(page.findByRole('heading', { name: 'Submission Failed' }, { timeout: 15000 })).resolves.toBeVisible();
    await expect(page.getByRole('button', { name: 'Retry submission' })).toBeEnabled();
  },
};
export const SubmissionSuccessPreview = {
  name: 'Submission success preview', tags: ['screen', 'visual'], render: submissionPreview('success'),
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await expect(page.findByRole('heading', { name: 'Submission complete!' }, { timeout: 15000 })).resolves.toBeVisible();
    await expect(page.getByRole('button', { name: 'View idea' })).toBeEnabled();
  },
};
