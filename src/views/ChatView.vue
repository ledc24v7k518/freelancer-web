<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api'
import { useAuth } from '../stores/auth'
import { useChat } from '../stores/chat'
import { useToast } from '../stores/toast'
import Avatar from '../components/Avatar.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuth()
const chat = useChat()
const toast = useToast()

const conversations = ref([])
const listLoading = ref(true)
const current = ref(null)
const messages = ref([])
const threadLoading = ref(false)
const threadError = ref('')
const draft = ref('')
const sending = ref(false)
const box = ref(null)

const activeId = computed(() => (route.params.id ? Number(route.params.id) : null))
const lastId = computed(() => (messages.value.length ? messages.value[messages.value.length - 1].id : 0))
let listTimer = null
let msgTimer = null

const timeVN = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  const today = new Date()
  return d.toDateString() === today.toDateString()
    ? d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('vi-VN') + ' ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
}

function scrollDown() {
  nextTick(() => { if (box.value) box.value.scrollTop = box.value.scrollHeight })
}

async function loadList() {
  try {
    conversations.value = (await api('/api/conversations', { query: { perPage: 50 } })).data
  } catch (e) {
    if (listLoading.value) toast.error(e.message)
  } finally {
    listLoading.value = false
  }
}

async function openThread() {
  clearInterval(msgTimer)
  current.value = null
  messages.value = []
  threadError.value = ''
  if (!activeId.value) return
  threadLoading.value = true
  try {
    current.value = (await api(`/api/conversations/${activeId.value}`)).conversation
    messages.value = (await api(`/api/conversations/${activeId.value}/messages`)).data
    scrollDown()
    chat.refresh()
    loadList()
    msgTimer = setInterval(poll, 4000)
  } catch (e) {
    threadError.value = e.message
  } finally {
    threadLoading.value = false
  }
}

// Polling: chỉ lấy các tin có id lớn hơn tin cuối đang hiển thị.
async function poll() {
  if (document.hidden || !activeId.value) return
  const id = activeId.value
  try {
    const res = await api(`/api/conversations/${id}/messages`, { query: { after: lastId.value } })
    if (id !== activeId.value || !res.data.length) return
    const known = new Set(messages.value.map((m) => m.id))
    const fresh = res.data.filter((m) => !known.has(m.id))
    if (!fresh.length) return
    messages.value.push(...fresh)
    scrollDown()
    chat.refresh()
    loadList()
  } catch { /* lần poll sau sẽ thử lại */ }
}

async function send() {
  const body = draft.value.trim()
  if (!body || sending.value) return
  sending.value = true
  try {
    const res = await api(`/api/conversations/${activeId.value}/messages`, { method: 'POST', body: { body } })
    draft.value = ''
    if (!messages.value.some((m) => m.id === res.message.id)) messages.value.push(res.message)
    scrollDown()
    loadList()
  } catch (e) {
    toast.error(e.message)
  } finally {
    sending.value = false
  }
}

function onKey(e) {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send() }
}

watch(activeId, openThread)
onMounted(() => {
  loadList()
  openThread()
  listTimer = setInterval(() => { if (!document.hidden) loadList() }, 8000)
})
onUnmounted(() => { clearInterval(listTimer); clearInterval(msgTimer) })
</script>

<template>
  <div class="page-head"><div><h1>Tin nhắn</h1></div></div>

  <div class="chat card" :class="{ 'has-thread': activeId }">
    <aside class="chat-list">
      <div v-if="listLoading" class="spinner" role="status" aria-label="Đang tải"></div>
      <div v-else-if="!conversations.length" class="empty" style="padding: 36px 16px">
        <p style="margin: 0">Chưa có cuộc trò chuyện nào.</p>
        <p class="hint" style="margin: 8px 0 0">{{ auth.isEmployer ? 'Mở hồ sơ một Freelancer và bấm “Nhắn tin”.' : 'Mở hồ sơ doanh nghiệp hoặc dự án và bấm “Nhắn tin”.' }}</p>
      </div>
      <ul v-else>
        <li v-for="c in conversations" :key="c.id">
          <router-link :to="`/messages/${c.id}`" class="chat-item" :class="{ active: c.id === activeId, unread: c.unreadCount }">
            <Avatar :src="c.other?.avatarUrl" :name="c.other?.name || '?'" :size="42" />
            <span class="chat-meta">
              <span class="chat-top"><b>{{ c.other?.name }}</b><small>{{ timeVN(c.lastMessageAt) }}</small></span>
              <span class="chat-last">{{ c.lastMessage?.senderId === auth.user.id ? 'Bạn: ' : '' }}{{ c.lastMessage?.body }}</span>
            </span>
            <span v-if="c.unreadCount" class="badge-count">{{ c.unreadCount }}</span>
          </router-link>
        </li>
      </ul>
    </aside>

    <section class="chat-thread">
      <div v-if="!activeId" class="empty chat-placeholder"><h3>Chọn một cuộc trò chuyện</h3><p>Tin nhắn mới tự động cập nhật sau vài giây.</p></div>
      <div v-else-if="threadLoading" class="spinner" role="status" aria-label="Đang tải"></div>
      <div v-else-if="threadError" class="empty chat-placeholder"><h3>{{ threadError }}</h3><router-link to="/messages" class="btn btn-ghost">Quay lại</router-link></div>
      <template v-else-if="current">
        <header class="chat-head">
          <router-link to="/messages" class="chat-back" aria-label="Về danh sách">‹</router-link>
          <Avatar :src="current.other?.avatarUrl" :name="current.other?.name || '?'" :size="36" />
          <router-link :to="current.other?.role === 'freelancer' ? `/freelancers/${current.other.id}` : `/companies/${current.other?.id}`"><b>{{ current.other?.name }}</b></router-link>
          <small class="hint">{{ current.other?.role === 'freelancer' ? 'Freelancer' : 'Doanh nghiệp' }}</small>
        </header>
        <div ref="box" class="chat-msgs">
          <p v-if="!messages.length" class="hint" style="text-align: center">Hãy gửi tin nhắn đầu tiên.</p>
          <div v-for="m in messages" :key="m.id" class="msg" :class="{ mine: m.senderId === auth.user.id }">
            <div class="bubble">{{ m.body }}</div>
            <small>{{ timeVN(m.createdAt) }}<template v-if="m.senderId === auth.user.id && m.readAt"> · Đã xem</template></small>
          </div>
        </div>
        <form class="chat-form" @submit.prevent="send">
          <textarea v-model="draft" class="textarea" rows="1" maxlength="2000" placeholder="Nhập tin nhắn…" title="Enter để gửi, Shift+Enter xuống dòng" aria-label="Nội dung tin nhắn" @keydown="onKey"></textarea>
          <button class="btn btn-primary" :disabled="sending || !draft.trim()">Gửi</button>
        </form>
      </template>
    </section>
  </div>
</template>
