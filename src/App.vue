<template>
  <div class="page">
    <header class="hero">
      <p class="hero-label">TIXCRAFT TICKET HELPER</p>
      <h1>拓元售票準備助手</h1>
      <p class="hero-sub">開賣前準備到位，自己搶票快很多。</p>

      <div v-if="nextEvent" class="countdown-card">
        <p class="countdown-title">
          下一場開賣：{{ nextEvent.name }}
          <span class="countdown-date">{{ formatDateTime(nextEvent.saleAt) }}</span>
        </p>
        <div class="countdown" aria-live="off">
          <div class="countdown-unit"><strong>{{ countdown.days }}</strong><span>天</span></div>
          <div class="countdown-unit"><strong>{{ pad(countdown.hours) }}</strong><span>時</span></div>
          <div class="countdown-unit"><strong>{{ pad(countdown.minutes) }}</strong><span>分</span></div>
          <div class="countdown-unit"><strong>{{ pad(countdown.seconds) }}</strong><span>秒</span></div>
        </div>
        <a
          v-if="nextEvent.url"
          class="btn btn-light"
          :href="nextEvent.url"
          target="_blank"
          rel="noopener noreferrer"
        >前往售票頁面</a>
      </div>
      <div v-else class="countdown-card countdown-empty">
        <p>目前沒有即將開賣的活動，新增一場開始準備吧。</p>
      </div>
    </header>

    <main class="container">
      <section class="card">
        <div class="card-header">
          <h2>{{ editingId ? '編輯活動' : '新增活動' }}</h2>
          <button v-if="editingId" class="btn btn-ghost" type="button" @click="cancelEdit">取消編輯</button>
        </div>
        <form class="form" @submit.prevent="submitEvent">
          <label class="field field-wide">
            <span>活動名稱 *</span>
            <input v-model.trim="form.name" required placeholder="例如：某某演唱會 台北場" />
          </label>
          <label class="field">
            <span>場地</span>
            <input v-model.trim="form.venue" placeholder="例如：台北小巨蛋" />
          </label>
          <label class="field">
            <span>開賣時間 *</span>
            <input v-model="form.saleAt" type="datetime-local" required />
          </label>
          <label class="field field-wide">
            <span>售票連結</span>
            <input v-model.trim="form.url" type="url" placeholder="https://tixcraft.com/..." />
          </label>
          <label class="field">
            <span>想買張數</span>
            <input v-model.number="form.ticketCount" type="number" min="1" max="10" />
          </label>
          <template v-if="!editingId">
            <label class="field">
              <span>首選座位區（選填）</span>
              <input v-model.trim="form.firstSection" placeholder="例如：特區 A" />
            </label>
            <label class="field">
              <span>首選票價（選填）</span>
              <input v-model.number="form.firstPrice" type="number" min="0" step="1" placeholder="5800" />
            </label>
          </template>
          <label class="field field-wide">
            <span>備註</span>
            <textarea v-model.trim="form.notes" rows="2" placeholder="會員預售、取票方式、和誰一起去…"></textarea>
          </label>
          <div class="form-actions">
            <button class="btn btn-primary" type="submit">{{ editingId ? '儲存修改' : '新增活動' }}</button>
          </div>
        </form>
      </section>

      <section v-if="events.length === 0" class="card empty-state">
        <h2>還沒有追蹤中的活動</h2>
        <p>在上方新增你想買的活動，助手會自動幫你建立開賣前檢查清單，並在首頁倒數下一場開賣。</p>
      </section>

      <section
        v-for="event in sortedEvents"
        :key="event.id"
        class="card event-card"
        :class="{ 'is-archived': event.status === '封存' }"
      >
        <div class="event-head">
          <div>
            <h2 class="event-name">{{ event.name }}</h2>
            <p class="event-meta">
              <span v-if="event.venue">{{ event.venue }}・</span>
              開賣 {{ formatDateTime(event.saleAt) }}・{{ event.ticketCount }} 張
            </p>
            <p v-if="event.notes" class="event-notes">{{ event.notes }}</p>
          </div>
          <span class="status-badge" :data-status="event.status">{{ event.status }}</span>
        </div>

        <div class="event-actions">
          <a
            v-if="event.url"
            class="btn btn-small"
            :href="event.url"
            target="_blank"
            rel="noopener noreferrer"
          >售票頁面</a>
          <button class="btn btn-small btn-ghost" type="button" @click="toggleExpand(event.id)">
            {{ expandedId === event.id ? '收起詳情' : '座位／清單／紀錄' }}
          </button>
          <button class="btn btn-small btn-ghost" type="button" @click="startEdit(event)">編輯</button>
          <label class="status-select">
            <span class="sr-only">活動狀態</span>
            <select v-model="event.status" @change="save">
              <option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option>
            </select>
          </label>
          <button class="btn btn-small btn-danger-ghost" type="button" @click="deleteEvent(event)">刪除</button>
        </div>

        <div v-if="expandedId === event.id" class="event-detail">
          <!-- 座位／票價優先順序 -->
          <div class="detail-block">
            <h3>座位／票價優先順序</h3>
            <ol v-if="event.priorities.length" class="priority-list">
              <li v-for="(p, i) in event.priorities" :key="p.id">
                <span class="priority-rank">{{ i + 1 }}</span>
                <span class="priority-section">{{ p.section }}</span>
                <span class="priority-price">
                  NT$ {{ formatMoney(p.price) }}
                  <small>× {{ event.ticketCount }} 張 = NT$ {{ formatMoney(p.price * event.ticketCount) }}</small>
                </span>
                <span class="priority-actions">
                  <button type="button" class="icon-btn" :disabled="i === 0" aria-label="往上移" @click="movePriority(event, i, -1)">↑</button>
                  <button type="button" class="icon-btn" :disabled="i === event.priorities.length - 1" aria-label="往下移" @click="movePriority(event, i, 1)">↓</button>
                  <button type="button" class="icon-btn" aria-label="刪除此選項" @click="deletePriority(event, p.id)">✕</button>
                </span>
              </li>
            </ol>
            <p v-else class="muted">尚未設定，先想好首選和備案，開賣時不用猶豫。</p>
            <form class="inline-form" @submit.prevent="addPriority(event)">
              <input v-model.trim="priorityDraft[event.id].section" required placeholder="座位區，例如：看台區" aria-label="座位區" />
              <input v-model.number="priorityDraft[event.id].price" required type="number" min="0" step="1" placeholder="票價" aria-label="票價" />
              <button class="btn btn-small btn-primary" type="submit">加入</button>
            </form>
          </div>

          <!-- 開賣前檢查清單 -->
          <div class="detail-block">
            <div class="detail-head">
              <h3>開賣前檢查清單</h3>
              <span class="muted">{{ doneCount(event) }} / {{ event.checklist.length }} 完成</span>
            </div>
            <div class="progress" role="progressbar" :aria-valuenow="progressPercent(event)" aria-valuemin="0" aria-valuemax="100">
              <div class="progress-bar" :style="{ width: progressPercent(event) + '%' }"></div>
            </div>
            <ul class="checklist">
              <li v-for="item in event.checklist" :key="item.id">
                <label>
                  <input type="checkbox" v-model="item.done" @change="save" />
                  <span :class="{ done: item.done }">{{ item.text }}</span>
                </label>
                <button type="button" class="icon-btn" aria-label="刪除清單項目" @click="deleteChecklistItem(event, item.id)">✕</button>
              </li>
            </ul>
            <form class="inline-form" @submit.prevent="addChecklistItem(event)">
              <input v-model.trim="checklistDraft[event.id]" required placeholder="自訂檢查項目" aria-label="自訂檢查項目" />
              <button class="btn btn-small btn-primary" type="submit">加入</button>
              <button class="btn btn-small btn-ghost" type="button" @click="resetChecklist(event)">全部重置</button>
            </form>
          </div>

          <!-- 紀錄 -->
          <div class="detail-block">
            <h3>開賣當天紀錄</h3>
            <ul v-if="event.logs.length" class="log-list">
              <li v-for="log in event.logs" :key="log.id">
                <time>{{ formatDateTime(log.at) }}</time>
                <span>{{ log.text }}</span>
                <button type="button" class="icon-btn" aria-label="刪除紀錄" @click="deleteLog(event, log.id)">✕</button>
              </li>
            </ul>
            <p v-else class="muted">還沒有紀錄。排隊狀況、訂單資訊、結果都可以記在這裡。</p>
            <form class="inline-form" @submit.prevent="addLog(event)">
              <input v-model.trim="logDraft[event.id]" required placeholder="例如：12:01 進入選位，買到特區 A 2 張" aria-label="新增紀錄" />
              <button class="btn btn-small btn-primary" type="submit">記錄</button>
            </form>
          </div>
        </div>
      </section>

      <section class="card">
        <h2>開賣當天步驟</h2>
        <ol class="steps">
          <li>開賣前 15 分鐘：登入拓元帳號，確認會員資料與付款方式都沒問題。</li>
          <li>開賣前 5 分鐘：打開活動售票頁面，確認網路穩定，關閉不必要的分頁與下載。</li>
          <li>開賣時間到：重新整理頁面，點選場次後照座位優先順序選位，不要臨場猶豫。</li>
          <li>選好座位後盡快完成結帳；若首選售完，立刻改選下一個優先順序。</li>
          <li>付款完成後截圖或記下訂單編號，並回來把活動標記為「買到了」。</li>
          <li>沒買到也別灰心：留意清票與加場公告，把備案場次新增進來追蹤。</li>
        </ol>
      </section>

      <footer class="footer">
        <p>這是手動購票的準備工具，不會自動搶票，也不會繞過排隊或驗證機制。資料只存在你的瀏覽器（localStorage），清除瀏覽資料會一併刪除。</p>
      </footer>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'

const STORAGE_KEY = 'tixcraft-ticket-helper:v1'
const STATUSES = ['準備中', '買到了', '沒搶到', '封存']
const DEFAULT_CHECKLIST = [
  '登入拓元售票帳號',
  '確認付款方式（信用卡／轉帳）',
  '確認張數與座位優先順序',
  '網路與裝置準備（關閉下載、充飽電）',
  '想好備案場次與備選座位區',
]

const events = ref([])
const expandedId = ref(null)
const editingId = ref(null)
const now = ref(Date.now())
let timer = null

const emptyForm = () => ({
  name: '',
  venue: '',
  saleAt: '',
  url: '',
  ticketCount: 2,
  firstSection: '',
  firstPrice: null,
  notes: '',
})
const form = reactive(emptyForm())

// 每場活動的輸入草稿（以活動 id 為 key）
const priorityDraft = reactive({})
const checklistDraft = reactive({})
const logDraft = reactive({})

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

function ensureDrafts(event) {
  if (!priorityDraft[event.id]) priorityDraft[event.id] = { section: '', price: null }
  if (checklistDraft[event.id] === undefined) checklistDraft[event.id] = ''
  if (logDraft[event.id] === undefined) logDraft[event.id] = ''
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const data = JSON.parse(raw)
    if (data && Array.isArray(data.events)) {
      events.value = data.events
      events.value.forEach(ensureDrafts)
    }
  } catch {
    events.value = []
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, events: events.value }))
}

const sortedEvents = computed(() =>
  [...events.value].sort((a, b) => {
    const ta = a.saleAt ? new Date(a.saleAt).getTime() : Infinity
    const tb = b.saleAt ? new Date(b.saleAt).getTime() : Infinity
    return ta - tb
  }),
)

const nextEvent = computed(() => {
  const upcoming = events.value
    .filter((e) => e.status === '準備中' && e.saleAt && new Date(e.saleAt).getTime() > now.value)
    .sort((a, b) => new Date(a.saleAt) - new Date(b.saleAt))
  return upcoming[0] || null
})

const countdown = computed(() => {
  if (!nextEvent.value) return { days: 0, hours: 0, minutes: 0, seconds: 0 }
  let diff = Math.max(0, Math.floor((new Date(nextEvent.value.saleAt).getTime() - now.value) / 1000))
  const days = Math.floor(diff / 86400)
  diff -= days * 86400
  const hours = Math.floor(diff / 3600)
  diff -= hours * 3600
  const minutes = Math.floor(diff / 60)
  const seconds = diff - minutes * 60
  return { days, hours, minutes, seconds }
})

function pad(n) {
  return String(n).padStart(2, '0')
}

function formatDateTime(value) {
  if (!value) return '未設定'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '未設定'
  return d.toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function formatMoney(n) {
  return Number(n || 0).toLocaleString('zh-TW')
}

function submitEvent() {
  if (editingId.value) {
    const event = events.value.find((e) => e.id === editingId.value)
    if (event) {
      Object.assign(event, {
        name: form.name,
        venue: form.venue,
        saleAt: form.saleAt,
        url: form.url,
        ticketCount: form.ticketCount || 1,
        notes: form.notes,
      })
    }
    editingId.value = null
  } else {
    const event = {
      id: uid(),
      name: form.name,
      venue: form.venue,
      saleAt: form.saleAt,
      url: form.url,
      ticketCount: form.ticketCount || 1,
      notes: form.notes,
      status: '準備中',
      priorities:
        form.firstSection && form.firstPrice != null
          ? [{ id: uid(), section: form.firstSection, price: form.firstPrice }]
          : [],
      checklist: DEFAULT_CHECKLIST.map((text) => ({ id: uid(), text, done: false })),
      logs: [],
    }
    events.value.push(event)
    ensureDrafts(event)
    expandedId.value = event.id
  }
  Object.assign(form, emptyForm())
  save()
}

function startEdit(event) {
  editingId.value = event.id
  Object.assign(form, {
    name: event.name,
    venue: event.venue,
    saleAt: event.saleAt,
    url: event.url,
    ticketCount: event.ticketCount,
    firstSection: '',
    firstPrice: null,
    notes: event.notes,
  })
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function cancelEdit() {
  editingId.value = null
  Object.assign(form, emptyForm())
}

function deleteEvent(event) {
  if (!window.confirm(`確定要刪除「${event.name}」嗎？座位優先順序、清單與紀錄會一起刪除。`)) return
  events.value = events.value.filter((e) => e.id !== event.id)
  if (expandedId.value === event.id) expandedId.value = null
  if (editingId.value === event.id) cancelEdit()
  save()
}

function toggleExpand(id) {
  expandedId.value = expandedId.value === id ? null : id
}

function addPriority(event) {
  const draft = priorityDraft[event.id]
  if (!draft.section || draft.price == null) return
  event.priorities.push({ id: uid(), section: draft.section, price: draft.price })
  priorityDraft[event.id] = { section: '', price: null }
  save()
}

function movePriority(event, index, delta) {
  const target = index + delta
  if (target < 0 || target >= event.priorities.length) return
  const [item] = event.priorities.splice(index, 1)
  event.priorities.splice(target, 0, item)
  save()
}

function deletePriority(event, id) {
  event.priorities = event.priorities.filter((p) => p.id !== id)
  save()
}

function addChecklistItem(event) {
  const text = checklistDraft[event.id]
  if (!text) return
  event.checklist.push({ id: uid(), text, done: false })
  checklistDraft[event.id] = ''
  save()
}

function deleteChecklistItem(event, id) {
  event.checklist = event.checklist.filter((item) => item.id !== id)
  save()
}

function resetChecklist(event) {
  event.checklist.forEach((item) => {
    item.done = false
  })
  save()
}

function doneCount(event) {
  return event.checklist.filter((item) => item.done).length
}

function progressPercent(event) {
  if (!event.checklist.length) return 0
  return Math.round((doneCount(event) / event.checklist.length) * 100)
}

function addLog(event) {
  const text = logDraft[event.id]
  if (!text) return
  event.logs.unshift({ id: uid(), text, at: new Date().toISOString() })
  logDraft[event.id] = ''
  save()
}

function deleteLog(event, id) {
  event.logs = event.logs.filter((log) => log.id !== id)
  save()
}

onMounted(() => {
  load()
  timer = setInterval(() => {
    now.value = Date.now()
  }, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>
