<template>
  <div class="editor-container">
    <header class="editor-header">
      <div class="header-left">
        <RouterLink to="/documents" class="back-btn">← Back</RouterLink>
        <input
          v-if="documentStore.currentDocument"
          v-model="title"
          @blur="saveTitle"
          @keyup.enter="saveTitle"
          class="title-input"
          placeholder="Document Title"
        />
      </div>
      <div class="header-right">
        <div class="collaborators-list">
          <span
            v-for="collab in documentStore.collaborators"
            :key="collab.id"
            class="collaborator-badge"
            :title="collab.name"
          >
            {{ collab.name.charAt(0).toUpperCase() }}
          </span>
        </div>
        <button @click="showVersions = !showVersions" class="btn-secondary">
          History
        </button>
        <button @click="handleDelete" class="btn-danger" v-if="isOwner">
          Delete
        </button>
      </div>
    </header>

    <div class="editor-content">
      <div class="editor-main">
        <div v-if="documentStore.loading" class="loading">Loading document...</div>
        <div v-else class="editor-wrapper">
          <textarea
            ref="editorRef"
            v-model="content"
            @input="handleContentChange"
            class="document-editor"
            placeholder="Start typing your document..."
          ></textarea>
        </div>
      </div>

      <!-- Versions Sidebar -->
      <div v-if="showVersions" class="versions-sidebar">
        <div class="sidebar-header">
          <h3>Version History</h3>
          <button @click="showVersions = false" class="close-btn">×</button>
        </div>
        <div class="versions-list">
          <div
            v-for="version in documentStore.versions"
            :key="version.id"
            class="version-item"
            @click="loadVersion(version)"
          >
            <div class="version-meta">
              <strong>{{ version.user?.name }}</strong>
              <span class="version-date">{{ formatDate(version.created_at) }}</span>
            </div>
            <div class="version-preview">
              {{ truncate(version.content, 100) }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDocumentStore } from '@/stores/document'
import { useAuthStore } from '@/stores/auth'
import { connectSocket, disconnectSocket } from '@/services/websocket'
import api from '@/services/api'

const route = useRoute()
const router = useRouter()
const documentStore = useDocumentStore()
const authStore = useAuthStore()

const editorRef = ref<HTMLTextAreaElement | null>(null)
const content = ref('')
const title = ref('')
const showVersions = ref(false)
const saveTimeout = ref<number | null>(null)

const documentId = computed(() => parseInt(route.params.id as string))
const isOwner = computed(() => {
  return documentStore.currentDocument?.user_id === authStore.user?.id
})

onMounted(async () => {
  // Connect socket
  if (authStore.token) {
    connectSocket(authStore.token)
  }

  // Fetch document
  const success = await documentStore.fetchDocument(documentId.value)
  if (!success) {
    router.push('/documents')
    return
  }

  // Initialize content and title
  if (documentStore.currentDocument) {
    content.value = documentStore.currentDocument.content || ''
    title.value = documentStore.currentDocument.title || ''
  }

  // Setup socket listeners
  documentStore.setupSocketListeners(documentId.value)

  // Watch for external updates
  watch(
    () => documentStore.currentDocument,
    (newDoc) => {
      if (newDoc && newDoc.id === documentId.value) {
        // Only update if content actually changed (to avoid cursor jumping)
        if (newDoc.content !== content.value && Math.abs(newDoc.content.length - content.value.length) > 5) {
          content.value = newDoc.content
        }
        title.value = newDoc.title
      }
    },
    { deep: true }
  )
})

onUnmounted(() => {
  documentStore.cleanupSocketListeners(documentId.value)
  disconnectSocket()
  if (saveTimeout.value) {
    clearTimeout(saveTimeout.value)
  }
})

function handleContentChange() {
  // Debounce save
  if (saveTimeout.value) {
    clearTimeout(saveTimeout.value)
  }

  saveTimeout.value = window.setTimeout(() => {
    saveContent()
  }, 1000) // Save after 1 second of inactivity
}

async function saveContent() {
  if (!documentStore.currentDocument) return

  await documentStore.updateDocument(documentId.value, {
    content: content.value
  })
}

async function saveTitle() {
  if (!documentStore.currentDocument) return

  await documentStore.updateDocument(documentId.value, {
    title: title.value
  })
}

function loadVersion(version: any) {
  if (confirm('Load this version? Current changes will be lost.')) {
    content.value = version.content
    saveContent()
  }
}

async function handleDelete() {
  if (!confirm('Are you sure you want to delete this document?')) return

  try {
    await api.delete(`/documents/${documentId.value}`)
    router.push('/documents')
  } catch (error) {
    console.error('Failed to delete document:', error)
    alert('Failed to delete document')
  }
}

function formatDate(date: string) {
  return new Date(date).toLocaleString()
}

function truncate(text: string, length: number) {
  return text.length > length ? text.substring(0, length) + '...' : text
}
</script>


