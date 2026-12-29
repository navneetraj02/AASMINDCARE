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

// Limit booking calendar to the next 15 days only
const maxDate = new Date(today);
maxDate.setDate(maxDate.getDate() + 14);
maxDate.setHours(0, 0, 0, 0);

// Default to two days from today for a crisp ready-to-book state
const defaultDate = new Date(today);
defaultDate.setDate(defaultDate.getDate() + 2);
if (defaultDate > maxDate) defaultDate.setTime(today.getTime());

let viewYear = defaultDate.getFullYear();
let viewMonth = defaultDate.getMonth();
let selectedDate = new Date(defaultDate);
const WEEKDAY_SLOTS = [
  '4:00 PM - 4:35 PM',
  '4:45 PM - 5:25 PM',
  '5:35 PM - 6:15 PM',
  '6:25 PM - 7:05 PM',
  '7:15 PM - 7:55 PM',
];

const SUNDAY_SLOTS = [
  '10:00 AM - 10:40 AM',
  '10:50 AM - 11:30 AM',
  '11:40 AM - 12:20 PM',
  '12:30 PM - 1:10 PM',
  '1:20 PM - 2:00 PM',
  '2:10 PM - 2:50 PM',
];

let selectedTime = '';
let selectedPackage = '';
let selectedMode = 'Online Video Session';

const calMonthLabel = document.getElementById('calMonthLabel');
const calDays = document.getElementById('calDays');
const slotGrid = document.getElementById('slotGrid');
const bookingHoursBadge = document.getElementById('bookingHoursBadge');
const bookingUrgencyText = document.getElementById('bookingUrgencyText');

function getBookedIndices(dateObj, slotCount) {
  const seed =
    dateObj.getFullYear() * 10000 +
    (dateObj.getMonth() + 1) * 100 +
    dateObj.getDate();
  const isSun = dateObj.getDay() === 0;
  // Always mark the opening weekday slot (4:00 PM - 4:35 PM) or first/second Sunday slot as booked for urgency
  const booked = new Set();
  if (!isSun) {
    booked.add(0);
    // Add a 2nd booked slot on most days (1 to 2 total booked)
    if (seed % 3 !== 0) {
      booked.add(1 + (seed % Math.max(1, slotCount - 1)));
    }
  } else {
    booked.add(seed % 2);
    if (slotCount > 3 && seed % 2 === 0) {
      booked.add(2 + (seed % (slotCount - 2)));
    }
  }
  return booked;
}

function renderSlotsForDate(dateObj) {
  if (!slotGrid) return;
  const isSunday = dateObj.getDay() === 0;
  const slots = isSunday ? SUNDAY_SLOTS : WEEKDAY_SLOTS;
  const bookedSet = getBookedIndices(dateObj, slots.length);

  if (bookingHoursBadge) {
    bookingHoursBadge.textContent = isSunday
      ? 'Sunday: 10 AM – 3 PM'
      : 'Mon–Sat: 4 PM – 8 PM';
  }

  slotGrid.innerHTML = '';
  const availableSlots = slots.filter((_, idx) => !bookedSet.has(idx));
  if (!availableSlots.includes(selectedTime)) {
    selectedTime = availableSlots[0] || slots[0];
  }

  slots.forEach((slotLabel, idx) => {
    const isBooked = bookedSet.has(idx);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'slot-btn';
    btn.dataset.slot = slotLabel;

    const timeSpan = document.createElement('span');
    timeSpan.className = 'slot-time-text';
    timeSpan.textContent = slotLabel;
    btn.appendChild(timeSpan);

    const tagSpan = document.createElement('span');
    tagSpan.className = 'slot-tag';
    if (isBooked) {
      btn.disabled = true;
      btn.classList.add('is-booked');
      btn.setAttribute('aria-label', `${slotLabel} already booked`);
      tagSpan.textContent = 'Booked';
    } else {
      tagSpan.textContent = 'Open';
      if (slotLabel === selectedTime) btn.classList.add('active');
      btn.addEventListener('click', () => {
        slotGrid.querySelectorAll('.slot-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedTime = slotLabel;
        updateBookingSummary();
      });
    }
    btn.appendChild(tagSpan);
    slotGrid.appendChild(btn);
  });

  if (bookingUrgencyText) {
    const left = availableSlots.length;
    const bookedCount = bookedSet.size;
    bookingUrgencyText.textContent = `${bookedCount} ${bookedCount === 1 ? 'session' : 'sessions'} already booked — only ${left} slots left for ${formatDateShort(dateObj)}.`;
  }
}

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

  const prevBtn = document.getElementById('calPrev');
  const nextBtn = document.getElementById('calNext');
  if (prevBtn) {
    prevBtn.disabled = viewYear === today.getFullYear() && viewMonth === today.getMonth();
  }
  if (nextBtn) {
    const nextMonthStart = new Date(viewYear, viewMonth + 1, 1);
    nextBtn.disabled = nextMonthStart > maxDate;
  }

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

    if (cellDate < today || cellDate > maxDate) {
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
      if (cellDate < today || cellDate > maxDate) return;
      selectedDate = cellDate;
      renderCalendar();
      renderSlotsForDate(selectedDate);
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
  const nextMonthStart = new Date(viewYear, viewMonth + 1, 1);
  if (nextMonthStart > maxDate) return;
  viewMonth++;
  if (viewMonth > 11) {
    viewMonth = 0;
    viewYear++;
  }
  renderCalendar();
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
  const pkgNote = selectedPackage ? ` · ${selectedPackage}` : '';
  document.getElementById('bookingModalSummary').textContent =
    `Dr. Sukhpreet Kaur · ${selectedMode} on ${formatDateShort(selectedDate)} (${selectedTime})${pkgNote}.`;
  openModal('bookingModal');
});

document.getElementById('bookingConfirmForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('patientName').value.trim();
  const email = document.getElementById('patientEmail').value.trim();
  const phone = document.getElementById('patientPhone').value.trim();

  const rawPkg = selectedPackage || 'Appointment Booking (₹999)';
  const priceMatch = rawPkg.replace(/,/g, '').match(/₹\s*(\d+)/);
  const amount = priceMatch ? priceMatch[1] : '999';
  const itemLabel = rawPkg.replace(/\s*\(₹[^)]*\)\s*/, '').trim() || 'Appointment Booking';
  const isAssessment = /assessment|3-in-1/i.test(rawPkg);
  const isTherapyPkg = /essential|advanced|complete care/i.test(rawPkg);
  const type = isAssessment ? 'assessment' : isTherapyPkg ? 'therapy' : 'appointment';

  const q = new URLSearchParams({
    type,
    item: itemLabel,
    amount,
    date: formatDateShort(selectedDate),
    time: selectedTime,
    mode: selectedMode,
    name,
    email,
    phone,
  }).toString();

  closeModal('bookingModal');
  window.location.href = `./payment.html?${q}`;
});

renderCalendar();
renderSlotsForDate(selectedDate);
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

/* =====================================================================
   10. SERVICES HORIZONTAL SLIDESHOW, NEON TAP GLOW & DETAIL MODAL
   ===================================================================== */
const servicesData = {
  anxiety: {
    tag: 'Service 01',
    title: 'Anxiety Treatment',
    body: 'Structured clinical sessions focused on reducing constant worry, panic episodes, restlessness, and physical tension.',
    items: ['CBT techniques for anxious thought loops', 'Breathing and nervous-system grounding exercises', 'Practical plans for work, college, and social situations'],
  },
  ptsd: {
    tag: 'Service 02',
    title: 'PTSD / Trauma Treatment',
    body: 'Carefully paced, trauma-informed therapy that helps you regain a sense of safety and process distressing memories without feeling overwhelmed.',
    items: ['Stabilization and emotional safety tools first', 'Gradual processing of difficult memories', 'Support for flashbacks, hypervigilance, and sleep'],
  },
  play: {
    tag: 'Service 03',
    title: 'Children & Play Therapy',
    body: 'Child-friendly, play-based sessions designed to help younger kids express emotions, build social confidence, and handle behavioural changes.',
    items: ['Drawing, storytelling, and structured therapeutic play', 'Support for school anxiety, tantrums, and focus issues', 'Regular check-ins with parents for home strategies'],
  },
  corporate: {
    tag: 'Service 04',
    title: 'Corporate Psychological Services',
    body: 'Workplace mental health programs tailored for teams, managers, and organizations looking to reduce burnout and support healthier work culture.',
    items: ['Interactive workshops on stress and resilience', 'Burnout prevention and work-life boundary coaching', 'Confidential employee counselling support'],
  },
  couple: {
    tag: 'Service 05',
    title: 'Couple Therapy',
    body: 'A balanced, neutral space for partners to work through misunderstandings, recurring arguments, trust concerns, and emotional distance.',
    items: ['Healthier communication and listening habits', 'Conflict de-escalation skills', 'Rebuilding emotional safety and shared goals'],
  },
  marriage: {
    tag: 'Service 06',
    title: 'Marriage Counselling',
    body: 'Dedicated support for married couples and engaged partners navigating family expectations, life transitions, and long-term partnership.',
    items: ['Pre-marital readiness and expectations alignment', 'Navigating joint-family and financial stressors', 'Strengthening mutual respect and intimacy'],
  },
  phobias: {
    tag: 'Service 07',
    title: 'Phobias',
    body: 'Step-by-step therapy to reduce intense fears and avoidance behaviors around specific triggers like heights, travel, crowds, or medical settings.',
    items: ['Understanding the fear-avoidance cycle', 'Relaxation training paired with gradual exposure', 'Building lasting confidence in avoided situations'],
  },
  stress: {
    tag: 'Service 08',
    title: 'Stress Management',
    body: 'Practical coaching and therapy for ongoing overwhelm, exhaustion, irritability, and sleep issues linked to daily responsibilities.',
    items: ['Identifying energy drains and hidden stressors', 'Sustainable daily recovery and sleep routines', 'Setting firm boundaries without guilt'],
  },
  teen: {
    tag: 'Service 09',
    title: 'Teen Counselling',
    body: 'Private, relatable sessions for teenagers dealing with academic pressure, friendships, social media stress, body image, or mood swings.',
    items: ['Exam stress and concentration strategies', 'Confidence, peer pressure, and identity support', 'Balanced parent guidance that respects teen privacy'],
  },
  career: {
    tag: 'Service 10',
    title: 'Career Counselling',
    body: 'Structured guidance for students and professionals feeling stuck about stream selection, job switches, or long-term career direction.',
    items: ['Clarifying personal strengths and work values', 'Support for academic and career transitions', 'Managing workplace anxiety and decision fatigue'],
  },
  ocd: {
    tag: 'Service 11',
    title: 'OCD Treatment',
    body: 'Structured, evidence-based therapy for intrusive thoughts, unwanted doubts, checking, washing, and repetitive mental or physical rituals.',
    items: ['Exposure and Response Prevention (ERP) tailored at your pace', 'Cognitive strategies for uncertainty and intrusive thoughts', 'Relapse-prevention habits and family psychoeducation'],
  },
  depression: {
    tag: 'Service 12',
    title: 'Depression Counselling',
    body: 'Warm, structured psychotherapy for persistent low mood, exhaustion, loss of motivation, sleep changes, and feelings of emotional heaviness.',
    items: ['CBT and behavioural activation to rebuild daily rhythm', 'Tools for self-critical thoughts and emotional fatigue', 'Supportive progress monitoring with confidential care'],
  },
  addiction: {
    tag: 'Service 13',
    title: 'Addiction Treatment',
    body: 'Confidential, non-judgmental psychological recovery support for alcohol use, tobacco cessation, and compulsive behavioural habits.',
    items: ['Trigger mapping and craving-management strategies', 'Motivational interviewing and relapse-prevention planning', 'Individualized recovery goals with optional family support'],
  },
  remote: {
    tag: 'Service 14',
    title: 'Internship in Clinical and Counseling Psychology',
    body: 'Supervised clinical and counseling psychology internships designed for students seeking practical exposure, case formulation, and mentorship.',
    items: ['Guided training in intake interviewing and case history', 'Exposure to evidence-based clinical and counseling frameworks', 'Completion certificate with online & in-clinic tracks'],
  },
};

const servicesViewport = document.getElementById('servicesViewport');
const servicesPrev = document.getElementById('servicesPrev');
const servicesNext = document.getElementById('servicesNext');
let resumeTimer = null;

function nudgeServices(delta) {
  if (!servicesViewport) return;
  servicesViewport.classList.add('is-paused');
  servicesViewport.scrollBy({ left: delta, behavior: 'smooth' });
  clearTimeout(resumeTimer);
  resumeTimer = setTimeout(() => {
    servicesViewport.classList.remove('is-paused');
  }, 4500);
}

servicesPrev?.addEventListener('click', () => nudgeServices(-320));
servicesNext?.addEventListener('click', () => nudgeServices(320));

const allServiceCards = document.querySelectorAll('.service-card');
allServiceCards.forEach((card) => {
  card.addEventListener('click', () => {
    allServiceCards.forEach((c) => c.classList.remove('neon-active'));
    card.classList.add('neon-active');

    const key = card.dataset.service;
    const info = servicesData[key];
    if (!info) return;

    document.getElementById('serviceModalTag').textContent = info.tag;
    document.getElementById('serviceModalTitle').textContent = info.title;
    document.getElementById('serviceModalBody').textContent = info.body;
    document.getElementById('serviceModalList').innerHTML = info.items
      .map((item) => `<li>${item}</li>`)
      .join('');

    const cta = document.getElementById('serviceModalCta');
    if (key === 'internship') {
      cta.textContent = 'Apply for Internship';
      cta.setAttribute('href', '#career');
    } else {
      cta.textContent = 'Book a Consultation';
      cta.setAttribute('href', '#book');
    }
    openModal('serviceModal');
  });
});

/* =====================================================================
   11. CAREER / INTERNSHIP APPLICATION FORM
   ===================================================================== */
const careerForm = document.getElementById('careerForm');
const careerSuccess = document.getElementById('careerSuccess');

careerForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('internName').value.trim();
  const qualification = document.getElementById('internQualification').value.trim();
  const duration = document.getElementById('internDuration').value;
  const city = document.getElementById('internCity').value.trim();
  const mobile = document.getElementById('internMobile').value.trim();

  const INTERNSHIP_PACKAGES = {
    '1 Month': { item: 'Basic Internship Program (1 Month)', amount: '3999' },
    '2 Months': { item: 'Professional Internship Program (2 Months)', amount: '6999' },
    '3 Months': { item: 'Advanced Internship Program (3 Months)', amount: '9999' },
  };

  if (INTERNSHIP_PACKAGES[duration]) {
    const pkg = INTERNSHIP_PACKAGES[duration];
    const q = new URLSearchParams({
      type: 'internship',
      item: pkg.item,
      amount: pkg.amount,
      duration,
      qualification,
      city,
      name,
      phone: mobile,
    }).toString();
    window.location.href = `./payment.html?${q}`;
    return;
  }

  if (careerSuccess) {
    careerSuccess.textContent = `Thank you, ${name}. Your ${duration} internship application (${qualification}, ${city}) has been received. Our team will contact you soon.`;
    careerSuccess.classList.add('show');
  }
  careerForm.reset();
  showToast(`Internship application submitted for ${name}!`);
});

/* =====================================================================
   12. 3D CLIPBOARD PACKAGES PRE-SELECTION
   ===================================================================== */
document.querySelectorAll('[data-select-pkg]').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedPackage = btn.dataset.selectPkg || '';
    showToast(`Selected: ${selectedPackage}. Pick your slot above.`);
  });
});

document.querySelectorAll('[data-select-intern]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const durationSelect = document.getElementById('internDuration');
    if (durationSelect) {
      durationSelect.value = btn.dataset.selectIntern || '';
    }
    showToast(`Selected ${btn.dataset.selectIntern} internship track.`);
  });
});

/* =====================================================================
   13. MENTAL HEALTH BRAIN VIDEO — Muted Autoplay & Seamless Loop
   ===================================================================== */
(() => {
  const video = document.getElementById('mentalBrainVideo');
  if (!video) return;

  const ensurePlaying = () => {
    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    video.loop = true;
    video.controls = false;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  };

  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  ensurePlaying();

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && video.paused) {
      ensurePlaying();
    }
  });

  // Fallback for strict mobile power-saver policies: start on first touch/click
  ['touchstart', 'pointerdown'].forEach((evt) => {
    window.addEventListener(
      evt,
      () => {
        if (video.paused) ensurePlaying();
      },
      { once: true, passive: true }
    );
  });
})();
