<template>
  <div class="documents-container">
    <header class="header">
      <h1>My Documents</h1>
      <div class="header-actions">
        <span class="user-name">{{ authStore.user?.name }}</span>
        <button @click="handleLogout" class="btn-secondary">Logout</button>
        <button @click="showCreateModal = true" class="btn-primary">New Document</button>
      </div>
    </header>

    <div class="documents-list">
      <div v-if="loading" class="loading">Loading documents...</div>
      <div v-else-if="documents.length === 0" class="empty-state">
        <p>No documents yet. Create your first document!</p>
      </div>
      <div v-else class="documents-grid">
        <div
          v-for="doc in documents"
          :key="doc.id"
          class="document-card"
          @click="openDocument(doc.id)"
        >
          <h3>{{ doc.title }}</h3>
          <p class="document-meta">
            Created by {{ doc.user?.name }} • {{ formatDate(doc.created_at) }}
          </p>
          <div class="collaborators">
            <span v-for="collab in doc.collaborators" :key="collab.id" class="collab-badge">
              {{ collab.user?.name }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Document Modal -->
    <div v-if="showCreateModal" class="modal-overlay" @click="showCreateModal = false">
      <div class="modal-content" @click.stop>
        <h2>Create New Document</h2>
        <form @submit.prevent="createDocument">
          <div class="form-group">
            <label>Document Title</label>
            <input
              v-model="newDocumentTitle"
              type="text"
              required
              placeholder="Enter document title"
              autofocus
            />
          </div>
          <div class="modal-actions">
            <button type="button" @click="showCreateModal = false" class="btn-secondary">
              Cancel
            </button>
            <button type="submit" :disabled="creating" class="btn-primary">
              {{ creating ? 'Creating...' : 'Create' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import api from '@/services/api'

const router = useRouter()
const authStore = useAuthStore()

const documents = ref<any[]>([])
const loading = ref(true)
const showCreateModal = ref(false)
const newDocumentTitle = ref('')
const creating = ref(false)

onMounted(async () => {
  await fetchDocuments()
})

async function fetchDocuments() {
  try {
    loading.value = true
    const response = await api.get('/documents')
    if (response.data.success) {
      documents.value = response.data.documents
    }
  } catch (error) {
    console.error('Failed to fetch documents:', error)
  } finally {
    loading.value = false
  }
}

async function createDocument() {
  if (!newDocumentTitle.value.trim()) return

  try {
    creating.value = true
    const response = await api.post('/documents', {
      title: newDocumentTitle.value,
      content: ''
    })

    if (response.data.success) {
      showCreateModal.value = false
      newDocumentTitle.value = ''
      await fetchDocuments()
      router.push(`/documents/${response.data.document.id}`)
    }
  } catch (error) {
    console.error('Failed to create document:', error)
  } finally {
    creating.value = false
  }
}

function openDocument(id: number) {
  router.push(`/documents/${id}`)
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString()
}

async function handleLogout() {
  await authStore.logout()
  router.push('/login')
}
</script>


