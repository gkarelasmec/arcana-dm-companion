<script setup>
// Header and phase bar of the live game screen.
// model: { campaignName, sessionNumber, sessionTitle, profile, onBreak, hasPlayerControls,
//          phases: string[], currentPhase, canUndo, layout }
// The ids below are still looked up by the engine to update status text, so keep them.
defineProps({
  model: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})
</script>

<template>
  <header class="livehead13">
    <div>
		<div class="eyebrow">{{ model.campaignName }} · SESSION {{ model.sessionNumber }} · {{ model.profile }}</div>
		<h2>{{ model.sessionTitle }}</h2>
	</div>
    <div class="inline wrapline">
      <span class="pill" :class="{ done: !model.onBreak }">{{ model.onBreak ? 'ON BREAK' : 'LIVE' }}</span>
      <button type="button" class="ghost" @click="dispatch('toggleFullscreen')">Fullscreen</button>
      <template v-if="model.hasPlayerControls">
        <span id="liveStatus15" class="p15status">Blackout</span>
        <button type="button" class="ghost" @click="dispatch('openPlayerScreen')">Player Screen</button>
        <button id="liveBlackoutButton" type="button" class="ghost" @click="dispatch('blackout')">Blackout</button>
      </template>
      <button id="liveAudioButton" type="button" class="ghost" @click="dispatch('openAudio')">Audio</button>
      <button type="button" class="ghost" @click="dispatch('stopAudio')">Stop Audio</button>
      <button type="button" class="primary" @click="dispatch('endSession')">End Session…</button>
    </div>
  </header>
  <div class="phase18">
    <button
      v-for="phase in model.phases"
      :key="phase"
      type="button"
      class="ghost"
      :aria-pressed="model.currentPhase === phase"
      @click="dispatch('tool', { tool18: 'phase', ref18: phase })"
    >{{ phase }}</button>
    <span class="phasegap18"></span>
    <button type="button" class="ghost" :disabled="!model.canUndo" @click="dispatch('tool', { tool18: 'undo', ref18: '' })">Undo last change</button>
    <button type="button" class="ghost" @click="dispatch('tool', { tool18: 'profile', ref18: '' })">Profile</button>
    <button type="button" class="ghost" @click="dispatch('tool', { tool18: 'layout', ref18: '' })">Layout: {{ model.layout }}</button>
  </div>
</template>
