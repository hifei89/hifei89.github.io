<script setup lang="ts">
import { computed } from 'vue'
import type { PublicSensitiveData } from '../lib/sensitive'

const props = defineProps<{
  contacts: PublicSensitiveData['contacts']
}>()

const hasContacts = computed(() => Boolean(props.contacts.email || props.contacts.phone))

const emailHref = computed(() => {
  const email = props.contacts.email
  return email && !email.masked ? `mailto:${encodeURI(email.value)}` : undefined
})

const phoneHref = computed(() => {
  const phone = props.contacts.phone
  if (!phone || phone.masked) {
    return undefined
  }
  const dialable = phone.value.replace(/[^\d+]/g, '')
  return dialable.length > 0 ? `tel:${dialable}` : undefined
})
</script>

<template>
  <ul
    v-if="hasContacts"
    class="contact-channels"
    aria-label="联系方式"
  >
    <li
      v-if="contacts.email"
      class="contact-channel"
    >
      <span class="contact-channel__label">邮箱</span>
      <a
        v-if="emailHref"
        class="contact-channel__value"
        :href="emailHref"
      >{{ contacts.email.value }}</a>
      <span
        v-else
        class="contact-channel__value contact-channel__value--masked"
      >{{ contacts.email.value }}</span>
    </li>
    <li
      v-if="contacts.phone"
      class="contact-channel"
    >
      <span class="contact-channel__label">电话</span>
      <a
        v-if="phoneHref"
        class="contact-channel__value"
        :href="phoneHref"
      >{{ contacts.phone.value }}</a>
      <span
        v-else
        class="contact-channel__value contact-channel__value--masked"
      >{{ contacts.phone.value }}</span>
    </li>
  </ul>
</template>
