const STORAGE_KEY = 'arbeitsstunden-app-jobs-v1';

const formatter = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: 'EUR',
});

const form = document.querySelector('#jobForm');
const jobsList = document.querySelector('#jobsList');
const template = document.querySelector('#jobTemplate');
const grandTotal = document.querySelector('#grandTotal');
const openJobsSummary = document.querySelector('#openJobsSummary');
const emptyState = document.querySelector('#emptyState');
const searchInput = document.querySelector('#searchInput');
const statusFilter = document.querySelector('#statusFilter');
const clearDoneBtn = document.querySelector('#clearDoneBtn');

let jobs = loadJobs();

function loadJobs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveJobs() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
}

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : 0;
}

function calculateTotal(job) {
  return toNumber(job.hours) * toNumber(job.rate);
}

function createJob({ name, hours, rate }) {
  return {
    id: crypto.randomUUID(),
    name: name.trim(),
    hours: toNumber(hours),
    rate: toNumber(rate),
    done: false,
    createdAt: new Date().toISOString(),
  };
}

function updateJob(id, patch) {
  jobs = jobs.map((job) => (job.id === id ? { ...job, ...patch } : job));
  saveJobs();
  render();
}

function deleteJob(id) {
  jobs = jobs.filter((job) => job.id !== id);
  saveJobs();
  render();
}

function getFilteredJobs() {
  const searchTerm = searchInput.value.trim().toLowerCase();
  const status = statusFilter.value;

  return jobs.filter((job) => {
    const matchesSearch = job.name.toLowerCase().includes(searchTerm);
    const matchesStatus =
      status === 'all' ||
      (status === 'open' && !job.done) ||
      (status === 'done' && job.done);

    return matchesSearch && matchesStatus;
  });
}

function renderSummary() {
  const total = jobs.reduce((sum, job) => sum + calculateTotal(job), 0);
  const openCount = jobs.filter((job) => !job.done).length;
  const doneCount = jobs.length - openCount;

  grandTotal.textContent = formatter.format(total);
  openJobsSummary.textContent = `${openCount} aktiv · ${doneCount} fertig`;
}

function renderJob(job) {
  const node = template.content.firstElementChild.cloneNode(true);
  const doneToggle = node.querySelector('.done-toggle');
  const statusPill = node.querySelector('.status-pill');
  const titleInput = node.querySelector('.job-title-input');
  const hoursInput = node.querySelector('.hours-input');
  const rateInput = node.querySelector('.rate-input');
  const jobTotal = node.querySelector('.job-total');
  const deleteButton = node.querySelector('.delete-button');

  node.classList.toggle('done', job.done);
  doneToggle.checked = job.done;
  statusPill.textContent = job.done ? 'Fertig' : 'Offen';
  titleInput.value = job.name;
  hoursInput.value = job.hours;
  rateInput.value = job.rate;
  jobTotal.textContent = formatter.format(calculateTotal(job));

  doneToggle.addEventListener('change', () => updateJob(job.id, { done: doneToggle.checked }));
  titleInput.addEventListener('change', () => updateJob(job.id, { name: titleInput.value.trim() || 'Unbenannter Auftrag' }));
  hoursInput.addEventListener('change', () => updateJob(job.id, { hours: toNumber(hoursInput.value) }));
  rateInput.addEventListener('change', () => updateJob(job.id, { rate: toNumber(rateInput.value) }));
  deleteButton.addEventListener('click', () => deleteJob(job.id));

  return node;
}

function render() {
  renderSummary();
  jobsList.innerHTML = '';

  const filteredJobs = getFilteredJobs();
  emptyState.classList.toggle('visible', filteredJobs.length === 0);

  filteredJobs
    .sort((a, b) => Number(a.done) - Number(b.done) || b.createdAt.localeCompare(a.createdAt))
    .forEach((job) => jobsList.appendChild(renderJob(job)));
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const job = createJob({
    name: document.querySelector('#jobName').value,
    hours: document.querySelector('#jobHours').value,
    rate: document.querySelector('#jobRate').value,
  });

  if (!job.name) return;

  jobs = [job, ...jobs];
  saveJobs();
  form.reset();
  document.querySelector('#jobName').focus();
  render();
});

searchInput.addEventListener('input', render);
statusFilter.addEventListener('change', render);
clearDoneBtn.addEventListener('click', () => {
  jobs = jobs.filter((job) => !job.done);
  saveJobs();
  render();
});

render();
