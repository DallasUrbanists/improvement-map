<template>
  <div class="submission-view">
    <Teleport to="body" :disabled="draft.step !== 2">
    <Transition :name="stepTransition" appear @before-leave="freezeLeavingStep">
    <component ref="submissionStage" :surface-level="2" :is="draft.step === 1 ? 'div' : draft.step === 2 ? FloatingModal : MapTray" :key="draft.step" class="submission-stage"
      :class="{ 'submission-content-tray': draft.step === 3 || draft.step === 4, 'submission-photo-modal': draft.step === 2 }"
      v-bind="draft.step === 2 ? { open: photoModalOpen, label: currentStepTitle, formFactor: 'tall', position: 'center', blocking: true, theme: isDark ? 'dark' : 'light', footerButtons: photoFooterButtons } : draft.step > 1 ? { title: currentStepTitle, scrollable: false, animate: false } : {}" @close="workspace.closeTray">
    <template v-if="draft.step === 3" #header>
      <h1>{{ currentStepTitle }}</h1>
      <div class="description-feedback" aria-live="polite">
        <p v-if="isGrammarLoading" role="status">Fixing grammar and spelling…</p>
        <p v-if="speechActive" role="status">
          {{ recordingState === 'starting' ? (hasStartedRecording ? 'Resuming recording… Please wait.' : 'Starting microphone… Allow access if prompted, or cancel.') : (recordingState === 'stopping' ? 'Finishing transcription…' : 'Listening…') }}
        </p>
        <p v-if="grammarError" class="description-error" role="alert">{{ grammarError }}</p>
        <p v-if="clarityError" class="description-error" role="alert">{{ clarityError }}</p>
        <p v-if="errors.details" class="description-error" role="alert">{{ errors.details }}</p>
      </div>
    </template>

    <!-- ================= STEP 3: DESCRIBE ================= -->
    <div v-if="draft.step === 3" class="submission-step submission-step--column">
        <p v-if="draftNotice" class="submission-hint" role="status">{{ draftNotice }}</p>
        <textarea
          id="input-details"
          ref="detailsInput"
          v-model="draft.details"
          @input="onDetailsInput"
          :disabled="isGrammarLoading || isClarityLoading"
          :readonly="speechActive"
          rows="2"
          aria-label="Describe your idea"
          :aria-describedby="!hasEnoughDetailsWords ? 'details-requirement' : undefined"
          placeholder="Start writing your idea here..."
          class="description-textarea"
          required
        ></textarea>
      <footer class="description-footer">
        <p v-if="!hasEnoughDetailsWords" id="details-requirement" class="submission-hint">Write at least three words to continue.</p>
        <div class="description-text-toolbar">
          <div class="description-record-control">
            <div v-if="speechError && !isMicrophoneAccessBlocked" class="map-ui description-speech-tooltip" role="status">
              <span>{{ speechError }}</span>
              <button type="button" class="map-ui-button" aria-label="Dismiss speech error" @click="speechError = ''">
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
            </div>
          <button
            ref="recordButton"
            type="button"
            @click="toggleSpeechRecognition"
            :aria-pressed="speechActive"
            :aria-busy="recordingState === 'starting' || recordingState === 'stopping'"
            :disabled="recordingState === 'stopping' || isGrammarLoading || isClarityLoading"
            class="map-ui-button"
            :class="{ 'is-recording': isRecording }"
          >
            <i class="submission-inline-icon" :class="recordingState === 'starting' || recordingState === 'stopping' ? 'fa-solid fa-spinner fa-spin' : (isRecording ? 'fa-solid fa-stop' : 'fa-solid fa-microphone')" aria-hidden="true"></i>
            {{ recordingState === 'starting' ? (hasStartedRecording ? 'Please wait' : 'Cancel recording') : (recordingState === 'stopping' ? 'Stopping…' : (isRecording ? 'Stop recording' : (showAutoImprove ? 'Record' : 'Record speech to text'))) }}
          </button>
          </div>
          <div v-if="showAutoImprove" class="description-improve-control">
            <button
              id="auto-improve-trigger"
              ref="autoImproveButton"
              type="button"
              @click="toggleAutoImproveMenu"
              @keydown.down.prevent="openAutoImproveMenu(0)"
              @keydown.up.prevent="openAutoImproveMenu(1)"
              :aria-expanded="isAutoImproveOpen"
              aria-haspopup="menu"
              :aria-controls="isAutoImproveOpen ? 'auto-improve-menu' : undefined"
              :disabled="isGrammarLoading || isClarityLoading"
              class="map-ui-button description-auto-improve-trigger"
            >
              <i class="fa-solid fa-wand-magic-sparkles submission-inline-icon" aria-hidden="true"></i>
              Auto improve
              <i class="fa-solid fa-chevron-down submission-inline-icon submission-inline-icon--small" aria-hidden="true"></i>
            </button>
            <AnchoredPopover
              v-model:opened="isAutoImproveOpen"
              :anchor="autoImproveButton"
              class="map-ui map-menu-popover description-improve-menu"
            >
            <div
              id="auto-improve-menu"
              ref="autoImproveMenu"
              role="menu"
              aria-labelledby="auto-improve-trigger"
              @keydown.down.prevent="moveAutoImproveFocus(1)"
              @keydown.up.prevent="moveAutoImproveFocus(-1)"
              @keydown.home.prevent="openAutoImproveMenu(0)"
              @keydown.end.prevent="openAutoImproveMenu(1)"
              @keydown.tab="isAutoImproveOpen = false"
              class="description-improve-menu__content"
            >
              <button type="button" role="menuitem" @click="handleFixGrammarAndSpelling" class="map-ui-button description-improve-menu__item">
                Fix grammar and spelling
              </button>
              <button type="button" role="menuitem" @click="handleImproveClarity" class="map-ui-button description-improve-menu__item">
                Improve clarity and structure
              </button>
            </div>
            </AnchoredPopover>
          </div>
        </div>

      <div ref="stepThreeNextContainer" data-testid="step-three-navigation" class="submission-navigation">
        <div class="submission-button-row" role="group" aria-label="Description step navigation">
                  <button type="button" class="map-ui-button" @click="prevStep">
            <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
            Back
          </button>
          <button
            type="button"
            :disabled="!hasEnoughDetailsWords || isGrammarLoading || isClarityLoading"
            class="map-ui-button is-primary"
            @click="validateAndNextStep3"
          >
            Next
            <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
          </button>
        </div>
      </div>
      </footer>

      <ToastNotice
        v-if="isMicrophoneAccessBlocked && !isMicrophoneToastDismissed"
        data-testid="microphone-error-toast"
        :style="{ touchAction: 'none' }"
        @pointerdown="startToastSwipe"
        @pointerup="dismissToastOnSwipe($event, 'microphone')"
        @pointercancel="cancelToastSwipe"
      >
        <div class="submission-toast-content">
          <i class="fa-solid fa-microphone-slash submission-error-icon" aria-hidden="true"></i>
          <span>{{ speechError }}</span>
          <button type="button" class="submission-toast-dismiss" aria-label="Dismiss notification" @click="isMicrophoneToastDismissed = true">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>
      </ToastNotice>
    </div>

    <!-- ================= STEP 1: LOCATE ================= -->
    <div v-if="draft.step === 1" class="submission-step submission-step--locate">
      <div ref="submitMapFrame" data-testid="submit-map-frame" class="submission-map-frame">
      </div>

      <!-- Describe Location Modal Dialog -->
      <Teleport to="body"><div
        v-if="isDescModalOpen"
        class="submission-modal-backdrop description-location-backdrop"
        @click.self="discardDescModal"
      >
        <div class="description-location-card">
          <div class="description-location-card__header">
            <h3>
              <i class="fa-solid fa-comment-dots" aria-hidden="true"></i>
              Describe Location
            </h3>
            <button
              type="button"
              @click="discardDescModal"
              class="description-location-card__close"
              aria-label="Close"
            >
              <i class="fa-solid fa-xmark description-location-card__close-icon" aria-hidden="true"></i>
            </button>
          </div>

          <p class="description-location-card__hint">
            Add landmarks, intersection details, or specific physical cues (e.g., "Northwest corner in front of the bakery").
          </p>

          <textarea
            v-model="tempDescription"
            rows="3"
            placeholder="e.g., Along Elm St between Harwood and St Paul, opposite Pegasus Plaza..."
            class="description-location-card__input"
            autofocus
          ></textarea>

          <div class="description-location-card__actions">
            <button
              type="button"
              @click="discardDescModal"
              class="action-button action-button--outline description-modal-button"
            >
              Discard
            </button>
            <button
              type="button"
              @click="saveDescModal"
              class="action-button description-modal-button description-modal-button--primary"
            >
              Okay
            </button>
          </div>
        </div>
      </div></Teleport>
    </div>

    <!-- ================= STEP 2: PHOTO ================= -->
    <div v-if="draft.step === 2" class="submission-step submission-step--column">
      <div class="submission-photo-body" :class="{ 'is-empty': !draft.photos?.length }">
        <p v-if="draftNotice" class="submission-hint" role="status">{{ draftNotice }}</p>
        <div v-if="photoError" class="submission-photo-error" role="alert">
          <div class="submission-photo-error__copy">
            <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
            <span>{{ photoError }}</span>
          </div>
          <button type="button" @click="photoError = ''" class="submission-photo-error__dismiss" aria-label="Dismiss photo error">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>

        <PhotoSlider
          v-if="draft.photos?.length"
          ref="photoSlider"
          v-model:active-index="activePhotoIndex"
          :photos="draft.photos"
          editable
          edge-to-edge
          fill-available
          @remove="removePhoto"
          @caption-change="updatePhotoCaption"
        />
        <p v-else class="submission-muted-copy">
          Photos are optional. Add images to show the location or conditions.
        </p>
        <div data-testid="photo-action-segment" class="submission-photo-actions submission-button-row" role="group" aria-label="Add photos">
          <div v-if="showPhotoLimitTooltip" class="map-ui photo-limit-tooltip" role="status">
            <span>Max 4 photos reached</span>
            <button type="button" class="map-ui-button" aria-label="Dismiss photo limit" @click="showPhotoLimitTooltip = false"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
          </div>
          <button
            type="button"
            :disabled="isProcessingPhotos"
            :aria-disabled="(draft.photos || []).length >= 4"
            class="map-ui-button"
            @click="openFilePicker"
          >
            <i class="fa-solid fa-cloud-arrow-up" aria-hidden="true"></i>
            Upload photos
          </button>
          <button
            type="button"
            :disabled="isProcessingPhotos"
            :aria-disabled="(draft.photos || []).length >= 4"
            class="map-ui-button"
            @click="openCameraPicker"
          >
            <i class="fa-solid fa-camera" aria-hidden="true"></i>
            Take photo
          </button>
        </div>

        <input
          ref="fileInput"
          type="file"
          accept="image/*,.svg"
          multiple
          hidden
          aria-label="Upload photos"
          :disabled="(draft.photos || []).length >= 4 || isProcessingPhotos"
          @change="handleFilesSelected"
        />
        <input
          ref="cameraInput"
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          aria-label="Take a photo"
          :disabled="(draft.photos || []).length >= 4 || isProcessingPhotos"
          @change="handleFilesSelected"
        />

      </div>

    </div>

    <ToastNotice
      v-if="isProcessingPhotos && !isPhotoToastDismissed"
      data-testid="photo-processing-toast"
      :style="{ touchAction: 'none' }"
      @pointerdown="startToastSwipe"
      @pointerup="dismissToastOnSwipe($event, 'photo')"
      @pointercancel="cancelToastSwipe"
    >
      <div class="submission-toast-content">
        <LoadingIndicator size="small" />
        <span>Compressing & optimizing image(s)...</span>
        <button type="button" class="submission-toast-dismiss" aria-label="Dismiss notification" @click="isPhotoToastDismissed = true">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>
    </ToastNotice>

    <!-- ================= STEP 4: REVIEW & SUBMIT ================= -->
    <div v-if="draft.step === 4" class="submission-step submission-step--column review-stage">
      <div class="review-body">
      <p v-if="draftNotice" class="submission-hint" role="status">{{ draftNotice }}</p>
      <section class="review-body-section review-description-section" aria-label="Description">
        <button type="button" class="map-ui-button review-description-edit" aria-label="Edit description" @click="goToStep(3)"><i class="fa-solid fa-pen-to-square" aria-hidden="true"></i> Edit</button>
        <div class="review-description-scroll" tabindex="0">
        <p class="review-description-copy">{{ draft.details }}</p>
        </div>
      </section>

      <!-- Review Section: Photos -->
      <section class="review-body-section review-photos-section" aria-label="Photos">
          <h2 class="review-photos-heading">
            <i class="fa-solid fa-camera" aria-hidden="true"></i>
            Photos ({{ (draft.photos || []).length }})
          </h2>
          <button
            type="button"
            @click="goToStep(2)"
            aria-label="Edit photos"
            class="map-ui-button review-photos-edit"
          >
            <i class="fa-solid fa-pen-to-square submission-inline-icon" aria-hidden="true"></i>
            Edit
          </button>

        <div v-if="draft.photos?.length" class="review-photo-row">
          <button v-for="(photo, index) in draft.photos" :key="photo.id || index" type="button" class="review-photo-thumbnail" :aria-label="`Open photo ${index + 1}${photo.caption ? ': ' + photo.caption : ''}`" @click="openPhotoLightbox(index, $event.currentTarget)">
            <img :src="photo.dataUrl || photo.url" :alt="photo.caption || `Photo ${index + 1}`" />
            <span v-if="photo.caption" class="review-photo-caption">{{ photo.caption }}</span>
          </button>
        </div>
        <p v-else class="review-empty-copy">No photos attached.</p>
      </section>

      <Teleport to="body"><dialog
        v-if="isPhotoLightboxOpen"
        v-modal
        class="submission-photo-lightbox"
        aria-label="Photo preview"
        @cancel.prevent="closePhotoLightbox"
        @keydown.esc.stop.prevent="closePhotoLightbox"
        @click.self="closePhotoLightbox"
        @pointerdown="startLightboxSwipe"
        @pointerup="finishLightboxSwipe"
        @pointercancel="lightboxPointerStart = null"
        @keydown.left.prevent="navigateLightbox(-1)"
        @keydown.right.prevent="navigateLightbox(1)"
      >
        <button type="button" @click="closePhotoLightbox" aria-label="Close photo preview" class="submission-lightbox-button submission-lightbox-button--close">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
        <button v-if="draft.photos.length > 1" type="button" @click.stop="navigateLightbox(-1)" aria-label="Previous photo" class="submission-lightbox-button submission-lightbox-button--previous">
          <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
        </button>
        <img
          v-if="draft.photos[lightboxPhotoIndex]"
          :src="draft.photos[lightboxPhotoIndex].dataUrl || draft.photos[lightboxPhotoIndex].url"
          :alt="draft.photos[lightboxPhotoIndex].caption || `Photo ${lightboxPhotoIndex + 1}`"
          class="submission-lightbox-image"
          draggable="false"
        />
        <button v-if="draft.photos.length > 1" type="button" @click.stop="navigateLightbox(1)" aria-label="Next photo" class="submission-lightbox-button submission-lightbox-button--next">
          <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
        </button>
        <div class="submission-lightbox-caption" aria-live="polite" tabindex="0">
          <p>{{ draft.photos[lightboxPhotoIndex]?.caption || 'No caption' }}</p>
          <p v-if="draft.photos.length > 1" class="submission-lightbox-count">{{ lightboxPhotoIndex + 1 }} / {{ draft.photos.length }}</p>
        </div>
      </dialog></Teleport>

      <!-- Author Name & Email (Required) -->
      <section class="review-body-section review-fields" aria-label="Your information">
        <div>
          <label for="input-author-name" class="review-field-label review-field-label--with-count">
            <span>Your display name <span class="submission-required">*</span></span>
            <span class="review-field-count" aria-hidden="true">{{ (draft.author?.name || '').length }}/70</span>
          </label>
          <input
            id="input-author-name"
            ref="authorName"
            type="text"
            autocomplete="nickname"
            v-model="draft.author.name"
            @input="errors.authorName = ''; persistDraft()"
            :aria-invalid="errors.authorName ? 'true' : undefined"
            :aria-describedby="errors.authorName ? 'author-name-error' : undefined"
            maxlength="70"
            placeholder=""
            class="review-field-input"
            required
          />
          <p v-if="errors.authorName" id="author-name-error" class="review-field-error">
            <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
            {{ errors.authorName }}
          </p>
        </div>

        <div>
          <label for="input-author-email" class="review-field-label">
            Your email <span class="submission-required">*</span>
          </label>
          <input
            id="input-author-email"
            ref="authorEmail"
            type="email"
            autocomplete="email"
            autocapitalize="none"
            :spellcheck="false"
            v-model="draft.author.email"
            @input="errors.authorEmail = ''; persistDraft()"
            :aria-invalid="errors.authorEmail ? 'true' : undefined"
            :aria-describedby="errors.authorEmail ? 'author-email-error' : undefined"
            class="review-field-input"
            required
          />
          <p v-if="errors.authorEmail" id="author-email-error" class="review-field-error">
            <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
            {{ errors.authorEmail }}
          </p>
        </div>
      </section>

      </div>

      <div data-testid="step-four-navigation" class="submission-navigation">
        <div class="submission-button-row" role="group" aria-label="Review step navigation">
                  <button type="button" class="map-ui-button" @click="prevStep">
            <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
            Back
          </button>
          <button ref="submitButton" type="button" class="map-ui-button submission-publish-button" :disabled="showSubmissionOverlay || isProcessingPhotos" @click="submitFinalSuggestion">
            Submit
            <i class="fa-solid fa-paper-plane" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </div>

    <Teleport to="body"><div
      v-if="isClarityLoading"
      class="submission-modal-backdrop clarity-loading-backdrop"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div class="clarity-loading-card">
        <LoadingIndicator size="large" />
        <div>
          <h2 class="clarity-loading-title">Improving clarity and structure</h2>
          <p class="clarity-loading-copy">Please wait while we prepare a suggested rewrite.</p>
        </div>
      </div>
    </div></Teleport>

    <Teleport to="body"><dialog
      v-if="isRewriteModalOpen"
      v-modal
      class="submission-modal-backdrop rewrite-modal-backdrop"
      aria-labelledby="rewrite-modal-title"
      @keydown.esc.stop.prevent="discardRewrite"
      @cancel.prevent="discardRewrite"
    >
      <div class="rewrite-modal-card">
        <h2 id="rewrite-modal-title" class="rewrite-modal-title">
          Accept rewrite of message?
        </h2>
        <div class="rewrite-modal-copy" tabindex="0">
          {{ proposedRewrite }}
        </div>
        <div class="rewrite-modal-actions">
          <button type="button" class="action-button action-button--outline rewrite-action" @click="discardRewrite">
            Discard changes
          </button>
          <button type="button" class="action-button rewrite-action" @click="applyRewrite">
            Apply rewrite
          </button>
        </div>
      </div>
    </dialog></Teleport>
    </component>
    </Transition>
    </Teleport>

    <!-- SUBMISSION PROGRESS / STATUS MODAL OVERLAY -->
    <Teleport to="body"><dialog
      v-if="showSubmissionOverlay"
      v-modal
      ref="submissionDialog"
      aria-labelledby="submission-status-title"
      :aria-describedby="submissionStatus !== 'success' ? 'submission-status-message' : undefined"
      @cancel.prevent
      class="submission-status-overlay submission-status-layout"
    >
      <section
        class="map-ui submission-status-panel"
        aria-labelledby="submission-status-title"
        :aria-busy="submissionStatus === 'submitting'"
      >
        <!-- Status Icon -->
        <div class="submission-status-icon-wrap">
          <div v-if="submissionStatus === 'submitting'" class="submission-status-spinner-wrap">
            <i class="fa-solid fa-spinner fa-spin submission-status-spinner" aria-hidden="true"></i>
          </div>

          <div
            v-else-if="submissionStatus === 'success'"
            class="submission-status-icon"
          >
            <i class="fa-solid fa-check" aria-hidden="true"></i>
          </div>

          <div
            v-else-if="submissionStatus === 'failed'"
            class="submission-status-icon is-error"
          >
            <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
          </div>
        </div>

        <!-- Status Title -->
        <h2 id="submission-status-title" class="submission-status-title" tabindex="-1">
          {{ submissionStatus === 'success' ? 'Submission complete!' : (submissionStatus === 'failed' ? (outcomeUnknown ? 'Submission unconfirmed' : 'Submission Failed') : 'Submitting Your Idea...') }}
        </h2>

        <!-- Dynamic Progress Description Text -->
        <p v-if="submissionStatus !== 'success'" id="submission-status-message" class="submission-status-message" role="status">
          {{ dynamicProgressMessage }}
        </p>
        <p v-if="submissionThumbnailNotice && submissionStatus !== 'failed'" class="submission-thumbnail-notice" role="status">
          {{ submissionThumbnailNotice }}
        </p>

        <!-- Progress Bar -->
        <div v-if="submissionStatus === 'submitting'" class="submission-progress-wrap">
          <progress :value="submissionProgress" max="100" aria-label="Submission progress" class="submission-status-progress" />
        </div>

        <!-- Action Buttons -->
        <div class="submission-status-actions" :class="{ 'submission-status-actions--success': submissionStatus === 'success' }">
          <button
            v-if="submissionStatus === 'success'"
            type="button"
            @click="isSubmissionPreview ? closeSubmissionPreview() : handleViewSuggestion(createdSuggestionId)"
            class="map-ui-button is-primary"
          >
            <i class="submission-action-icon" :class="isSubmissionPreview ? 'fa-solid fa-arrow-left' : 'fa-solid fa-eye'" aria-hidden="true"></i>
            {{ isSubmissionPreview ? 'Back to submission' : 'View idea' }}
          </button>

          <button
            v-if="submissionStatus === 'failed'"
            type="button"
            @click="handleEditDetails"
            class="map-ui-button is-primary"
          >
            <i class="fa-solid fa-pen-to-square submission-action-icon" aria-hidden="true"></i>
            Edit details
          </button>

          <button
            v-if="submissionStatus === 'failed'"
            type="button"
            @click="submitFinalSuggestion"
            class="map-ui-button"
          >
            <i class="fa-solid fa-rotate-right submission-action-icon" aria-hidden="true"></i>
            Retry submission
          </button>

          <button
            v-if="submissionStatus === 'failed'"
            type="button"
            @click="handleGoHome"
            class="map-ui-button"
          >
            <i class="fa-solid fa-map-location-dot submission-action-icon" aria-hidden="true"></i>
            Go to browse
          </button>
        </div>
      </section>
    </dialog></Teleport>
  </div>
</template>

<script>
export default {
  name: 'SubmitView',
};
</script>

<script setup>
import { ref, reactive, computed, onMounted, onActivated, onDeactivated, onBeforeUnmount, watch, inject, nextTick } from 'vue';
import { onBeforeRouteLeave, useRouter } from 'vue-router';
import AnchoredPopover from '../components/AnchoredPopover.vue';
import LoadingIndicator from '../components/LoadingIndicator.vue';
import ToastNotice from '../components/ToastNotice.vue';
import {
  loadWizardDraft,
  saveWizardDraft,
  clearWizardDraft,
  getInitialDraft,
  setStoredAuthorProfile,
} from '../services/storage';
import {
  requestPhotoUploadUrl,
  uploadPhotoBinary,
  createSuggestion,
  fixGrammarAndSpelling,
  improveClarityAndStructure,
  generateSuggestionSummary,
} from '../services/api';
import { resizeImage } from '../services/image';
import { isValidCoordinate } from '../services/geo';
import { currentPosition } from '../services/geolocation.js';
import { createSpeechRecorder } from '../services/speechRecognition';
import { isDark } from '../services/theme';
import MapTray from '../components/MapTray.vue';
import FloatingModal from '../components/FloatingModal.vue';
import { mapWorkspaceKey } from '../services/mapWorkspace';
import PhotoSlider from '../components/PhotoSlider.vue';
import { browseMapInitialization, sharedBrowseMap } from '../services/sharedBrowseMap';
import { reverseGeocodeWithGoogle } from '../services/googleMaps';
import { createOptionalLocationThumbnail } from '../services/submissionThumbnail.js';
import { prepareSubmissionPhoto } from '../services/submissionPhoto.js';

const router = useRouter();
const workspace = inject(mapWorkspaceKey);
const setSubmitting = inject('setSubmitting', () => {});
const vModal = {
  mounted: element => element.showModal(),
  beforeUnmount: element => element.close(),
};

// Draft reactive state
const draft = reactive(loadWizardDraft());
const draftSaveState = ref('saved');
const draftNotice = computed(() => {
  if (draftSaveState.value === 'unavailable') return 'This browser could not save your draft. Keep this page open until you submit.';
  if (draftSaveState.value === 'text-only') return 'Only the text and location could be saved. Keep this page open to include your photos.';
  if (draft.photosOmitted === 'unreadable') return 'Some saved photos could not be restored. Check the photos and add any that are missing.';
  if (draft.photosOmitted) return 'Your photos did not fit in the saved draft. Add them again or continue without them.';
  return '';
});
const detailsInput = ref(null);
const authorName = ref(null);
const authorEmail = ref(null);
const submitButton = ref(null);
const submissionStage = ref(null);
const photoModalOpen = ref(true);
const photoFooterButtons = computed(() => [
  { label: 'Back', icon: 'arrow-left', onClick: prevStep },
  { label: draft.photos?.length ? 'Next' : 'Skip photos', icon: 'arrow-right', disabled: isProcessingPhotos.value, onClick: continueFromPhotos },
]);
const stepTransition = ref('map-tray');
let trayHeightAnimation = null;
function freezeLeavingStep(element) {
  if (element.classList.contains('map-tray')) element.style.height = `${element.getBoundingClientRect().height}px`;
  element.inert = true;
}
const stepThreeNextContainer = ref(null);
const recordButton = ref(null);
const autoImproveButton = ref(null);
const autoImproveMenu = ref(null);
const isAutoImproveOpen = ref(false);
const recordingState = ref('idle');
const hasStartedRecording = ref(false);
const speechActive = computed(() => recordingState.value !== 'idle');
const isRecording = computed(() => recordingState.value === 'listening');
const hasEnoughDetailsWords = computed(() => (draft.details || '').trim().split(/\s+/).filter(Boolean).length >= 3);
const showAutoImprove = computed(() => hasEnoughDetailsWords.value && !speechActive.value);
const speechError = ref('');
const hasEncounteredBlockedMicrophone = ref(false);
const isMicrophoneToastDismissed = ref(false);
const isMicrophoneAccessBlocked = computed(() => speechError.value.startsWith('Microphone access is blocked.'));
watch(isMicrophoneAccessBlocked, (isBlocked) => {
  if (isBlocked) {
    hasEncounteredBlockedMicrophone.value = true;
    isMicrophoneToastDismissed.value = false;
  }
});
let toastPointerStart = null;

function startToastSwipe(event) {
  toastPointerStart = {
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY,
  };
}

function cancelToastSwipe() {
  toastPointerStart = null;
}

function dismissToastOnSwipe(event, toastType) {
  if (!toastPointerStart || toastPointerStart.pointerId !== event.pointerId) return;
  const deltaX = event.clientX - toastPointerStart.x;
  const deltaY = event.clientY - toastPointerStart.y;
  toastPointerStart = null;

  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 60) return;
  if (toastType === 'microphone') isMicrophoneToastDismissed.value = true;
  if (toastType === 'photo') isPhotoToastDismissed.value = true;
}
const isGrammarLoading = ref(false);
const grammarError = ref('');
const isClarityLoading = ref(false);
const clarityError = ref('');
const proposedRewrite = ref('');
const isRewriteModalOpen = ref(false);
const speechRecorder = createSpeechRecorder({
  onState: (state) => {
    recordingState.value = state;
    if (state === 'listening') hasStartedRecording.value = true;
    else if (state === 'idle') hasStartedRecording.value = false;
  },
  onError: (error) => { speechError.value = error; },
  onDiagnostic: (entry) => console.debug('[speech-recognition]', entry),
  onText: (text) => {
    draft.details = text;
    persistDraft();
    nextTick(() => {
      resizeDetailsInput();
      if (!areSpeechTargetsVisible()) {
        recordButton.value?.scrollIntoView({ block: 'end', behavior: 'auto' });
      }
    });
  },
});

const errors = reactive({
  details: '',
  authorName: '',
  authorEmail: '',
});

// Step 1 Map & Location state
const submitMapFrame = ref(null);
const pinAndContinueTop = ref('calc(75% - 36px)');
const isMapReady = ref(false);
const isLocating = ref(false);

const isDescModalOpen = ref(false);
const tempDescription = ref('');

let map = null;
let googleMaps = null;
let mapIdleListener = null;
let mapClickListener = null;
let locationUpdateSequence = 0;
let isSubmitViewActive = false;

// Step 2 Photo state
const fileInput = ref(null);
const cameraInput = ref(null);
const photoSlider = ref(null);
const activePhotoIndex = ref(0);
const showPhotoLimitTooltip = ref(false);
watch(() => draft.photos?.length, () => { showPhotoLimitTooltip.value = false; });
const isPhotoLightboxOpen = ref(false);
let photoTrigger = null;
const lightboxPhotoIndex = ref(0);
let lightboxPointerStart = null;
const isProcessingPhotos = ref(false);
const isPhotoToastDismissed = ref(false);
const photoError = ref('');

// Step 4 Submission Progress Overlay State
const showSubmissionOverlay = ref(false);
const submissionDialog = ref(null);
const outcomeUnknown = ref(false);
const submissionStatus = ref('submitting');
const submissionProgress = ref(0);
const dynamicProgressMessage = ref('');
const submissionThumbnailNotice = ref('');
const createdSuggestionId = ref('');
const submissionErrorMessage = ref('');
const isSubmissionPreview = ref(false);
const submissionPreviewTimers = [];
const SUBMISSION_PREVIEW_DURATION_MS = 6000;

// Match the existing tray close lock during a write. Never let history
// navigation start another draft while this one can still clear its storage.
onBeforeRouteLeave(() => !showSubmissionOverlay.value || isSubmissionPreview.value || submissionStatus.value !== 'submitting');
watch(submissionStatus, async status => {
  if (status === 'submitting') return;
  await nextTick();
  const panel = submissionDialog.value?.querySelector('.submission-status-panel');
  const action = panel?.querySelector('button');
  if (!action) return;
  // On short screens focusing a button can scroll the outcome and any
  // warning out of view. Start at the heading if the action is below the fold.
  panel.scrollTop = 0;
  const visible = action.getBoundingClientRect().bottom <= panel.getBoundingClientRect().bottom;
  (visible ? action : panel.querySelector('h2'))?.focus({ preventScroll: true });
}, { flush: 'post' });

function closeSubmissionPreview() {
  if (!isSubmissionPreview.value) return;
  submissionPreviewTimers.splice(0).forEach(clearTimeout);
  isSubmissionPreview.value = false;
  showSubmissionOverlay.value = false;
  setSubmitting(false);
}

function handleSubmissionPreviewShortcut(event) {
  if (!import.meta.env.DEV || !isSubmitViewActive || event.repeat || event.isComposing
    || !event.ctrlKey || !event.altKey || event.key !== 'Enter') return;
  event.preventDefault();
  if (showSubmissionOverlay.value) return;
  isSubmissionPreview.value = true;
  showSubmissionOverlay.value = true;
  setSubmitting(true);
  submissionStatus.value = 'submitting';
  submissionProgress.value = 10;
  dynamicProgressMessage.value = 'Preparing suggestion data...';
  const stages = [
    [0.25, 35, 'Preparing location diagram...'],
    [0.5, 65, 'Uploading photos...'],
    [0.75, 85, 'Saving your suggestion...'],
    [1, 100, ''],
  ];
  for (const [fraction, progress, message] of stages) {
    submissionPreviewTimers.push(setTimeout(() => {
      if (!isSubmissionPreview.value) return;
      submissionProgress.value = progress;
      dynamicProgressMessage.value = message;
      if (progress === 100) submissionStatus.value = 'success';
    }, SUBMISSION_PREVIEW_DURATION_MS * fraction));
  }
}

const currentStepTitle = computed(() => {
  switch (draft.step) {
    case 1:
      return 'Locate';
    case 2:
      return 'Attach photos';
    case 3:
      return 'Describe your idea';
    case 4:
      return 'Review submission';
    default:
      return '';
  }
});

function updatePinAndContinuePosition() {
  const frame = submitMapFrame.value;
  const locationControl = document.querySelector('.map-workspace .map-list-fab');
  if (!frame || !locationControl) return;

  const frameBounds = frame.getBoundingClientRect();
  const locationButton = locationControl.querySelector('button, a') || locationControl;
  const locationButtonTop = locationButton.getBoundingClientRect().top;
  const mapCenter = frameBounds.top + frameBounds.height / 2;
  const midpoint = (mapCenter + locationButtonTop) / 2;
  workspace.pinContinueTop.value = `${midpoint - frameBounds.top}px`;
}


function persistDraft() {
  if (draft.author) {
    setStoredAuthorProfile(draft.author);
  }
  draftSaveState.value = saveWizardDraft(draft);
}

function resizeDetailsInput(animate = true) {
  if (!detailsInput.value) return;
  const textarea = detailsInput.value;
  const scrollTop = textarea.scrollTop;
  const currentHeight = textarea.getBoundingClientRect().height;
  // Measure the content without animating the temporary measurement height.
  textarea.style.transition = 'none';
  textarea.style.height = '0px';
  const contentHeight = textarea.scrollHeight;
  if (animate === false) {
    textarea.style.height = `${contentHeight}px`;
    void textarea.offsetHeight;
    textarea.style.transition = '';
    textarea.scrollTop = scrollTop;
    return;
  }
  textarea.style.height = `${currentHeight}px`;
  void textarea.offsetHeight;
  textarea.style.transition = '';
  textarea.style.height = `${contentHeight}px`;
  textarea.scrollTop = scrollTop;
}

function areSpeechTargetsVisible() {
  if (!detailsInput.value || !recordButton.value) return true;

  const visualViewport = window.visualViewport;
  const viewportTop = visualViewport?.offsetTop ?? 0;
  const viewportBottom = viewportTop + (visualViewport?.height ?? window.innerHeight);
  const scrollContainer = detailsInput.value.closest('.map-tray-content');
  const scrollBounds = scrollContainer?.getBoundingClientRect();
  const visibleTop = Math.max(viewportTop, scrollBounds ? scrollBounds.top + scrollContainer.clientTop : viewportTop);
  const visibleBottom = Math.min(
    viewportBottom,
    scrollBounds ? scrollBounds.top + scrollContainer.clientTop + scrollContainer.clientHeight : viewportBottom,
  );
  const textareaBottom = detailsInput.value.getBoundingClientRect().bottom;
  const buttonBounds = recordButton.value.getBoundingClientRect();

  return textareaBottom >= visibleTop
    && textareaBottom <= visibleBottom
    && buttonBounds.top >= visibleTop
    && buttonBounds.bottom <= visibleBottom;
}

function onDetailsInput() {
  grammarError.value = '';
  clarityError.value = '';
  resizeDetailsInput();
  persistDraft();
}

function toggleAutoImproveMenu() {
  if (isAutoImproveOpen.value) isAutoImproveOpen.value = false;
  else openAutoImproveMenu(0);
}

async function openAutoImproveMenu(index) {
  isAutoImproveOpen.value = true;
  await nextTick();
  autoImproveMenu.value?.children[index]?.focus({ preventScroll: true });
}

function moveAutoImproveFocus(direction) {
  const items = [...autoImproveMenu.value.children];
  const index = items.indexOf(document.activeElement);
  items[(index + direction + items.length) % items.length].focus({ preventScroll: true });
}

let assistanceRequest = 0;

function resetAssistance() {
  assistanceRequest++;
  isGrammarLoading.value = false;
  isClarityLoading.value = false;
  grammarError.value = '';
  clarityError.value = '';
}

async function handleFixGrammarAndSpelling() {
  resetAssistance();
  const request = assistanceRequest;
  isAutoImproveOpen.value = false;
  isGrammarLoading.value = true;

  try {
    const corrected = await fixGrammarAndSpelling(draft.details || '');
    if (request !== assistanceRequest) return;
    draft.details = corrected;
    persistDraft();
    await nextTick();
    resizeDetailsInput();
    if (!areSpeechTargetsVisible()) {
      recordButton.value?.scrollIntoView({ block: 'end', behavior: 'auto' });
    }
  } catch (error) {
    if (request !== assistanceRequest) return;
    grammarError.value = error instanceof Error ? error.message : 'Could not fix grammar and spelling. Please try again.';
  } finally {
    if (request === assistanceRequest) {
      isGrammarLoading.value = false;
      focusDescriptionInput();
    }
  }
}

async function handleImproveClarity() {
  resetAssistance();
  const request = assistanceRequest;
  isAutoImproveOpen.value = false;
  proposedRewrite.value = '';
  isClarityLoading.value = true;

  try {
    const rewrite = await improveClarityAndStructure(draft.details || '');
    if (request !== assistanceRequest) return;
    proposedRewrite.value = rewrite;
    isRewriteModalOpen.value = true;
  } catch (error) {
    if (request !== assistanceRequest) return;
    clarityError.value = error instanceof Error ? error.message : 'Could not improve clarity and structure. Please try again.';
    focusDescriptionInput();
  } finally {
    if (request === assistanceRequest) isClarityLoading.value = false;
  }
}

function discardRewrite() {
  isRewriteModalOpen.value = false;
  proposedRewrite.value = '';
  nextTick(() => autoImproveButton.value?.focus({ preventScroll: true }));
}

async function applyRewrite() {
  draft.details = proposedRewrite.value;
  persistDraft();
  isRewriteModalOpen.value = false;
  proposedRewrite.value = '';
  await nextTick();
  resizeDetailsInput();
  detailsInput.value?.focus({ preventScroll: true });
  stepThreeNextContainer.value?.scrollIntoView({ block: 'end', behavior: 'auto' });
}

function toggleSpeechRecognition() {
  if (speechActive.value) {
    speechRecorder.stop();
    return;
  }
  isAutoImproveOpen.value = false;
  speechRecorder.start(draft.details || '');
}

function cancelHiddenRecording() {
  if (document.hidden) speechRecorder.cancel();
}

watch(hasEnoughDetailsWords, (hasEnoughWords) => {
  if (!hasEnoughWords) isAutoImproveOpen.value = false;
});

function focusDescriptionInput() {
  nextTick(() => {
    if (isSubmitViewActive && draft.step === 3) detailsInput.value?.focus({ preventScroll: true });
  });
}

watch(() => draft.step, (step, previousStep) => {
  if (previousStep != null) stepTransition.value = step > previousStep ? 'submit-step-forward' : 'submit-step-back';
  const changingContentTray = [3, 4].includes(step) && [3, 4].includes(previousStep);
  const previousHeight = changingContentTray ? submissionStage.value?.element?.getBoundingClientRect().height : null;
  trayHeightAnimation?.cancel();
  trayHeightAnimation = null;
  isAutoImproveOpen.value = false;
  if (step === 3) { nextTick(() => resizeDetailsInput(!changingContentTray)); focusDescriptionInput(); }
  else {
    resetAssistance();
    speechRecorder.cancel();
  }
  if (changingContentTray && previousHeight != null) nextTick(() => {
    const tray = submissionStage.value?.element;
    if (!tray || draft.step !== step || !isSubmitViewActive || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const nextHeight = tray.getBoundingClientRect().height;
    const animation = tray.animate(
      [{ height: `${previousHeight}px` }, { height: `${nextHeight}px` }],
      { duration: 320, easing: 'cubic-bezier(.22, 1, .36, 1)' },
    );
    trayHeightAnimation = animation;
    animation.finished.then(() => {
      if (trayHeightAnimation === animation) trayHeightAnimation = null;
    }).catch(() => {});
  });
  if (step === 1 && !showSubmissionOverlay.value) nextTick(() => { updatePinAndContinuePosition(); if (isSubmitViewActive) initMap(); });
  else { removeMapLocationListeners(); locationUpdateSequence++; }
}, { immediate: true });

onActivated(() => {
  isSubmitViewActive = true;
  photoModalOpen.value = true;
  nextTick(resizeDetailsInput);
  window.addEventListener('resize', resizeDetailsInput);
  focusDescriptionInput();
  workspace.registerSubmission({ draft, isLocating, updateCoordinates, requestGpsLocation, dismissNested, saveDraft: persistDraft, editLocation: () => goToStep(1), nextStep });
  initMap();
  document.addEventListener('visibilitychange', cancelHiddenRecording);
  window.addEventListener('pagehide', speechRecorder.cancel);
  window.addEventListener('resize', updatePinAndContinuePosition);
  if (import.meta.env.DEV) window.addEventListener('keydown', handleSubmissionPreviewShortcut);
  if (draft.step === 1) {
    nextTick(() => {
      updatePinAndContinuePosition();
      initMap();
    });
  }
});

function deactivateSpeechRecorder() {
  closeSubmissionPreview();
  resetAssistance();
  if (showSubmissionOverlay.value) {
    showSubmissionOverlay.value = false;
    setSubmitting(false);
  }
  if (isPhotoLightboxOpen.value) closePhotoLightbox();
  if (isRewriteModalOpen.value) discardRewrite();
  window.removeEventListener('keydown', handleSubmissionPreviewShortcut);
  isSubmitViewActive = false;
  photoModalOpen.value = false;
  trayHeightAnimation?.cancel();
  trayHeightAnimation = null;
  window.removeEventListener('resize', resizeDetailsInput);
  isAutoImproveOpen.value = false;
  speechRecorder.cancel();
  document.removeEventListener('visibilitychange', cancelHiddenRecording);
  window.removeEventListener('pagehide', speechRecorder.cancel);
  window.removeEventListener('resize', updatePinAndContinuePosition);
  removeMapLocationListeners();

  locationUpdateSequence++;
  map = null;
  googleMaps = null;
  isMapReady.value = false;

}

onDeactivated(deactivateSpeechRecorder);
watch(sharedBrowseMap, context => { if (context && isSubmitViewActive) initMap(); });
onBeforeUnmount(() => {
  deactivateSpeechRecorder();
});

function goToStep(stepNumber) {
  draft.step = stepNumber;
  persistDraft();
  if (stepNumber === 1) {
    // Describe and Review offset the camera to show the pin above the tray.
    // Undo that framing when editing this pin, before binding Locate's idle
    // listener. Starting a new idea from Browse still uses the Browse camera.
    const { latitude, longitude } = draft.location;
    if (map && isValidCoordinate(latitude, longitude)) {
      map.setCenter({ lat: latitude, lng: longitude });
    }
    nextTick(initMap);
  }
}

function prevStep() {
  if (draft.step > 1) goToStep(draft.step - 1);
}

function nextStep() {
  if (draft.step === 1) {
    if (!workspace.mapUnavailable.value) {
      const center = map?.getCenter();
      if (!center || !isValidCoordinate(center.lat(), center.lng())) return;
      map.setCenter(center);
      if (draft.location.latitude !== center.lat() || draft.location.longitude !== center.lng()) {
        // A fast confirmation may precede the idle event and reverse lookup.
        draft.location.address = '';
      }
      draft.location.latitude = center.lat();
      draft.location.longitude = center.lng();
    }
    if (!isValidCoordinate(draft.location?.latitude, draft.location?.longitude)) return;
  }
  if (draft.step === 2 && (draft.photos || []).length > 4) {
    photoError.value = 'Maximum 4 photos allowed. Remove extra photos to continue.';
    return;
  }
  if (draft.step < 4) {
    draft.step += 1;
    persistDraft();
  }
}

function validateAndNextStep3() {
  errors.details = '';

  if (!hasEnoughDetailsWords.value) {
    errors.details = 'Describe your idea in at least three words.';
  } else {
    nextStep();
  }
}

// ---------------- MAP & LOCATION LOGIC ---------------- //
function bindMapLocationListeners() {
  if (!map || mapIdleListener) return;

  mapIdleListener = map.addListener('idle', () => {
    const center = map?.getCenter();
    if (!center || draft.step !== 1 || !isSubmitViewActive) return;
    if (Number(draft.location?.latitude) === center.lat() && Number(draft.location?.longitude) === center.lng() && draft.location?.address) return;
    updateCoordinates(center.lat(), center.lng());
  });

  mapClickListener = map.addListener('click', (event) => {
    if (draft.step === 1 && isSubmitViewActive && event.latLng) map?.panTo(event.latLng);
  });
}

function removeMapLocationListeners() {
  mapIdleListener?.remove();
  mapClickListener?.remove();
  mapIdleListener = null;
  mapClickListener = null;
}

async function initMap() {
  let context = sharedBrowseMap.value;
  if (!context && browseMapInitialization.value === 'loading') {
    await new Promise(resolve => {
      const stop = watch([sharedBrowseMap, browseMapInitialization], ([value, state]) => {
        if (value || state !== 'loading') { stop(); resolve(); }
      });
    });
    context = sharedBrowseMap.value;
  }
  if (!isSubmitViewActive || !context) return;
  map = context.map;
  googleMaps = context.googleMaps;
  isMapReady.value = true;
  if (draft.step === 1) {
    bindMapLocationListeners();
    const center = map.getCenter();
    if (center && (draft.location?.latitude == null || draft.location?.longitude == null)) {
      await updateCoordinates(center.lat(), center.lng());
    }
  }
}

function dismissNested() {
  if (isSubmissionPreview.value) { closeSubmissionPreview(); return true; }
  if (isPhotoLightboxOpen.value) { closePhotoLightbox(); return true; }
  if (isRewriteModalOpen.value) { discardRewrite(); return true; }
  if (isDescModalOpen.value) { discardDescModal(); return true; }
  if (isAutoImproveOpen.value) { isAutoImproveOpen.value = false; return true; }
  return false;
}

async function updateCoordinates(lat, lng, knownAddress = '') {
  if (!isSubmitViewActive || draft.step !== 1 || !isValidCoordinate(lat, lng)) return;
  const updateSequence = ++locationUpdateSequence;
  draft.location = draft.location || {};
  draft.location.latitude = Number(lat);
  draft.location.longitude = Number(lng);

  if (knownAddress) {
    draft.location.address = knownAddress;
  } else {
    draft.location.address = '';
    persistDraft();
    try {
      const rev = await reverseGeocodeWithGoogle(lat, lng);
      if (updateSequence !== locationUpdateSequence) return;
      if (rev) draft.location.address = rev;
    } catch {
      // fallback
    }
  }
  if (updateSequence !== locationUpdateSequence) return;
  persistDraft();
}

function requestGpsLocation() {
  if (isLocating.value) return;
  const request = locationUpdateSequence;
  const current = () => isSubmitViewActive && draft.step === 1 && request === locationUpdateSequence;
  const fail = () => {
    isLocating.value = false;
    if (current()) workspace.showGpsMessage('Could not find your location. Move the pin or search for an address.');
  };
  isLocating.value = true;
  currentPosition().then(
    async ({ lat, lng }) => {
      isLocating.value = false;
      if (!current()) return;
      if (map) {
        map.setCenter({ lat, lng });
        map.setZoom(16);
      }
      await updateCoordinates(lat, lng);
    },
    fail,
  );
}

function openLocationDescModal() {
  tempDescription.value = draft.location?.description || '';
  isDescModalOpen.value = true;
}

function discardDescModal() {
  isDescModalOpen.value = false;
}

function saveDescModal() {
  draft.location = draft.location || {};
  draft.location.description = tempDescription.value.trim();
  isDescModalOpen.value = false;
  persistDraft();
}

// ---------------- PHOTO LOGIC ---------------- //
function openFilePicker() {
  if ((draft.photos || []).length >= 4) { showPhotoLimitTooltip.value = true; return; }
  if (isProcessingPhotos.value) return;
  fileInput.value?.click();
}

function openCameraPicker() {
  if ((draft.photos || []).length >= 4) { showPhotoLimitTooltip.value = true; return; }
  if (isProcessingPhotos.value) return;
  cameraInput.value?.click();
}

function openPhotoLightbox(index, trigger) {
  photoTrigger = trigger;
  lightboxPhotoIndex.value = index;
  isPhotoLightboxOpen.value = true;
}

function closePhotoLightbox() {
  isPhotoLightboxOpen.value = false;
  lightboxPointerStart = null;
  const trigger = photoTrigger;
  photoTrigger = null;
  nextTick(() => trigger?.focus({ preventScroll: true }));
}

function navigateLightbox(direction) {
  const count = draft.photos?.length || 0;
  if (count < 2) return;
  lightboxPhotoIndex.value = (lightboxPhotoIndex.value + direction + count) % count;
}

function startLightboxSwipe(event) {
  lightboxPointerStart = { x: event.clientX, y: event.clientY };
}

function finishLightboxSwipe(event) {
  if (!lightboxPointerStart) return;
  const dx = event.clientX - lightboxPointerStart.x;
  const dy = event.clientY - lightboxPointerStart.y;
  lightboxPointerStart = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) navigateLightbox(dx < 0 ? 1 : -1);
}

function updatePhotoCaption(index, caption) {
  draft.photos[index].caption = caption;
  persistDraft();
}

function continueFromPhotos() {
  if (isProcessingPhotos.value || draft.step !== 2) return;
  delete draft.photosOmitted;
  nextStep();
}

async function handleFilesSelected(event) {
  const files = Array.from(event.target.files || []);
  if (files.length === 0 || isProcessingPhotos.value) return;

  photoError.value = '';
  isPhotoToastDismissed.value = false;
  draft.photos = draft.photos || [];
  const currentCount = draft.photos.length;
  const remainingSlots = 4 - currentCount;

  if (remainingSlots <= 0) {
    photoError.value = 'Maximum 4 photos allowed.';
    event.target.value = '';
    return;
  }

  const filesToProcess = files.slice(0, remainingSlots);
  let failed = 0;
  isProcessingPhotos.value = true;

  try {
    for (const file of filesToProcess) {
      let processed;
      try {
        processed = await resizeImage(file);
      } catch {
        failed++;
        continue;
      }
      draft.photos.push({
        id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        dataUrl: processed.dataUrl,
        blob: processed.blob,
        caption: '',
        name: file.name,
      });
      persistDraft();
      await nextTick();
      activePhotoIndex.value = draft.photos.length - 1;
      photoSlider.value?.scrollToPhoto(activePhotoIndex.value);
    }
    photoError.value = [
      failed ? `${failed} ${failed === 1 ? 'photo' : 'photos'} could not be added. Try a different image.` : '',
      files.length > remainingSlots ? 'Maximum 4 photos allowed. Extra files were skipped.' : '',
    ].filter(Boolean).join(' ');
  } finally {
    isProcessingPhotos.value = false;
    event.target.value = '';
  }
}

function removePhoto(index) {
  draft.photos.splice(index, 1);
  if (draft.photos.length === 0) {
    activePhotoIndex.value = 0;
  } else if (index < activePhotoIndex.value) {
    activePhotoIndex.value -= 1;
  } else if (index === activePhotoIndex.value) {
    activePhotoIndex.value = Math.min(index, draft.photos.length - 1);
  }

  persistDraft();
  nextTick(() => photoSlider.value?.scrollToPhoto(activePhotoIndex.value, 'auto'));
}

// ---------------- STEP 4 & SUBMIT LOGIC ---------------- //
function validateStep4() {
  errors.authorName = '';
  errors.authorEmail = '';

  const name = (draft.author?.name || '').trim();
  const email = (draft.author?.email || '').trim();

  if (!name) {
    errors.authorName = 'Author name is required.';
  } else if (name.length > 70) {
    errors.authorName = 'Author name cannot exceed 70 characters.';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email) {
    errors.authorEmail = 'Email address is required.';
  } else if (!emailRegex.test(email)) {
    errors.authorEmail = 'Please enter a valid email address.';
  }

  return !errors.authorName && !errors.authorEmail;
}

async function submitFinalSuggestion() {
  if (draft.step !== 4 || isProcessingPhotos.value || (showSubmissionOverlay.value && submissionStatus.value !== 'failed')) return;
  const { latitude, longitude } = draft.location;
  if (!isValidCoordinate(latitude, longitude)) {
    goToStep(1);
    return;
  }
  if (draft.photosOmitted) {
    goToStep(2);
    return;
  }
  if ((draft.photos || []).length > 4) {
    photoError.value = 'Maximum 4 photos allowed. Remove extra photos to continue.';
    goToStep(2);
    return;
  }
  if (!hasEnoughDetailsWords.value) {
    goToStep(3);
    return;
  }
  if (!validateStep4()) {
    await nextTick();
    const field = errors.authorName ? authorName.value : authorEmail.value;
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: 'center', behavior: 'instant' });
    return;
  }

  outcomeUnknown.value = false;
  setSubmitting(true);
  showSubmissionOverlay.value = true;
  submissionStatus.value = 'submitting';
  submissionThumbnailNotice.value = '';
  submissionProgress.value = 10;
  dynamicProgressMessage.value = 'Preparing suggestion data...';

  try {
    const uploadedPhotos = [];
    const location = { latitude, longitude };
    // Validate the entire draft before signing or sending any files. A later
    // damaged attachment must not leave public uploads from an earlier one.
    const photosToUpload = [];
    for (const photo of draft.photos || []) {
      photosToUpload.push(await prepareSubmissionPhoto(photo, photosToUpload.length + 1));
    }

    if (!import.meta.env.DEV) {
      dynamicProgressMessage.value = 'Preparing a map preview…';
      const thumbnail = await createOptionalLocationThumbnail({
        acquire: async signal => {
          const [{ fetchLocationData }, { generateVersionTwoLocationDiagram }, { railCatalog }] = await Promise.all([
            import('../services/liveLocationData'),
            import('../services/locationDiagramVersionTwo'),
            import('../services/railCatalog'),
          ]);
          signal.throwIfAborted();
          // Leave time for the secondary provider within the preview budget
          // even if the primary accepts a request but never responds.
          const { data } = await fetchLocationData({ lat: location.latitude, lon: location.longitude }, {
            signal, requestTimeoutMs: 3500,
          });
          return { data, generateVersionTwoLocationDiagram, railCatalog };
        },
        render: ({ data, generateVersionTwoLocationDiagram, railCatalog }) =>
          generateVersionTwoLocationDiagram(data, { ...data.center, railCatalog }).svg,
        upload: async (svg) => {
          submissionProgress.value = 15;
          dynamicProgressMessage.value = 'Uploading location thumbnail…';
          const thumbnailType = 'image/svg+xml';
          const { uploadUrl, publicUrl } = await requestPhotoUploadUrl({
            contentType: thumbnailType, filename: 'location-diagram.svg',
          });
          await uploadPhotoBinary(uploadUrl, new Blob([svg], { type: thumbnailType }), thumbnailType);
          return { url: publicUrl, caption: 'Location diagram', timestamp: new Date().toISOString() };
        },
        onUnavailable: () => {
          submissionThumbnailNotice.value = 'The map preview was unavailable. Your location and any added photos are included.';
          dynamicProgressMessage.value = 'Map preview unavailable; continuing submission…';
        },
      });
      if (thumbnail) uploadedPhotos.push(thumbnail);
    }

    if (photosToUpload.length > 0) {
      const stepPercent = 60 / photosToUpload.length;

      for (let i = 0; i < photosToUpload.length; i++) {
        const p = photosToUpload[i];
        submissionProgress.value = Math.round(15 + i * stepPercent);
        dynamicProgressMessage.value = `Uploading photo ${i + 1} of ${photosToUpload.length}...`;

        const photoBlob = p.blob;
        const extension = photoBlob.type.split('/')[1];
        const basename = (typeof p.name === 'string' && p.name.replace(/\.[^/.]+$/, '')) || `photo-${i + 1}`;
        const { uploadUrl, publicUrl } = await requestPhotoUploadUrl({
          contentType: photoBlob.type,
          filename: `${basename}.${extension}`,
        });

        await uploadPhotoBinary(uploadUrl, photoBlob, photoBlob.type);

        uploadedPhotos.push({
          url: publicUrl,
          caption: p.caption || '',
          timestamp: new Date().toISOString(),
        });
      }
    }

    submissionProgress.value = 80;
    dynamicProgressMessage.value = 'Generating suggestion summary...';
    const details = draft.details.trim();
    let summary = details.slice(0, 120);
    try {
      summary = await generateSuggestionSummary(details);
    } catch (error) {
      console.warn('Summary generation failed; using description excerpt:', error);
    }

    submissionProgress.value = 85;
    dynamicProgressMessage.value = 'Submitting suggestion...';

    const payload = {
      author: {
        name: draft.author.name.trim(),
        email: draft.author.email.trim(),
      },
      content: {
        summary,
        details,
        ...(uploadedPhotos.length > 0 ? { photos: uploadedPhotos } : {}),
      },
      location: {
        ...location,
        address: draft.location.address || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
        ...(draft.location?.description ? { description: draft.location.description } : {})
      },
    };

    const created = await createSuggestion(payload);
    createdSuggestionId.value = created.id ?? created._id;
    Promise.resolve().then(() => workspace.refreshData()).catch(error => console.warn('Could not refresh suggestions:', error));

    submissionProgress.value = 100;
    submissionStatus.value = 'success';
    dynamicProgressMessage.value = 'Submission complete!';

    clearWizardDraft();
    draftSaveState.value = 'saved';
    Object.assign(draft, getInitialDraft());
  } catch (err) {
    console.error('Submission failed:', err);
    submissionStatus.value = 'failed';
    outcomeUnknown.value = Boolean(err.outcomeUnknown);
    submissionErrorMessage.value = err.message || 'Unknown network error';
    dynamicProgressMessage.value = outcomeUnknown.value
      ? 'The server may have saved your idea. Check Browse before retrying to avoid posting it twice.'
      : `Submission failed: ${submissionErrorMessage.value}`;
  }
}

function handleViewSuggestion(id) {
  setSubmitting(false);
  showSubmissionOverlay.value = false;
  if (id) {
    router.push(`/suggestion/${encodeURIComponent(id)}`);
  } else {
    router.push('/browse');
  }
}

function handleEditDetails() {
  setSubmitting(false);
  showSubmissionOverlay.value = false;
  nextTick(() => submitButton.value?.focus({ preventScroll: true }));
}

function handleGoHome() {
  setSubmitting(false);
  showSubmissionOverlay.value = false;
  // The workspace persists across routes. A lost response may still have
  // created the idea, so let people check an up-to-date list before retrying.
  if (outcomeUnknown.value) workspace.refreshData(true);
  router.push('/');
}

onMounted(() => {
  persistDraft();
});
</script>
