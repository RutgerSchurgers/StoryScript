<template>
  <div class="participant" :class="{ 'targeted': (<any>rules.combat).isTargeted(game, participant) !== '', 'single-column': !participant.picture }" :title="(<any>rules.combat).isTargeted(game, participant)">
    <div :class="{ 'participant-data': participant.picture }">
      <h4>{{ participant.name }}</h4>
      <p :class="healthClass">
        {{ texts.format(hitPointText, [participant.currentHitpoints?.toString(), participant.hitpoints.toString()]) }}
      </p>
      <ul v-if="participant.effects.length > 0" class="effects">
        <li v-for="effect of participant.effects" :class="effect.name" :title="effect.description">{{ effect.name }}</li>
      </ul>
    </div>
    <div class="participant-image">
    <sprite :feature="participant"></sprite>
    </div>
    <div class="clearfix"></div>
  </div>
</template>
<script lang="ts" setup>
import {useStateStore} from 'storyScript';
import {computed} from "vue";
import {storeToRefs} from "pinia";
import { IActor } from "../../types";

const store = useStateStore();
const {game} = storeToRefs(store);
const {texts, rules} = store.services;

const {participant} = defineProps<{
  participant: IActor;
}>();

const healthClass = computed(() => participant.type ? 'enemy-health' : 'character-health');
const hitPointText = computed(() => participant.type ? texts.enemyHitpoints : texts.characterHitpoints);

</script>