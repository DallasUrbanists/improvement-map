<template>
  <Tray ref="detailTray" v-model:open="trayOpen" v-model:maximize="readingExpanded" :theme="isDark ? 'dark' : 'light'" :surface-level="2" panel-class="idea-tray" :handle-label="handleLabel" :busy="isLoading" :can-drag-close="true" :can-drag-open="true" :toggle-maximize-on-click="true" :medium-height="detailTrayMediumHeight" :max-height="detailTrayMaxHeight" label="Idea details" @scroll="workspace.saveViewState">
    <template #head><Toolbar class="detail-toolbar" :theme="isDark ? 'dark' : 'light'" :surface-level="2" :leftButtons="detailToolbarLeftButtons" :rightButtons="detailToolbarRightButtons" @button-click="handleToolbarAction" /></template>
    <template #default>

    <ContainedSection v-if="readingExpanded && idea" class="detail-reading-heading" :theme="isDark ? 'dark' : 'light'" :surface-level="2" :padded="true">
      <h1>{{ idea.content?.summary || idea.summary }}</h1>
    </ContainedSection>
    <BookmarkFeedback :notice="bookmarkNotice" :message="bookmarkMessage" />
    <ToastNotice v-if="copyLinkMessage" placement="bottom" class="map-ui detail-copy-notice">{{ copyLinkMessage }}</ToastNotice>
    <p v-if="navigationError" class="idea-notice" role="alert">{{ navigationError }}</p>

    <ContainedSection v-else-if="errorMessage" class="detail-error-section" :theme="isDark ? 'dark' : 'light'" :surface-level="2" :padded="true">
      <i class="fa-solid fa-triangle-exclamation detail-error-icon" aria-hidden="true"></i>
      <h2 class="detail-error-title">Idea unavailable</h2>
      <p class="detail-error-message" role="alert">{{ errorMessage }}</p>
      <ActionButton presentation="text" label="Retry" :theme="isDark ? 'dark' : 'light'" :surface-level="2" @click="loadIdea(route.params.id)" />
    </ContainedSection>

    <div v-if="idea" class="detail-body-sections" :class="{ 'detail-content-obscured': isLoading }">
      <div class="detail-body-sections">

        <ContainedSection class="detail-description detail-description--reading"
            :theme="isDark ? 'dark' : 'light'" :surface-level="2" :padded="true"
            :class="{ 'detail-description-revealing': isRevealingDetails }">
            <div class="detail-description-inner">
              <!-- Description Details -->
              <p>
                {{ fadingDetails.settled }}<span v-for="character in fadingDetails.leading" :key="character.index"
                  :style="{ opacity: character.opacity }">{{ character.text }}</span><span
                  class="detail-typewriter-pending" aria-hidden="true">{{ outgoingDetails.slice(displayedDetails.length)
                  }}</span>
              </p>
              <p class="detail-description-byline">{{ formattedDate }} · {{ idea.author?.name || 'Anonymous Contributor' }}</p>
              <p class="detail-pills">
                <PillText label="Photos" selectable variant="secondary" size="regular" :theme="isDark ? 'dark' : 'light'" :selected="activeDetailSection === 'photos'" :onclick="() => activeDetailSection = 'photos'" />
                <PillText label="Representatives" selectable variant="secondary" size="regular" :theme="isDark ? 'dark' : 'light'" :selected="activeDetailSection === 'representatives'" :onclick="() => activeDetailSection = 'representatives'" />
                <PillText label="Streetmix" selectable variant="secondary" size="regular" :theme="isDark ? 'dark' : 'light'" :selected="activeDetailSection === 'streetmix'" :onclick="() => activeDetailSection = 'streetmix'" />
                <PillText label="Recommended Actions" selectable variant="secondary" size="regular" :theme="isDark ? 'dark' : 'light'" :selected="activeDetailSection === 'actions'" :onclick="() => activeDetailSection = 'actions'" />
              </p>
              <div v-if="activeDetailSection === 'photos'" class="detail-photo-content">
                <p v-if="!photosList.length">No photos available.</p>
                <div v-else class="detail-photo-row">
                  <button v-for="(photo, index) in photosList" :key="photo.id || index" type="button" class="detail-photo-thumbnail"
                    :aria-label="`${failedPhotos.has(photo.src) ? 'Retry' : 'Open'} photo ${index + 1}${photo.caption ? ': ' + photo.caption : ''}`" @click="previewPhoto(index, $event.currentTarget)">
                    <span v-if="failedPhotos.has(photo.src)" class="detail-photo-error">Photo unavailable. Retry</span>
                    <img v-else :src="photo.src" alt="" @error="failedPhotos.add(photo.src)" />
                    <span v-if="photo.caption" class="detail-photo-caption">{{ photo.caption }}</span>
                  </button>
                </div>
              </div>
              <div v-else-if="activeDetailSection === 'representatives'" class="detail-context-content">
                <section class="representatives-section" :style="representativeColors">
                  <p v-if="representativeNotice" role="alert">{{ representativeNotice }}</p>
                  <p class="sr-only" role="status">{{ representativeMessage }}</p>
                  <p v-if="representativesLoading" role="status">Loading representatives…</p>
                  <div v-else-if="representativesError" role="alert"><p>{{ representativesError }}</p><button class="action-button" @click="loadRepresentatives">Retry</button></div>
                  <p v-else-if="representativesLoaded && !representatives.length">No representatives found.</p>
                  <article v-for="representative in prioritizedRepresentatives" :key="representative.id" class="context-card">
                    <div class="representative-row-copy">
                      <h3>{{ representative.name }}</h3>
                      <p v-if="representative.title" class="secondary-copy">{{ representative.title }}</p>
                      <p class="secondary-copy representative-jurisdiction">{{ [representative.boundary?.entityName, representative.boundary?.bodyName, representative.boundary?.districtName].filter(Boolean).join(' · ') || 'Jurisdiction unavailable' }}</p>
                    </div>
                    <div class="action-card-controls representative-contact-controls">
                      <ActionButton presentation="square-icon" icon="bookmark" layout="tight" :theme="isDark ? 'dark' : 'light'" :surface-level="2"
                        :label="`${isRepresentativeSaved(representative.id) ? 'Unsave' : 'Save'} representative: ${representative.name}`"
                        :is-active="isRepresentativeSaved(representative.id)" :aria-pressed="isRepresentativeSaved(representative.id)"
                        @click="toggleRepresentative(representative, idea.id)" />
                      <details v-if="getRepresentativeContactItems(representative).length" class="representative-contact-menu" @toggle="positionRepresentativeContactMenu" @keydown.esc="closeContactMenu">
                        <summary class="action-button" :aria-label="`Contact ${representative.name}`"><i class="fa-solid fa-address-card" aria-hidden="true"></i> Contact</summary>
                        <div class="representative-contact-options">
                          <a v-for="contact in getRepresentativeContactItems(representative)" :key="contact.href + contact.label" :href="contact.href" :target="contact.external ? '_blank' : undefined" :rel="contact.external ? 'noopener noreferrer' : undefined" class="action-button" :aria-label="`${contactLabel(contact)}: ${contact.label}`" :title="contact.label"><i :class="['fa-solid', contact.external ? 'fa-globe' : contact.type === 'email' ? 'fa-envelope' : 'fa-phone']" aria-hidden="true"></i><span>{{ contact.buttonLabel }}</span></a>
                        </div>
                      </details>
                    </div>
                    <p v-if="!getRepresentativeContactItems(representative).length" class="secondary-copy">Contact information unavailable</p>
                  </article>
                </section>
              </div>
              <StreetmixPanel v-else-if="activeDetailSection === 'streetmix' && String(idea.id) === String(route.params.id)" :key="idea.id" :idea="idea" :theme="isDark ? 'dark' : 'light'" :surface-level="2" :refresh-version="actionsRefreshVersion" @saved="updateStreetmixSummary" />
              <RecommendedActions v-else-if="activeDetailSection === 'actions'" :idea="idea" :theme="isDark ? 'dark' : 'light'" :surface-level="2" :refresh-version="actionsRefreshVersion" />
            </div>
          </ContainedSection>
        </div>

    </div>

    <!-- Image Lightbox Modal -->
    <Teleport to="body">
      <dialog ref="photoDialog" class="detail-photo-dialog" aria-label="Photo preview"
        @keydown.tab.prevent="photoDialog.querySelector('button').focus()" @cancel.prevent="dismissLightbox" @click="handlePhotoBackdropClick" @close="dismissLightbox">
        <div class="detail-photo-viewer">
          <button type="button" class="detail-photo-close" aria-label="Close photo preview" autofocus @click="dismissLightbox">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
          <img v-if="lightboxUrl" :src="lightboxUrl" alt="Idea photo" :aria-describedby="lightboxCaption ? 'detail-photo-full-caption' : undefined" @error="failedPhotos.add(lightboxUrl); dismissLightbox()" />
          <p v-if="lightboxCaption" id="detail-photo-full-caption" class="detail-photo-full-caption">{{ lightboxCaption }}</p>
        </div>
      </dialog>
    </Teleport>
    </template>
  </Tray>
</template>

<script setup>
import { ref, shallowRef, computed, watch, inject, onBeforeUnmount, onMounted, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Tray from '../components/Tray.vue';
import Toolbar from '../components/Toolbar.vue';
import ContainedSection from '../components/ContainedSection.vue';
import PillText from '../components/PillText.vue';
import ActionButton from '../components/ActionButton.vue';
import BookmarkFeedback from '../components/BookmarkFeedback.vue';
import ToastNotice from '../components/ToastNotice.vue';
import { surfaceColors } from '../design/surfaceColors';
import { textColors } from '../design/textColors';
import { representativeNotice, representativeMessage, isRepresentativeSaved, toggleRepresentative } from '../services/savedRepresentatives';
import { getSuggestionById, getSuggestionRepresentatives, getSuggestionBoundaries } from '../services/api';
import { bookmarkNotice, bookmarkMessage, isBookmarked, toggleBookmark } from '../services/bookmarks';
import RecommendedActions from '../components/RecommendedActions.vue';
import StreetmixPanel from '../components/StreetmixPanel.vue';
import { mapWorkspaceKey, detailMotionDuration } from '../services/mapWorkspace';
import { applySubmissionShareMetadata } from '../services/submissionShareMetadata';
import { isDark } from '../services/theme';

const route = useRoute();
const router = useRouter();
const workspace = inject(mapWorkspaceKey);
const actionsRefreshVersion = ref(0);
function updateStreetmixSummary(summary) { if (idea.value) idea.value.streetmix = summary; }

const detailTray = ref(null);
const trayOpen = ref(true);
const readingExpanded = ref(false);
const viewportHeight = ref(window.innerHeight);
const detailTrayMediumHeight = computed(() => Math.max(280, Math.min(520, viewportHeight.value * .58)));
const detailTrayMaxHeight = computed(() => viewportHeight.value - 80);
const detailToolbarLeftButtons = computed(() => [
  { id: 'previous', icon: 'chevron-left', label: 'Previous idea', disabled: isLoading.value || !workspace.detailNavigation.value.olderId },
  { id: 'next', icon: 'chevron-right', label: 'Next idea', disabled: isLoading.value || !workspace.detailNavigation.value.newerId },
]);
const detailToolbarRightButtons = computed(() => [
  { id: 'bookmark', icon: 'bookmark', label: isBookmarked(idea.value?.id) ? 'Remove bookmark' : 'Save idea', isActive: isBookmarked(idea.value?.id), disabled: isLoading.value || !idea.value },
  { id: 'copy', icon: 'link', label: 'Copy idea link', disabled: isLoading.value || !idea.value },
  { id: 'close', icon: 'xmark', label: 'Close idea' },
]);
function handleToolbarAction({ button }) {
  if (button.id === 'close') goBack();
  else if (button.id === 'previous') workspace.navigateDetail('older');
  else if (button.id === 'next') workspace.navigateDetail('newer');
  else if (button.id === 'bookmark' && idea.value) toggleBookmark(idea.value);
  else if (button.id === 'copy') copyIdeaLink();
}
watch(trayOpen, open => { if (!open) goBack(); });
watch(readingExpanded, expanded => setReadingProgress(expanded ? 1 : 0));
let readingProgress = 0;
function setReadingProgress(progress) {
  readingProgress = Math.max(0, Math.min(1, progress));
  workspace.setDetailReadingProgress(readingProgress);
}
onBeforeUnmount(() => setReadingProgress(0));
watch(() => route.params.id, () => { setReadingProgress(0); readingExpanded.value = false; });
function updateViewportHeight() { viewportHeight.value = window.innerHeight; }
onMounted(() => {
  window.addEventListener('resize', updateViewportHeight, { passive: true });
});
onBeforeUnmount(() => window.removeEventListener('resize', updateViewportHeight));

const idea = ref(null);
const activeDetailSection = ref('photos');
const isLoading = ref(true);
const handleLabel = computed(() => {
  if (!isLoading.value && detailTray.value?.maxAllowed === false) return 'Close details';
  return readingExpanded.value ? 'Show map' : 'Expand details';
});
const displayedDetails = ref('');
const erasingDetails = ref(false);
const outgoingDetails = ref('');
let cancelDetailsErase = null;
const isRevealingDetails = ref(false);
const detailsFadeWidth = 6;
const detailsCursor = ref(0);
const fadingDetails = computed(() => {
  if (!isRevealingDetails.value && !erasingDetails.value) return { settled: displayedDetails.value, leading: [] };
  const characters = Array.from(displayedDetails.value);
  const start = Math.max(0, Math.floor(detailsCursor.value - detailsFadeWidth));
  return {
    settled: characters.slice(0, start).join(''),
    leading: characters.slice(start).map((text, offset) => ({
      text,
      index: start + offset,
      opacity: Math.min(1, Math.max(0, (detailsCursor.value - start - offset) / detailsFadeWidth)),
    })),
  };
});
const restoringIdea = shallowRef(null);
let detailsRevealFrame = 0;
const errorMessage = ref('');
const navigationError = ref('');
const copyLinkMessage = ref('');
let copyLinkTimeout = 0;
const lightboxUrl = ref('');
const lightboxCaption = ref('');
const photoDialog = ref(null);
let photoTrigger = null;
watch(lightboxUrl, async url => {
  await nextTick();
  if (url && !photoDialog.value?.open) photoDialog.value?.showModal();
  else if (!url && photoDialog.value?.open) {
    photoDialog.value.close();
    if (photoTrigger?.isConnected) photoTrigger.focus({ preventScroll: true });
  }
});
function handlePhotoBackdropClick(event) {
  if (event.target !== photoDialog.value) return;
  const box = photoDialog.value.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dismissLightbox();
}
const representatives = ref([]);
const representativeColors = computed(() => {
  const theme = isDark.value ? 'dark' : 'light';
  return {
    '--representative-menu-background': surfaceColors[theme].neutral.level3,
    '--representative-muted': textColors.muted[theme].neutral.level2,
  };
});
const representativesLoading = ref(false);
const representativesLoaded = ref(false);
const representativesError = ref('');
let representativesRequestVersion = 0;
let ideaRequestVersion = 0;
const boundaries = ref([]);
function localPriority(boundary) {
  const text = [boundary?.entityName, boundary?.bodyName, boundary?.districtName].filter(Boolean).join(' ');
  return /neighborhood/i.test(text) ? 0 : /city|council/i.test(text) ? 1 : 2;
}
const prioritizedBoundaries = computed(() => [...boundaries.value].sort((a, b) => localPriority(a) - localPriority(b)));
const prioritizedRepresentatives = computed(() => [...representatives.value].sort((a, b) => localPriority(a.boundary) - localPriority(b.boundary)));
function contactLabel(contact) { return contact.href.startsWith('tel:') ? 'Call' : contact.href.startsWith('mailto:') ? 'Email' : 'Website'; }

function closeContactMenu(event) {
  const menu = event.currentTarget;
  if (!menu.open) return;
  event.preventDefault();
  menu.open = false;
  menu.querySelector('summary')?.focus();
}

function positionRepresentativeContactMenu(event) {
  const menu = event.currentTarget;
  if (!menu.open) {
    menu.classList.remove('opens-up');
    return;
  }
  requestAnimationFrame(() => {
    const options = menu.querySelector('.representative-contact-options');
    const trigger = menu.querySelector('summary');
    if (!menu.open || !menu.isConnected || !options || !trigger) return;
    const triggerRect = trigger.getBoundingClientRect();
    // The scrolling tray and description both clip the menu before the screen edge.
    const tray = menu.closest('.tray__body')?.getBoundingClientRect();
    const body = menu.closest('.detail-description-inner')?.getBoundingClientRect();
    const spaceBelow = Math.min(window.innerHeight, tray?.bottom ?? Infinity, body?.bottom ?? Infinity) - triggerRect.bottom - 8;
    const spaceAbove = triggerRect.top - Math.max(0, tray?.top ?? 0, body?.top ?? 0) - 8;
    const opensUp = spaceBelow < Math.min(options.scrollHeight, 240) && spaceAbove > spaceBelow;
    menu.classList.toggle('opens-up', opensUp);
    options.style.maxHeight = `${Math.max(64, Math.min(320, opensUp ? spaceAbove : spaceBelow))}px`;
  });
}
const boundariesLoading = ref(false);
const boundariesLoaded = ref(false);
const boundariesError = ref('');
let boundariesRequestVersion = 0;


const failedPhotos = ref(new Set());
const photosList = computed(() => {
  const photos = idea.value?.content?.photos || idea.value?.photos;
  if (!Array.isArray(photos)) return [];
  return photos.flatMap(photo => {
    const src = typeof photo === 'string' ? photo : photo?.dataUrl || photo?.url;
    return typeof src === 'string' && src.trim() ? [{ id: photo.id, src, caption: photo.caption || '' }] : [];
  });
});

watch([idea, () => route.fullPath], ([item], previous, onCleanup) => {
  if (!item) return;
  const pageUrl = new URL(router.resolve(route.fullPath).href, window.location.origin).href;
  onCleanup(applySubmissionShareMetadata(item, pageUrl));
}, { immediate: true });

const formattedDate = computed(() => {
  const dt = idea.value?.creationDate;
  if (!dt) return 'Recently';

  const date = new Date(dt);
  if (Number.isNaN(date.getTime())) return 'Recently';

  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).toLowerCase();
  }

  const options = {
    month: 'long',
    day: 'numeric',
    ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  };
  return date.toLocaleDateString(undefined, options);
});

function previewPhoto(index, trigger) {
  const photo = photosList.value[index];
  if (failedPhotos.value.delete(photo.src)) return;
  photoTrigger = trigger;
  lightboxCaption.value = photo.caption || '';
  lightboxUrl.value = photo.src;
}

function getRepresentativeContactItems(representative) {
  const items = [];
  const getValues = (values, key, type) => {
    if (!Array.isArray(values)) return;
    for (const item of values) {
      const value = typeof item === 'string' ? item : item?.[key];
      if (typeof value !== 'string' || !value.trim()) continue;
      const label = item?.label ? item.label + ': ' + value : value;
      items.push({
        label,
        value,
        buttonLabel: value,
        type,
        href: type === 'email' ? 'mailto:' + value : 'tel:' + value,
        external: false,
      });
    }
  };

  getValues(representative.emails, 'email', 'email');
  getValues(representative.phones, 'phone', 'phone');

  const website = representative.webpage_url;
  if (typeof website === 'string' && /^https?:\/\//i.test(website)) {
    items.push({ label: website, buttonLabel: truncateContactValue(website, 32), href: website, external: true });
  }

  return items;
}

function truncateContactValue(value, maxLength) {
  return value.length > maxLength ? value.slice(0, maxLength - 1) + '…' : value;
}

async function loadBoundaries() {
  const id = idea.value?.id;
  if (!id || boundariesLoading.value || boundariesLoaded.value) return;

  const requestVersion = ++boundariesRequestVersion;
  boundariesLoading.value = true;
  boundariesError.value = '';

  try {
    const result = await getSuggestionBoundaries(id);
    if (requestVersion === boundariesRequestVersion) {
      boundaries.value = result;
      boundariesLoaded.value = true;
    }
  } catch (error) {
    if (requestVersion === boundariesRequestVersion) {
      boundariesError.value = error.message || 'Unable to load boundaries.';
    }
  } finally {
    if (requestVersion === boundariesRequestVersion) {
      boundariesLoading.value = false;
    }
  }
}

async function loadRepresentatives() {
  const id = idea.value?.id;
  if (!id || representativesLoading.value || representativesLoaded.value) return;

  const requestVersion = ++representativesRequestVersion;
  representativesLoading.value = true;
  representativesError.value = '';

  try {
    const result = await getSuggestionRepresentatives(id);
    if (requestVersion === representativesRequestVersion) {
      representatives.value = result.filter(person => person?.id != null).map(person => ({
        ...person, name: typeof person.name === 'string' && person.name.trim() ? person.name : 'Name unavailable',
      }));
      representativesLoaded.value = true;
    }
  } catch (error) {
    if (requestVersion === representativesRequestVersion) {
      representativesError.value = error.message || 'Unable to load representatives.';
    }
  } finally {
    if (requestVersion === representativesRequestVersion) {
      representativesLoading.value = false;
    }
  }
}

function goBack() { workspace.closeTray(); }
async function copyIdeaLink() {
  if (!idea.value) return;
  const version = ideaRequestVersion;
  clearTimeout(copyLinkTimeout);
  try {
    await navigator.clipboard.writeText(window.location.href);
    if (version !== ideaRequestVersion) return;
    copyLinkMessage.value = 'Link copied!';
  } catch {
    if (version !== ideaRequestVersion) return;
    copyLinkMessage.value = 'Could not copy link. Copy it from your browser’s address bar.';
  }
  copyLinkTimeout = setTimeout(() => { copyLinkMessage.value = ''; }, 4500);
}
const dismissLightbox = () => {
  if (!lightboxUrl.value) return false;
  lightboxUrl.value = '';
  return true;
};
workspace.dismissDetail = dismissLightbox;
onBeforeUnmount(() => {
  ideaRequestVersion++;
  representativesRequestVersion++;
  clearTimeout(copyLinkTimeout);
  if (detailsRevealFrame) cancelAnimationFrame(detailsRevealFrame);
  if (workspace.dismissDetail === dismissLightbox) workspace.dismissDetail = null;
  workspace.cancelDetailTransition();
  workspace.setDetailLocation(null);
  workspace.setDetailLoading(false);
});
function setDetailMetadata(item) {
  workspace.setDetailLocation(
    item?.location || null,
    item?.content?.summary || item?.summary || '',
    item?.id || route.params.id,
    item?.creationDate || '',
    item?.emoji,
  );
}
function eraseDetails() {
  cancelDetailsErase?.();
  if (detailsRevealFrame) cancelAnimationFrame(detailsRevealFrame);
  outgoingDetails.value = displayedDetails.value;
  detailsCursor.value = Array.from(outgoingDetails.value).length + detailsFadeWidth;
  erasingDetails.value = true;
  isRevealingDetails.value = false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    displayedDetails.value = '';
    return Promise.resolve();
  }
  const characters = Array.from(outgoingDetails.value);
  return new Promise(resolve => {
    let frame = 0;
    const finish = () => { cancelAnimationFrame(frame); cancelDetailsErase = null; resolve(); };
    cancelDetailsErase = finish;
    const started = performance.now();
    const tick = now => {
      const progress = Math.min(1, (now - started) / 400);
      detailsCursor.value = (characters.length + detailsFadeWidth) * (1 - progress);
      displayedDetails.value = characters.slice(0, Math.ceil(detailsCursor.value)).join('');
      if (progress < 1) frame = requestAnimationFrame(tick);
      else finish();
    };
    frame = requestAnimationFrame(tick);
  });
}
onBeforeUnmount(() => cancelDetailsErase?.());
let trayHeightAnimation = null;
onBeforeUnmount(() => trayHeightAnimation?.cancel());
async function prepareDetails(item) {
  trayHeightAnimation?.cancel();
  const tray = detailTray.value?.element;
  const shell = detailTray.value?.shell;
  const previousHeight = shell?.getBoundingClientRect().height;
  const previousTransform = shell ? getComputedStyle(shell).transform : 'none';
  // Reserve the incoming description's complete layout before framing the map.
  // The invisible suffix keeps that layout stable throughout the text reveal.
  outgoingDetails.value = item?.content?.details || 'No detailed description provided.';
  displayedDetails.value = '';
  erasingDetails.value = false;
  isRevealingDetails.value = false;
  await nextTick();
  workspace.fitDetailText();
  // Flush the tray's queued measurement before calculating the camera target.
  // Disable its CSS transition while reading the settled geometry; the shell
  // and map then use one shared animation timeline below.
  if (shell) shell.style.transition = 'none';
  detailTray.value?.measureContentNow();
  await nextTick();
  const bounds = tray?.isConnected ? tray.getBoundingClientRect() : null;
  const layout = { trayTop: bounds?.top, finished: Promise.resolve() };
  const restoreTransition = () => { if (shell) shell.style.removeProperty('transition'); };
  if (!bounds || !shell || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    restoreTransition();
    return layout;
  }
  const height = bounds.height;
  const transform = getComputedStyle(shell).transform;
  if (Math.abs(height - previousHeight) < .5 && transform === previousTransform) {
    restoreTransition();
    return layout;
  }
  const animation = shell.animate(
    [{ height: `${previousHeight}px`, transform: previousTransform }, { height: `${height}px`, transform }],
    { duration: detailMotionDuration, easing: 'cubic-bezier(.65, 0, .35, 1)' },
  );
  trayHeightAnimation = animation;
  // WebKit can leave currentTime at zero for the whole transition, then
  // jump to the end. Only advance a stalled timeline. The map still reads
  // this same animation's eased progress on each frame.
  const started = performance.now();
  let stalled = false;
  function advanceIfStalled(now) {
    if (trayHeightAnimation !== animation || animation.playState !== 'running') return;
    if (!stalled && animation.currentTime > 0) return;
    const elapsed = now - started;
    if (elapsed >= 50) {
      stalled = true;
      if (elapsed >= detailMotionDuration) return animation.finish();
      animation.currentTime = elapsed;
    }
    requestAnimationFrame(advanceIfStalled);
  }
  requestAnimationFrame(advanceIfStalled);
  layout.animation = animation;
  layout.finished = animation.finished.catch(() => {}).then(() => {
    restoreTransition();
    if (trayHeightAnimation === animation) trayHeightAnimation = null;
  });
  return layout;
}
function revealDetails(item) {
  cancelDetailsErase?.();
  erasingDetails.value = false;
  if (detailsRevealFrame) cancelAnimationFrame(detailsRevealFrame);
  const text = item?.content?.details || 'No detailed description provided.';
  displayedDetails.value = '';
  detailsCursor.value = 0;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion || !text.length) {
    displayedDetails.value = text;
    isRevealingDetails.value = false;
    return;
  }
  isRevealingDetails.value = true;
  const characters = Array.from(text);
  const started = performance.now();
  const reveal = now => {
    const progress = Math.min(1, (now - started) / 1000);
    detailsCursor.value = (characters.length + detailsFadeWidth) * progress;
    displayedDetails.value = characters.slice(0, Math.ceil(detailsCursor.value)).join('');
    if (progress >= 1) {
      displayedDetails.value = text;
      isRevealingDetails.value = false;
      detailsRevealFrame = 0;
    } else detailsRevealFrame = requestAnimationFrame(reveal);
  };
  detailsRevealFrame = requestAnimationFrame(reveal);
}
async function loadIdea(id) {
  actionsRefreshVersion.value++;
  const requestVersion = ++ideaRequestVersion;
  navigationError.value = '';
  copyLinkMessage.value = '';
  clearTimeout(copyLinkTimeout);
  const previousItem = idea.value;
  if (restoringIdea.value && String(restoringIdea.value.id) === String(id)) {
    const restored = restoringIdea.value;
    restoringIdea.value = null;
    navigationError.value = 'That idea could not be loaded. Showing the previous idea.';
    workspace.setDetailLoading(true);
    idea.value = restored;
    setDetailMetadata(restored);
    const layout = await prepareDetails(restored);
    if (requestVersion !== ideaRequestVersion) return;
    await finishDetailLayout(restored, layout);
    if (requestVersion === ideaRequestVersion) {
      isLoading.value = false;
      workspace.setDetailLoading(false);
      revealDetails(restored);
    }
    return;
  }
  const outgoingTextFinished = previousItem
    ? Promise.all([eraseDetails(), workspace.eraseDetailText()])
    : Promise.resolve();
  workspace.setDetailLoading(true);
  isLoading.value = true;
  workspace.setDetailMarkerTarget(id);
  if (detailsRevealFrame) cancelAnimationFrame(detailsRevealFrame);
  isRevealingDetails.value = false;
  representativesRequestVersion++;
  boundariesRequestVersion++;
  errorMessage.value = '';
  lightboxUrl.value = '';
  representatives.value = [];
  representativesLoading.value = false;
  representativesLoaded.value = false;
  representativesError.value = '';
  boundaries.value = [];
  boundariesLoading.value = false;
  boundariesLoaded.value = false;
  boundariesError.value = '';


  // On a direct marker click the detail tray is created by this route change.
  // Wait for it to enter the DOM before calculating the map's upper-half
  // target offset; chevron navigation already has the tray mounted.
  await nextTick();
  if (requestVersion !== ideaRequestVersion) return;

  if (!id) {
    errorMessage.value = 'Invalid idea link';
    isLoading.value = false;
    workspace.setDetailLoading(false);
    return;
  }

  try {
    const item = await getSuggestionById(id);
    if (requestVersion !== ideaRequestVersion) return;
    await outgoingTextFinished;
    if (requestVersion !== ideaRequestVersion) return;
    dismissLightbox();
    failedPhotos.value.clear();
    idea.value = item;
    workspace.rememberIdea(item);
    setDetailMetadata(item);
    const layout = await prepareDetails(item);
    if (requestVersion !== ideaRequestVersion) return;
    await finishDetailLayout(item, layout);
    if (requestVersion === ideaRequestVersion) {
      isLoading.value = false;
      workspace.setDetailLoading(false);
      revealDetails(item);
    }
  } catch (err) {
    if (requestVersion === ideaRequestVersion) {
      console.error('Failed to load idea details:', err);
      await outgoingTextFinished;
      if (requestVersion !== ideaRequestVersion) return;
      if (previousItem && String(previousItem.id) !== String(id)) {
        restoringIdea.value = previousItem;
        await router.replace(`/suggestion/${encodeURIComponent(previousItem.id)}`);
      } else {
        errorMessage.value = 'This idea could not be loaded. It may be unavailable, or your connection may be interrupted.';
        isLoading.value = false;
        workspace.setDetailLoading(false);
      }
    }
  }
}
// Camera errors must not prevent a successfully downloaded idea from rendering.
async function finishDetailLayout(item, layout) {
  try {
    await workspace.transitionToDetailLocation(item.location, layout.trayTop, layout.animation);
  } catch (error) {
    console.warn('Could not center the map on the idea.', error);
  }
  await layout.finished;
}
watch(() => route.params.id, loadIdea, { immediate: true });

watch([activeDetailSection, () => idea.value?.id, isLoading], ([section, id, loading]) => {
  if (section === 'representatives' && !loading && String(id) === String(route.params.id)) {
    loadRepresentatives();
  }
}, { immediate: true });
</script>
<style>
.detail-pills :first-child {
  margin-left: 0;
}
.detail-copy-notice { pointer-events: none; }
.detail-photo-error {
  display: grid;
  place-items: center;
  height: 108px;
  padding: 8px;
  border: 1px solid var(--map-control-border);
  border-radius: 4px;
  text-align: center;
}
.idea-tray .representatives-section .context-card {
  flex-wrap: wrap;
  overflow-wrap: anywhere;
}
.idea-tray .representative-row-copy { flex: 1 1 150px; }
.idea-tray .representative-contact-controls { max-width: 100%; margin-inline-start: auto; }
.idea-tray .representative-contact-options .action-button span {
  white-space: normal;
  text-align: left;
}
</style>
