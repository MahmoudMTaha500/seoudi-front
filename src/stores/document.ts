import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/services/api'
import { getSocket } from '@/services/websocket'

export const useDocumentStore = defineStore('document', () => {
  const currentDocument = ref<any>(null)
  const collaborators = ref<any[]>([])
  const versions = ref<any[]>([])
  const loading = ref(false)

  async function fetchDocument(id: number) {
    try {
      loading.value = true
      const response = await api.get(`/documents/${id}`)
      if (response.data.success) {
        currentDocument.value = response.data.document
        await fetchCollaborators(id)
        await fetchVersions(id)
      }
      return response.data.success
    } catch (error) {
      console.error('Failed to fetch document:', error)
      return false
    } finally {
      loading.value = false
    }
  }

  async function updateDocument(id: number, data: { title?: string; content?: string }) {
    try {
      const response = await api.put(`/documents/${id}`, data)
      if (response.data.success) {
        currentDocument.value = response.data.document
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to update document:', error)
      return false
    }
  }

  async function fetchCollaborators(id: number) {
    try {
      const response = await api.get(`/documents/${id}/collaborators`)
      if (response.data.success) {
        collaborators.value = response.data.collaborators
      }
    } catch (error) {
      console.error('Failed to fetch collaborators:', error)
    }
  }

  async function fetchVersions(id: number) {
    try {
      const response = await api.get(`/documents/${id}/versions`)
      if (response.data.success) {
        versions.value = response.data.versions
      }
    } catch (error) {
      console.error('Failed to fetch versions:', error)
    }
  }

  function updateDocumentFromSocket(documentData: any) {
    if (currentDocument.value && currentDocument.value.id === documentData.id) {
      currentDocument.value = { ...currentDocument.value, ...documentData }
    }
  }

  function addCollaborator(user: any) {
    if (!collaborators.value.find(c => c.id === user.id)) {
      collaborators.value.push(user)
    }
  }

  function removeCollaborator(userId: number) {
    collaborators.value = collaborators.value.filter(c => c.id !== userId)
  }

  function setupSocketListeners(documentId: number) {
    const socket = getSocket()
    if (!socket) return

    socket.emit('join-document', documentId)

    socket.on('document.updated', (data: any) => {
      updateDocumentFromSocket(data.document)
    })

    socket.on('user.joined', (data: any) => {
      addCollaborator(data.user)
    })

    socket.on('user.left', (data: any) => {
      removeCollaborator(data.user.id)
    })
  }

  function cleanupSocketListeners(documentId: number) {
    const socket = getSocket()
    if (!socket) return

    socket.emit('leave-document', documentId)
    socket.off('document.updated')
    socket.off('user.joined')
    socket.off('user.left')
  }

  return {
    currentDocument,
    collaborators,
    versions,
    loading,
    fetchDocument,
    updateDocument,
    fetchCollaborators,
    fetchVersions,
    setupSocketListeners,
    cleanupSocketListeners
  }
})

