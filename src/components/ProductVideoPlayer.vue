<template>
  <div class="bg-black">
    <video
      v-if="isDirect"
      ref="videoEl"
      :src="videoSrc"
      :inert="!active"
      controls
      playsinline
      preload="metadata"
      class="w-full h-full object-contain"
    ></video>
    <!-- A cross-origin embed can't be paused directly, so it is only mounted while active -->
    <iframe
      v-else-if="active"
      :src="embedUrl"
      frameborder="0"
      allowfullscreen
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerpolicy="strict-origin-when-cross-origin"
      width="100%"
      height="100%"
      class="w-full h-full"
      title="Product video"
    ></iframe>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { extractUrl, getEmbedVideoUrl, isDirectVideoUrl } from '../utils/videoLink'

const props = defineProps({
  videoLink: {
    type: String,
    required: true,
  },
  active: {
    type: Boolean,
    default: false,
  },
})

const videoEl = ref(null)
const isDirect = computed(() => isDirectVideoUrl(props.videoLink))
const videoSrc = computed(() => extractUrl(props.videoLink))
const embedUrl = computed(() => getEmbedVideoUrl(props.videoLink))

const pause = () => videoEl.value?.pause()

watch(() => props.active, (active) => {
  if (!active) pause()
})

onBeforeUnmount(pause)
</script>
