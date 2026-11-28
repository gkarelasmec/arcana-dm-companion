<script setup>
// "Story & Scenes": view switcher, the active scene, the scene navigator and linked resources.
// page: { views: [{ name, current }], title, scene: { card, canComplete } | null, summary,
//         navigator: [{ id, label, state, time, chosen, disabled }],
//         connected: [<card>] | null, board: { title, rows: [{ label, state, links }] } | null }
import ResourceCard from './ResourceCard.vue'
import ResourceDetails from './ResourceDetails.vue'

const props = defineProps({
  page: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})

const runTool = (tool18, ref18 = '') => props.dispatch('tool', { tool18, ref18 })
</script>

<template>
  <div class="inline wrapline">
    <button
      v-for="view in page.views"
      :key="view.name"
      type="button"
      class="ghost"
      :disabled="view.current"
      @click="runTool('sceneView', view.name)"
    >{{ view.name }}</button>
    <button type="button" class="ghost" @click="runTool('freeScene')">Free play</button>
  </div>

  <div class="eyebrow">Narrative workspace</div>
  <h2>{{ page.title }}</h2>
  <section v-if="page.scene" class="sectionpanel">
    <div class="eyebrow">Private scene reference</div>
    <ResourceDetails :card="page.scene.card" :dispatch="dispatch" />
    <div class="actions">
      <button type="button" :disabled="!page.scene.canComplete" @click="dispatch('completeScene')">Mark scene completed</button>
    </div>
  </section>
  <section v-else class="sectionpanel">
    <p class="preserve13">{{ page.summary }}</p>
  </section>

  <h3>Scene Navigator</h3>
  <div class="scenegrid13">
    <button
      v-for="scene in page.navigator"
      :key="scene.id"
      type="button"
      class="scene13"
      :class="{ chosen13: scene.chosen }"
      :disabled="scene.disabled"
      @click="dispatch('selectScene', scene.id)"
    ><span>{{ scene.label }}</span><small>{{ scene.state }} · {{ scene.time }}</small></button>
    <p v-if="!page.navigator.length" class="small">No prepared scenes. Free play is available.</p>
  </div>

  <template v-if="page.connected">
    <h3>Connected resources</h3>
    <ResourceCard v-for="card in page.connected" :key="card.id" :card="card" :dispatch="dispatch" />
    <p v-if="!page.connected.length" class="small">No directly linked resources.</p>
  </template>

  <section v-if="page.board" class="sectionpanel">
    <h3>{{ page.board.title }}</h3>
    <p v-for="row in page.board.rows" :key="row.label"><b>{{ row.label }}</b> · {{ row.state }}<template v-if="row.links !== null"> → {{ row.links }}</template></p>
  </section>
</template>
