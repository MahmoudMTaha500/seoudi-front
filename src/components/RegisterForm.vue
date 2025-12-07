<template>
  <div class="auth-card">
    <h1>Register</h1>
    <form @submit.prevent="handleRegister">
      <div class="form-group">
        <label>Name</label>
        <input v-model="name" type="text" required placeholder="Enter your name" />
      </div>
      <div class="form-group">
        <label>Email</label>
        <input v-model="email" type="email" required placeholder="Enter your email" />
      </div>
      <div class="form-group">
        <label>Password</label>
        <input v-model="password" type="password" required minlength="8" placeholder="Enter your password (min 8 characters)" />
      </div>
      <div v-if="error" class="error-message">{{ error }}</div>
      <button type="submit" :disabled="loading" class="btn-primary">{{ loading ? 'Registering...' : 'Register' }}</button>
      <p class="auth-link">
        Already have an account?
        <RouterLink to="/login">Login here</RouterLink>
      </p>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const name = ref('')
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function handleRegister() {
  error.value = ''
  loading.value = true

  const result = await authStore.register(name.value, email.value, password.value)

  if (result.success) {
    router.push('/documents')
  } else {
    error.value = result.message || 'Registration failed'
  }

  loading.value = false
}
</script>
