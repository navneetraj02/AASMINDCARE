import { initBrainScene } from './brain3d.js';

/* =====================================================================
   1. HERO PHOTOREALISTIC 360° LILAC 3D BRAIN + NEURONS & SPARKS
   ===================================================================== */
const brainCanvas = document.getElementById('brainCanvas');
const brainApi = brainCanvas ? initBrainScene(brainCanvas) : null;

document.getElementById('resetBrainBtn')?.addEventListener('click', () => {
  brainApi?.resetView();
  showToast('3D brain view reset');
});

/* Navigation, scroll progress, and section motion */
const siteHeader = document.getElementById('siteHeader');
const heroZoomStage = document.getElementById('heroZoomStage');
const progressBar = document.getElementById('scrollProgressBar');
const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
const sections = navLinks
  .map((a) => {
    const href = a.getAttribute('href') || '';
    return href.startsWith('#') ? document.querySelector(href) : null;
  })
  .filter(Boolean);

/* Smooth scroll-linked zoom-in / zoom-out motion graphics for every section */
const motionContainers = Array.from(document.querySelectorAll('main > section > .container'));
motionContainers.forEach((el) => el.classList.add('motion-section-inner'));

function updateScrollMotion() {
  const scrollY = window.scrollY || 0;
  const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  if (progressBar) {
    progressBar.style.width = `${Math.min(100, (scrollY / docH) * 100).toFixed(1)}%`;
  }

  siteHeader?.classList.toggle('scrolled', scrollY > 36);
  const pos = scrollY + 200;
  let current = sections[0];
  for (const sec of sections) {
    if (sec.offsetTop <= pos) current = sec;
  }
  navLinks.forEach((a) => {
    const href = a.getAttribute('href') || '';
    if (href.startsWith('#')) {
      a.classList.toggle('active', href === `#${current?.id}`);
    }
  });

  // Scale and fade the hero block while scrolling down toward #about
  const vh = window.innerHeight || 800;
  if (heroZoomStage) {
    const heroProg = Math.min(1.0, Math.max(0.0, scrollY / (vh * 0.78)));
    const heroScale = 1.0 - heroProg * 0.68; // 1.0 -> 0.32 complete zoom-out!
    const heroOp = Math.max(0, 1.0 - heroProg * 1.18);
    const heroY = -heroProg * 72;
    heroZoomStage.style.transform =
      heroProg < 0.005 ? 'none' : `translate3d(0, ${heroY.toFixed(1)}px, 0) scale(${heroScale.toFixed(3)})`;
    heroZoomStage.style.opacity = heroOp.toFixed(3);
  }

  // Scroll-linked zoom and vertical offset on visible sections
  const vCenter = vh * 0.5;
  motionContainers.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.bottom < -vh * 0.7 || rect.top > vh * 1.7) return;
    const elCenter = rect.top + rect.height * 0.5;
    const signed = (elCenter - vCenter) / Math.max(vh, 600);
    const dist = Math.min(1.0, Math.abs(signed));
    // Noticeable zoom from 0.85 -> 1.0 -> 0.85 with smooth vertical glide
    const scale = 1.0 - dist * 0.14;
    const shiftY = signed * 38;
    if (dist < 0.04) {
      el.style.transform = 'translate3d(0, 0, 0) scale(1)';
    } else {
      el.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
    }
  });
}

let scrollTick = false;
window.addEventListener(
  'scroll',
  () => {
    if (!scrollTick) {
      requestAnimationFrame(() => {
        updateScrollMotion();
        scrollTick = false;
      });
      scrollTick = true;
    }
  },
  { passive: true }
);
updateScrollMotion();

/* Backlight hover position on glass cards */
document.querySelectorAll('.glass-hover').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    card.style.setProperty('--mx', `${x.toFixed(1)}%`);
    card.style.setProperty('--my', `${y.toFixed(1)}%`);
  });
});

const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const mobileDrawer = document.getElementById('mobileDrawer');
mobileMenuBtn?.addEventListener('click', () => {
  mobileDrawer?.classList.toggle('open');
});
mobileDrawer?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => mobileDrawer.classList.remove('open'));
});

/* Scroll reveal observer */
const revealEls = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
      } else {
        // Re-arm animation smoothly when element leaves viewport so scrolling replays visibly!
        entry.target.classList.remove('is-visible');
      }
    });
  },
  { threshold: 0.02, rootMargin: '80px 0px 80px 0px' }
);
revealEls.forEach((el) => revealObserver.observe(el));

/* Healing process step details */
const stepData = {
  1: {
    tag: 'Step 01 · Discovery',
    title: 'Understanding & Discovery (CBT)',
    body: 'First sessions focus on clarity. You share what has been happening lately, and we identify recurring triggers and thought patterns keeping stress going.',
    items: [
      'Initial intake and personal history at your pace',
      'Mapping stressors, triggers, and thought habits',
      'Agreeing on clear, realistic goals',
    ],
  },
  2: {
    tag: 'Step 02 · Care Plan',
    title: 'Personalized Care Plan',
    body: 'Instead of using a rigid template, Dr. Sukhpreet puts together a practical plan based on your schedule, priorities, and comfort level.',
    items: [
      'Targeted strategies for anxiety, low mood, or burnout',
      'Flexible weekly or bi-weekly sessions',
      'Simple grounding exercises for stressful moments',
    ],
  },
  3: {
    tag: 'Step 03 · Therapy',
    title: 'Guided Therapy Sessions',
    body: 'Across regular sessions, you work through tough experiences and build practical skills you can apply directly between appointments.',
    items: [
      'CBT and mindfulness-based tools',
      'Careful pacing for heavy or traumatic topics',
      'Short exercises between sessions when helpful',
    ],
  },
  4: {
    tag: 'Step 04 · Growth',
    title: 'Lasting Growth & Balance',
    body: 'As things improve, the focus shifts to maintaining progress, setting better boundaries, and handling future setbacks with confidence.',
    items: [
      'Healthier routines and interpersonal boundaries',
      'Personal plan for spotting early warning signs',
      'Optional follow-up check-ins when needed',
    ],
  },
};

document.querySelectorAll('[data-step]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const info = stepData[btn.dataset.step];
    if (!info) return;
    document.getElementById('stepModalTag').textContent = info.tag;
    document.getElementById('stepModalTitle').textContent = info.title;
    document.getElementById('stepModalBody').textContent = info.body;
    const ul = document.getElementById('stepModalList');
    ul.innerHTML = info.items.map((t) => `<li>${t}</li>`).join('');
    openModal('stepModal');
  });
});

/* =====================================================================
   5. EXPANDED MENTAL HEALTH SELF-CHECKS SUITE (Mood, GAD-2, PHQ-2, Burnout)
   ===================================================================== */
const moodFeedback = {
  calm: 'Good to hear you are feeling steady today. Simple routines and proper rest help keep it that way.',
  hopeful: 'That is a helpful place to be. Small, consistent steps make it easier to keep momentum going.',
  tired: 'Ongoing tiredness can build up quietly when you push through stress. Taking real breaks without guilt matters.',
  anxious: 'Worry gets loud when your brain expects trouble. Slow exhales and writing things down can help take the edge off.',
  overwhelmed: 'Carrying a lot on your own gets exhausting. Talking it through with someone neutral can make the next step clearer.',
};

document.getElementById('openMoodModalBtn')?.addEventListener('click', () => openModal('moodModal'));
document.getElementById('openBioModalBtn')?.addEventListener('click', () => openModal('bioModal'));
document.getElementById('openWelcomeModalBtn')?.addEventListener('click', () => openModal('welcomeModal'));

// Tab switching
document.querySelectorAll('.sc-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.sc-tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.sc-panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`panel-${tab.dataset.tab}`)?.classList.add('active');
  });
});

document.querySelectorAll('.mood-opt').forEach((opt) => {
  opt.addEventListener('click', () => {
    document.querySelectorAll('.mood-opt').forEach((b) => b.classList.remove('active'));
    opt.classList.add('active');
    const box = document.getElementById('moodResultBox');
    box.textContent = moodFeedback[opt.dataset.mood] || '';
    box.classList.add('show');
  });
});

const screeningAnswers = { gad2: {}, phq2: {}, burnout: {} };
const screeningMeta = {
  gad2: { total: 2, box: 'gad2ResultBox', cutoff: 3, low: 'Your answers point to mild recent worry. Keep up habits that help you sleep and unwind.', high: 'Your answers suggest noticeable worry lately. This is not a diagnosis, and a conversation with Dr. Sukhpreet can help you explore practical tools.' },
  phq2: { total: 2, box: 'phq2ResultBox', cutoff: 3, low: 'Your answers suggest lower recent mood strain. Stay connected with people and routines that help.', high: 'Your answers suggest you may have been feeling quite low recently. Reaching out for support is a worthwhile step.' },
  burnout: { total: 3, box: 'burnoutResultBox', cutoff: 5, low: 'Your energy looks fairly balanced right now. Keep protecting breaks and clear work hours.', high: 'Your answers point toward ongoing stress or burnout. Proper rest and talking with a psychologist can help you reset.' },
};

document.querySelectorAll('.screening-item .scale-btns button').forEach((btn) => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.screening-item');
    const group = item.dataset.group;
    const q = item.dataset.q;
    item.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    screeningAnswers[group][q] = Number(btn.dataset.val);

    const meta = screeningMeta[group];
    const vals = Object.values(screeningAnswers[group]);
    if (vals.length === meta.total) {
      const score = vals.reduce((a, b) => a + b, 0);
      const maxScore = meta.total * 3;
      const box = document.getElementById(meta.box);
      box.innerHTML = `<strong>Reflection Score: ${score} / ${maxScore}</strong><br />${score >= meta.cutoff ? meta.high : meta.low}`;
      box.classList.add('show');
    }
  });
});

/* =====================================================================
   6. INTERACTIVE BOOKING CALENDAR & TIME SLOTS
   ===================================================================== */
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const today = new Date();
today.setHours(0, 0, 0, 0);

// Default to two days from today for a crisp ready-to-book state
const defaultDate = new Date(today);
defaultDate.setDate(defaultDate.getDate() + 2);

let viewYear = defaultDate.getFullYear();
let viewMonth = defaultDate.getMonth();
let selectedDate = new Date(defaultDate);
let selectedTime = '10:00 AM';
let selectedMode = 'Online Video Session';

const calMonthLabel = document.getElementById('calMonthLabel');
const calDays = document.getElementById('calDays');

function formatDateShort(d) {
  return `${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getDate()}, ${d.getFullYear()}`;
}

function updateBookingSummary() {
  document.getElementById('sumDate').textContent = formatDateShort(selectedDate);
  document.getElementById('sumTime').textContent = selectedTime;
  document.getElementById('sumMode').textContent = selectedMode;
}

function renderCalendar() {
  if (!calDays || !calMonthLabel) return;
  calMonthLabel.textContent = `${MONTH_NAMES[viewMonth]} ${viewYear}`;
  calDays.innerHTML = '';

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  for (let i = 0; i < firstDay; i++) {
    const empty = document.createElement('div');
    empty.className = 'cal-day empty';
    calDays.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const cellDate = new Date(viewYear, viewMonth, day);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cal-day';
    btn.textContent = day;

    if (cellDate < today) {
      btn.disabled = true;
    }

    if (
      cellDate.getFullYear() === selectedDate.getFullYear() &&
      cellDate.getMonth() === selectedDate.getMonth() &&
      cellDate.getDate() === selectedDate.getDate()
    ) {
      btn.classList.add('selected');
    }

    btn.addEventListener('click', () => {
      selectedDate = cellDate;
      renderCalendar();
      updateBookingSummary();
    });

    calDays.appendChild(btn);
  }
}

document.getElementById('calPrev')?.addEventListener('click', () => {
  if (viewYear === today.getFullYear() && viewMonth === today.getMonth()) return;
  viewMonth--;
  if (viewMonth < 0) {
    viewMonth = 11;
    viewYear--;
  }
  renderCalendar();
});

document.getElementById('calNext')?.addEventListener('click', () => {
  viewMonth++;
  if (viewMonth > 11) {
    viewMonth = 0;
    viewYear++;
  }
  renderCalendar();
});

document.querySelectorAll('#slotGrid .slot-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#slotGrid .slot-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedTime = btn.dataset.slot;
    updateBookingSummary();
  });
});

document.querySelectorAll('#sessionModes .mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#sessionModes .mode-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedMode = btn.dataset.mode;
    updateBookingSummary();
  });
});

document.getElementById('confirmBookingBtn')?.addEventListener('click', () => {
  document.getElementById('bookingModalSummary').textContent =
    `Dr. Sukhpreet Kaur · ${selectedMode} on ${formatDateShort(selectedDate)} at ${selectedTime}.`;
  openModal('bookingModal');
});

document.getElementById('bookingConfirmForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('patientName').value.trim();
  closeModal('bookingModal');
  e.target.reset();
  showToast(`Appointment request received for ${name}. We will confirm shortly!`);
});

renderCalendar();
updateBookingSummary();

/* =====================================================================
   7. FAQ ACCORDION
   ===================================================================== */
document.querySelectorAll('.faq-item').forEach((item) => {
  const trigger = item.querySelector('.faq-trigger');
  const panel = item.querySelector('.faq-panel');
  trigger?.addEventListener('click', () => {
    const isOpen = item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach((other) => {
      other.classList.remove('open');
      other.querySelector('.faq-panel').style.maxHeight = '0px';
    });
    if (!isOpen) {
      item.classList.add('open');
      panel.style.maxHeight = `${panel.scrollHeight}px`;
    }
  });
});

/* =====================================================================
   8. CONTACT FORM
   ===================================================================== */
document.getElementById('contactForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('contactName').value.trim();
  e.target.reset();
  showToast(`Thanks, ${name}. Your message has been sent.`);
});

/* =====================================================================
   9. MODAL & TOAST UTILITIES
   ===================================================================== */
function openModal(id) {
  document.getElementById(id)?.classList.add('open');
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
}

document.querySelectorAll('[data-close]').forEach((el) => {
  el.addEventListener('click', () => closeModal(el.dataset.close));
});

document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.classList.remove('open');
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
  }
});

let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 4200);
}
