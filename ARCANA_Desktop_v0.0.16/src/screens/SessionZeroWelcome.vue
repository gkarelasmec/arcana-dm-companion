<script setup>
defineProps({ campaignName: String })
</script>

<template>
  <div class="wrap">
    <div class="breadcrumb">
      <button class="ghost" data-action="home">← Campaigns</button>
      <span>/</span>
      <span>{{ campaignName }}</span>
    </div>
    <section class="welcome">
      <span class="sigil" aria-hidden="true"></span>
      <div class="eyebrow">The beginning · Mandatory foundation</div>
      <h1>Session Zero</h1>
      <p style="font: 20px Georgia, serif; color: #c8b899">Every legend begins somewhere.</p>
      <div class="ornament">◇</div>
      <p>Establish your world, define your rules, gather your party and lay the foundations of your campaign.</p>
      <div class="objectives">
        <div>Define your campaign</div>
        <div>Establish your world</div>
        <div>Configure your rules</div>
        <div>Gather your players</div>
        <div>Prepare your story</div>
      </div>
      <button class="primary" data-action="beginZero">BEGIN SESSION ZERO →</button>
      <p class="small">Your progress is saved locally. You can return to any step.</p>
    </section>
  </div>
</template>
