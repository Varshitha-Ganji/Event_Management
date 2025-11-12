import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// === REPLACE these with your Supabase project values ===
const SUPABASE_URL = 'https://YOUR_PROJECT.supabase.co'
const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY'
// =======================================================

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Helpers
const $ = (sel) => document.querySelector(sel)
const $$ = (sel) => document.querySelectorAll(sel)

// Auth helpers
async function updateAuthUI() {
  const user = supabase.auth.getUser ? (await supabase.auth.getUser()).data.user : null
  const authLink = document.getElementById('authLink') || document.getElementById('authLink2') || document.getElementById('authLink3')
  if (authLink) authLink.textContent = user ? 'Logout' : 'Login'
  if (authLink && user) authLink.onclick = async (e) => { e.preventDefault(); await supabase.auth.signOut(); location.href='index.html' }
}

// UI init on load
document.addEventListener('DOMContentLoaded', async () => {
  await updateAuthUI()
  const path = location.pathname.split('/').pop()

  if (path === '' || path === 'index.html') {
    loadEvents()
  } else if (path === 'login.html') {
    setupAuthForms()
  } else if (path === 'create.html') {
    setupCreateForm()
  } else if (path === 'feedback.html') {
    setupFeedback()
  } else if (path === 'event.html') {
    showEventDetail()
  }
})

// Load events and render
async function loadEvents() {
  const eventsDiv = $('#events')
  eventsDiv.innerHTML = '<p>Loading...</p>'
  const { data, error } = await supabase.from('events').select('*').order('id', { ascending: false })
  if (error) { eventsDiv.innerHTML = '<p>Error loading events.</p>'; console.error(error); return }
  eventsDiv.innerHTML = ''
  const tmpl = document.getElementById('eventCard')
  data.forEach(ev => {
    const node = tmpl.content.cloneNode(true)
    node.querySelector('.thumb').src = ev.image_url || 'https://via.placeholder.com/400x200?text=No+Image'
    node.querySelector('.title').textContent = ev.title
    node.querySelector('.when').textContent = (ev.date || '') + ' ' + (ev.time || '')
    node.querySelector('.where').textContent = ev.venue || ''
    node.querySelector('.viewBtn').onclick = () => { location.href = `event.html?id=${ev.id}` }
    node.querySelector('.bookBtn').onclick = () => bookEvent(ev.id)
    eventsDiv.appendChild(node)
  })
}

// Auth forms
function setupAuthForms() {
  const loginForm = $('#loginForm')
  const signupForm = $('#signupForm')
  const msg = $('#msg')

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault()
    const email = $('#loginEmail').value
    const password = $('#loginPass').value
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { msg.textContent = 'Login error: ' + error.message; return }
    msg.textContent = 'Logged in! Redirecting...'; setTimeout(()=>location.href='index.html',800)
  })

  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault()
    const name = $('#signupName').value
    const email = $('#signupEmail').value
    const password = $('#signupPass').value
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) { msg.textContent = 'Sign up error: ' + error.message; return }
    // Optionally store profile in "users" table
    if (data && data.user) {
      await supabase.from('users').upsert({ id: data.user.id, name: name, email: email })
    }
    msg.textContent = 'Registered! Check email for confirmation. Redirecting...'; setTimeout(()=>location.href='index.html',1200)
  })
}

// Create event form & upload
function setupCreateForm() {
  const form = $('#createForm')
  const msg = $('#createMsg')
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const title = $('#title').value
    const description = $('#description').value
    const venue = $('#venue').value
    const date = $('#date').value
    const time = $('#time').value
    const file = $('#image').files[0]

    // require auth
    const { data: userData } = await supabase.auth.getUser()
    const user = userData.user
    if (!user) { msg.textContent = 'Please login to create events.'; return }

    let imageUrl = ''
    if (file) {
      const fileName = `${Date.now()}-${file.name}`
      const { data, error: upErr } = await supabase.storage.from('event-images').upload(fileName, file)
      if (upErr) { console.error(upErr); msg.textContent = 'Image upload failed'; return }
      const { data: publicUrl } = supabase.storage.from('event-images').getPublicUrl(fileName)
      imageUrl = publicUrl.publicUrl
    }

    const { error } = await supabase.from('events').insert([{ title, description, venue, date, time, image_url: imageUrl, created_by: user.id }])
    if (error) { console.error(error); msg.textContent = 'Error creating event'; return }
    msg.textContent = 'Event created! Redirecting...'; setTimeout(()=>location.href='index.html',800)
  })
}

// Book event
async function bookEvent(eventId) {
  const { data: userData } = await supabase.auth.getUser()
  const user = userData.user
  if (!user) { alert('Please login to book an event.'); location.href='login.html'; return }
  const { error } = await supabase.from('bookings').insert([{ user_id: user.id, event_id: eventId }])
  if (error) { alert('Booking failed'); console.error(error); return }
  alert('Booking successful!')
}

// Show event detail page
async function showEventDetail() {
  const params = new URLSearchParams(location.search)
  const id = params.get('id')
  const container = $('#eventDetail')
  container.innerHTML = '<p>Loading...</p>'
  const { data, error } = await supabase.from('events').select('*').eq('id', id).single()
  if (error) { container.innerHTML = '<p>Event not found</p>'; return }
  container.innerHTML = `
    <div class="card">
      <img class="thumb" src="${data.image_url || 'https://via.placeholder.com/800x400?text=No+Image'}" />
      <div class="card-body">
        <h2 class="title">${data.title}</h2>
        <p class="when">${data.date || ''} ${data.time || ''}</p>
        <p class="where">${data.venue || ''}</p>
        <p>${data.description || ''}</p>
        <div class="actions">
          <button id="bookNow">Book Now</button>
          <button id="viewBookings" class="secondary">View Bookings</button>
        </div>
        <div id="bookingList"></div>
      </div>
    </div>
    <hr/>
    <h3>Feedback for this event</h3>
    <form id="eventFeedback" class="stack">
      <textarea id="eventFbMsg" placeholder="Your feedback"></textarea>
      <button type="submit">Send Feedback</button>
    </form>
    <ul id="eventFbList"></ul>
  `

  $('#bookNow').onclick = () => bookEvent(data.id)
  $('#viewBookings').onclick = async () => {
    const { data: bk, error: be } = await supabase.from('bookings').select('id, user_id, users(name)').eq('event_id', data.id).order('id',{ascending:false})
    // Note: requires a view or foreign key - for simple demo we fetch bookings only
    if (be) { console.error(be); return }
    const list = document.getElementById('bookingList')
    list.innerHTML = '<h4>Bookings:</h4><ul>' + (bk.map(b => `<li>${b.user_id}</li>`).join('') || '<li>No bookings yet</li>') + '</ul>'
  }

  // feedback for event
  const fbForm = document.getElementById('eventFeedback')
  fbForm.addEventListener('submit', async (e) => {
    e.preventDefault()
    const msg = document.getElementById('eventFbMsg').value
    const { data: userData } = await supabase.auth.getUser()
    const user = userData.user
    await supabase.from('feedback').insert([{ user_id: user ? user.id : null, event_id: data.id, message: msg }])
    loadEventFeedbacks(data.id)
    fbForm.reset()
  })
  loadEventFeedbacks(data.id)
}

async function loadEventFeedbacks(eventId) {
  const { data } = await supabase.from('feedback').select('*').eq('event_id', eventId).order('id',{ascending:false})
  const ul = document.getElementById('eventFbList')
  if (!ul) return
  ul.innerHTML = data.map(f => `<li>${f.message} ${f.user_id ? '(by user)' : ''}</li>`).join('') || '<li>No feedback yet</li>'
}

// Feedback page
async function setupFeedback() {
  const form = $('#feedbackForm')
  const list = $('#fbList')
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const msg = $('#fbMessage').value
    const { data: userData } = await supabase.auth.getUser()
    const user = userData.user
    await supabase.from('feedback').insert([{ user_id: user ? user.id : null, message: msg }])
    $('#fbMessage').value = ''
    loadFeedbacks()
  })
  loadFeedbacks()
}

async function loadFeedbacks() {
  const { data } = await supabase.from('feedback').select('*').order('id',{ascending:false})
  const list = $('#fbList')
  list.innerHTML = data.map(f => `<li>${f.message} ${f.user_id ? '(by user)' : ''}</li>`).join('') || '<li>No feedback</li>'
}
