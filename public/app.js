(() => {
  const intakeScreen = document.getElementById('intake');
  const investigatingScreen = document.getElementById('investigating');
  const resultScreen = document.getElementById('result');

  const form = document.getElementById('intake-form');
  const submitBtn = document.getElementById('submit-btn');
  const formError = document.getElementById('form-error');

  const toggleDetailsBtn = document.getElementById('toggle-details');
  const extraDetails = document.getElementById('extra-details');

  const investigatingText = document.getElementById('investigating-text');

  const resultCard = document.getElementById('result-card');
  const caseNumberEl = document.getElementById('case-number');
  const caseFiledEl = document.getElementById('case-filed');
  const resultJobTitleEl = document.getElementById('result-job-title');
  const verdictStampEl = document.getElementById('verdict-stamp');
  const resultHeadlineEl = document.getElementById('result-headline');
  const scoreMeterFill = document.getElementById('score-meter-fill');
  const scoreNumberEl = document.getElementById('score-number');
  const resultExplanationEl = document.getElementById('result-explanation');
  const resultTimelineEl = document.getElementById('result-timeline');
  const resultActionEl = document.getElementById('result-action');

  const downloadBtn = document.getElementById('download-btn');
  const shareBtn = document.getElementById('share-btn');
  const againBtn = document.getElementById('again-btn');
  const upsellBtn = document.getElementById('upsell-btn');

  const INVESTIGATING_MESSAGES = [
    'REVIEWING FILE…',
    'CROSS-REFERENCING TASK LIST…',
    'CONSULTING THE ALGORITHM…',
    'STAMPING VERDICT…',
  ];

  let messageInterval;

  function showScreen(el) {
    [intakeScreen, investigatingScreen, resultScreen].forEach((s) => s.classList.add('hidden'));
    el.classList.remove('hidden');
  }

  toggleDetailsBtn.addEventListener('click', () => {
    const isHidden = extraDetails.classList.contains('hidden');
    extraDetails.classList.toggle('hidden');
    toggleDetailsBtn.textContent = isHidden
      ? '− Hide case details'
      : '+ Add case details (optional, sharpens the verdict)';
  });

  function randomCaseNumber() {
    const n = Math.floor(100000 + Math.random() * 900000);
    return `CASE NO. ${n}`;
  }

  function todayStamp() {
    const d = new Date();
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }).toUpperCase();
  }

  function tierClass(tier) {
    if (tier === 'SAFE') return 'tier-safe';
    if (tier === 'AT RISK') return 'tier-at-risk';
    return 'tier-high-risk';
  }

  async function analyzeJob(data) {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Something went wrong.');
    }
    return json;
  }

  function renderResult(verdict) {
    caseNumberEl.textContent = randomCaseNumber();
    caseFiledEl.textContent = `FILED · ${todayStamp()}`;
    resultJobTitleEl.textContent = verdict.jobTitle;

    verdictStampEl.textContent = verdict.tier;
    verdictStampEl.className = `stamp ${tierClass(verdict.tier)}`;

    resultHeadlineEl.textContent = `"${verdict.headline}"`;
    resultExplanationEl.textContent = verdict.explanation;
    resultTimelineEl.textContent = verdict.timeline;
    resultActionEl.textContent = verdict.one_thing_to_do;

    scoreNumberEl.textContent = `${verdict.score}%`;
    // animate meter after render
    requestAnimationFrame(() => {
      scoreMeterFill.style.width = `${verdict.score}%`;
    });

    showScreen(resultScreen);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError.classList.add('hidden');

    const jobTitle = document.getElementById('jobTitle').value.trim();
    if (!jobTitle) {
      formError.textContent = 'A subject occupation is required to open a case.';
      formError.classList.remove('hidden');
      return;
    }

    const payload = {
      jobTitle,
      experience: document.getElementById('experience').value.trim(),
      industry: document.getElementById('industry').value.trim(),
      tasks: document.getElementById('tasks').value.trim(),
    };

    submitBtn.disabled = true;
    showScreen(investigatingScreen);

    let msgIndex = 0;
    investigatingText.textContent = INVESTIGATING_MESSAGES[0];
    messageInterval = setInterval(() => {
      msgIndex = (msgIndex + 1) % INVESTIGATING_MESSAGES.length;
      investigatingText.textContent = INVESTIGATING_MESSAGES[msgIndex];
    }, 1100);

    try {
      const verdict = await analyzeJob(payload);
      clearInterval(messageInterval);
      renderResult(verdict);
    } catch (err) {
      clearInterval(messageInterval);
      showScreen(intakeScreen);
      formError.textContent = err.message || 'The investigation failed. Try again.';
      formError.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
    }
  });

  againBtn.addEventListener('click', () => {
    form.reset();
    extraDetails.classList.add('hidden');
    toggleDetailsBtn.textContent = '+ Add case details (optional, sharpens the verdict)';
    scoreMeterFill.style.width = '0%';
    showScreen(intakeScreen);
  });

  upsellBtn.addEventListener('click', () => {
    upsellBtn.textContent = 'Noted — we\'ll email you when it\'s ready';
    upsellBtn.disabled = true;
    // TODO: wire this to an actual email capture / waitlist endpoint
  });

  async function renderCardToCanvas() {
    return html2canvas(resultCard, {
      backgroundColor: '#121b2e',
      scale: 2,
      useCORS: true,
    });
  }

  downloadBtn.addEventListener('click', async () => {
    downloadBtn.disabled = true;
    downloadBtn.textContent = 'RENDERING…';
    try {
      const canvas = await renderCardToCanvas();
      const link = document.createElement('a');
      link.download = 'my-ai-job-verdict.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error(err);
    } finally {
      downloadBtn.disabled = false;
      downloadBtn.textContent = 'DOWNLOAD CASE CARD';
    }
  });

  shareBtn.addEventListener('click', async () => {
    shareBtn.disabled = true;
    const originalLabel = shareBtn.textContent;
    shareBtn.textContent = 'PREPARING…';
    try {
      const canvas = await renderCardToCanvas();
      canvas.toBlob(async (blob) => {
        const file = new File([blob], 'my-ai-job-verdict.png', { type: 'image/png' });
        const jobTitle = resultJobTitleEl.textContent;

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: 'Will AI Take My Job?',
              text: `The verdict is in on my job as a ${jobTitle}. What's yours?`,
            });
          } catch {
            // user cancelled share sheet — no-op
          }
        } else {
          // fallback: trigger download since native share isn't available
          const link = document.createElement('a');
          link.download = 'my-ai-job-verdict.png';
          link.href = canvas.toDataURL('image/png');
          link.click();
        }
        shareBtn.disabled = false;
        shareBtn.textContent = originalLabel;
      }, 'image/png');
    } catch (err) {
      console.error(err);
      shareBtn.disabled = false;
      shareBtn.textContent = originalLabel;
    }
  });
})();
