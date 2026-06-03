const state = {
  herbs: [],
  plans: [],
  batches: [],
  tasks: [],
  measurements: [],
  alerts: [],
  users: [],
  audit: []
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function toast(message) {
  const box = $('#toast');
  box.textContent = message;
  box.style.display = 'block';
  setTimeout(() => (box.style.display = 'none'), 3200);
}

function roleAllows(...roles) {
  const user = GreenStorage.getUser();
  return user && roles.includes(user.role);
}

function showView(view) {
  $$('.view').forEach((element) => element.classList.remove('active-view'));
  $(`#${view}`).classList.add('active-view');
  $$('.nav').forEach((button) => button.classList.toggle('active', button.dataset.view === view));
  $('#viewTitle').textContent = view[0].toUpperCase() + view.slice(1);
  GreenStorage.setLastView(view);
}

function updateNetwork() {
  $('#networkDot').className = navigator.onLine ? 'online' : 'offline';
  $('#networkText').textContent = navigator.onLine ? 'Online' : 'Offline mode';
}

function formValues(form) {
  return Object.fromEntries(new FormData(form).entries());
}

async function loadResource(name) {
  try {
    state[name] = await API.list(name);
    await GreenStorage.cacheEntities(name, state[name]);
  } catch (error) {
    state[name] = await GreenStorage.getEntities(name);
    toast(`Loaded cached ${name}`);
  }
}

async function loadAll() {
  await Promise.all([
    loadResource('herbs'),
    loadResource('plans'),
    loadResource('batches'),
    loadResource('tasks'),
    loadResource('measurements'),
    loadResource('alerts')
  ]);
  if (roleAllows('Manager', 'Administrator')) {
    try {
      state.audit = await API.list('audit-logs');
    } catch {
      state.audit = [];
    }
  }
  if (roleAllows('Administrator')) {
    try {
      state.users = await API.list('users');
    } catch {
      state.users = [];
    }
  } else {
    state.users = [];
  }
  render();
}

function fillSelects() {
  $$('select[name="herb"]').forEach((select) => {
    select.innerHTML = state.herbs.map((herb) => `<option value="${herb._id}">${herb.commonName}</option>`).join('');
  });
  $$('select[name="plan"]').forEach((select) => {
    select.innerHTML = state.plans.map((plan) => `<option value="${plan._id}">${plan.name}</option>`).join('');
  });
  $$('select[name="batch"]').forEach((select) => {
    select.innerHTML = state.batches.map((batch) => `<option value="${batch._id}">${batch.code}</option>`).join('');
  });
  const taskBatchFilter = $('#taskBatchFilter');
  if (taskBatchFilter) {
    const selected = taskBatchFilter.value || 'all';
    taskBatchFilter.innerHTML = `<option value="all">all</option>${state.batches.map((batch) => `<option value="${batch._id}">${batch.code}</option>`).join('')}`;
    taskBatchFilter.value = state.batches.some((batch) => batch._id === selected) ? selected : 'all';
  }
}

function card(title, body, meta = []) {
  return `<article class="card"><h3>${title}</h3><div class="meta">${meta.map((m) => `<span class="pill ${m.className || ''}">${m.text}</span>`).join('')}</div>${body}</article>`;
}

function entityId(value) {
  return value?._id || value;
}

function firstRegularPlan(batch) {
  return (batch?.plans || []).find((plan) => plan.type === 'regular') || (batch?.plans || [])[0];
}

function herbPayload(values) {
  return {
    commonName: values.commonName,
    scientificName: values.scientificName,
    variety: values.variety,
    description: values.description,
    idealTemperature: { min: Number(values.temperatureMin || 0), max: Number(values.temperatureMax || 0) },
    idealHumidity: { min: Number(values.humidityMin || 0), max: Number(values.humidityMax || 0) },
    idealLight: { min: Number(values.lightMin || 0), max: Number(values.lightMax || 0) }
  };
}

function renderPlans() {
  $('#planList').innerHTML = state.plans
    .map((plan) => {
      const ranges = plan.ranges || {};
      const temp = ranges.temperature || {};
      const humidity = ranges.humidity || {};
      const light = ranges.lightIntensity || {};
      const emergency = plan.emergency || {};
      const managerControls = roleAllows('Manager', 'Administrator')
        ? `<form class="plan-edit-form compact-form" data-plan-id="${plan._id}">
            <label>Name<input name="name" value="${plan.name || ''}" required /></label>
            <label>Mode<select name="automationMode">
              <option ${plan.automationMode === 'Manual' ? 'selected' : ''}>Manual</option>
              <option ${plan.automationMode === 'Automatic' ? 'selected' : ''}>Automatic</option>
            </select></label>
            <label>Temp min<input name="tempMin" type="number" value="${temp.min ?? ''}" /></label>
            <label>Temp max<input name="tempMax" type="number" value="${temp.max ?? ''}" /></label>
            <label>Humidity min<input name="humidityMin" type="number" value="${humidity.min ?? ''}" /></label>
            <label>Humidity max<input name="humidityMax" type="number" value="${humidity.max ?? ''}" /></label>
            <label>Light min<input name="lightMin" type="number" value="${light.min ?? ''}" /></label>
            <label>Light max<input name="lightMax" type="number" value="${light.max ?? ''}" /></label>
            <label>Watering<input name="wateringPlan" value="${plan.wateringPlan || ''}" /></label>
            <label>Fertilization<input name="fertilizationSchedule" value="${plan.fertilizationSchedule || ''}" /></label>
            <label>Cycle days<input name="estimatedCycleDays" type="number" value="${plan.estimatedCycleDays || ''}" /></label>
            <label>Emergency interval<input name="minimumIntervalHours" type="number" value="${emergency.minimumIntervalHours || ''}" /></label>
            <label>Intervention<input name="interventionType" value="${emergency.interventionType || ''}" /></label>
            <label>Dosage/intensity<input name="dosageOrIntensity" value="${emergency.dosageOrIntensity || ''}" /></label>
            <button type="submit">Update plan</button>
          </form>`
        : '';
      return card(
        plan.name,
        `<p>${plan.herb?.commonName || 'Herb'} plan with ${plan.automationMode} automation.</p>
        <p class="muted">Expected temperature: ${temp.min ?? '-'}-${temp.max ?? '-'} · humidity: ${humidity.min ?? '-'}-${humidity.max ?? '-'} · light: ${light.min ?? '-'}-${light.max ?? '-'}</p>
        <p class="muted">Watering: ${plan.wateringPlan || '-'} · fertilization: ${plan.fertilizationSchedule || '-'}</p>
        <p class="muted">Estimated cycle: ${plan.estimatedCycleDays || '-'} days</p>
        ${managerControls}`,
        [{ text: plan.type }, { text: plan.automationMode, className: plan.automationMode === 'Automatic' ? 'ok' : '' }]
      );
    })
    .join('');
}

function renderBatches() {
  $('#batchList').innerHTML = state.batches
    .map((batch) => {
      const productivity = batch.productivity ?? (batch.plannedQuantity ? ((batch.harvestedQuantity / batch.plannedQuantity) * 100).toFixed(2) : 0);
      const batchId = entityId(batch);
      const planNames = (batch.plans || []).map((plan) => plan.name || plan).join(', ') || 'No plans assigned';
      const batchTasks = state.tasks.filter((task) => entityId(task.batch) === batchId);
      const pendingTasks = batchTasks.filter((task) => task.status === 'pending').length;
      const completedTasks = batchTasks.filter((task) => task.status === 'completed').length;
      const batchMeasurements = state.measurements.filter((measurement) => entityId(measurement.batch) === batchId);
      const latestMeasurement = batchMeasurements
        .slice()
        .sort((a, b) => new Date(b.measuredAt) - new Date(a.measuredAt))[0];
      const latestText = latestMeasurement
        ? `${latestMeasurement.temperature ?? '-'}C · ${latestMeasurement.humidity ?? '-'}% · ${latestMeasurement.lightIntensity ?? '-'} lx`
        : 'No measurements yet';
      const losses = (batch.losses || []).reduce((sum, loss) => sum + Number(loss.quantity || 0), 0);
      const endDate = batch.actualEndDate ? batch.actualEndDate.slice(0, 10) : '';
      const plan = firstRegularPlan(batch);
      const selectedPlanId = entityId(plan);
      const planOptions = state.plans
        .map((candidate) => `<option value="${candidate._id}" ${candidate._id === selectedPlanId ? 'selected' : ''}>${candidate.name}</option>`)
        .join('');
      const plannedDays = plan?.estimatedCycleDays;
      const start = batch.actualStartDate ? new Date(batch.actualStartDate) : null;
      const end = batch.actualEndDate ? new Date(batch.actualEndDate) : new Date();
      const actualDays = start ? Math.max(0, Math.ceil((end - start) / 86400000)) : null;
      const timeComparison = plannedDays && actualDays !== null ? `${actualDays} actual days vs ${plannedDays} planned days` : 'No planned cycle comparison';
      const managerControls = roleAllows('Manager', 'Administrator')
        ? `<form class="batch-status-form compact-form" data-batch-id="${batchId}">
            <label>Status<select name="status">
              <option value="active" ${batch.status === 'active' ? 'selected' : ''}>active</option>
              <option value="completed" ${batch.status === 'completed' ? 'selected' : ''}>completed</option>
              <option value="compromised" ${batch.status === 'compromised' ? 'selected' : ''}>compromised</option>
            </select></label>
            <label>End date<input name="actualEndDate" type="date" value="${endDate}" /></label>
            <label>Harvested<input name="harvestedQuantity" type="number" min="0" value="${batch.harvestedQuantity || 0}" /></label>
            <label>Assigned plan<select name="plan">${planOptions}</select></label>
            <button type="submit">Update batch</button>
          </form>
          <form class="batch-split-form compact-form" data-batch-id="${batchId}">
            <label>New code<input name="code" placeholder="${batch.code}-A" required /></label>
            <label>Split quantity<input name="plannedQuantity" type="number" min="1" required /></label>
            <label>Start date<input name="actualStartDate" type="date" /></label>
            <button type="submit">Split batch</button>
          </form>`
        : '';
      return card(
        batch.code,
        `<div class="batch-details">
          <p>${batch.herb?.commonName || ''} · planned ${batch.plannedQuantity} · harvested ${batch.harvestedQuantity || 0} · losses ${losses}</p>
          <p class="muted">Plans: ${planNames}</p>
          <p class="muted">Start: ${batch.actualStartDate ? batch.actualStartDate.slice(0, 10) : '-'} · End: ${endDate || '-'}</p>
          <p class="muted">Tasks: ${pendingTasks} pending · ${completedTasks} completed</p>
          <p class="muted">Measurements: ${batchMeasurements.length} total · latest ${latestText}</p>
          <p class="muted">Productivity: ${productivity}%</p>
          <p class="muted">Time comparison: ${timeComparison}</p>
        </div>
        <form class="batch-loss-form compact-form" data-batch-id="${batchId}">
          <label>Loss quantity<input name="quantity" type="number" min="0" step="0.1" required /></label>
          <label>Reason<input name="reason" required /></label>
          <button type="submit">Register loss</button>
        </form>
        ${managerControls}`,
        [{ text: batch.status, className: batch.status === 'active' ? 'ok' : 'warning' }]
      );
    })
    .join('');
}

function renderHerbs() {
  const target = $('#herbList');
  if (!target) return;
  target.innerHTML = state.herbs
    .map((herb) =>
      card(
        herb.commonName,
        `<p>${herb.scientificName || '-'} · ${herb.variety || '-'}</p>
        <p class="muted">${herb.description || ''}</p>
        <p class="muted">Expected temp: ${herb.idealTemperature?.min ?? '-'}-${herb.idealTemperature?.max ?? '-'} · humidity: ${herb.idealHumidity?.min ?? '-'}-${herb.idealHumidity?.max ?? '-'} · light: ${herb.idealLight?.min ?? '-'}-${herb.idealLight?.max ?? '-'}</p>
        ${roleAllows('Manager', 'Administrator') ? `<form class="herb-edit-form compact-form" data-herb-id="${herb._id}">
          <label>Common name<input name="commonName" value="${herb.commonName || ''}" required /></label>
          <label>Scientific name<input name="scientificName" value="${herb.scientificName || ''}" /></label>
          <label>Variety<input name="variety" value="${herb.variety || ''}" /></label>
          <label>Description<input name="description" value="${herb.description || ''}" /></label>
          <label>Temp min<input name="temperatureMin" type="number" value="${herb.idealTemperature?.min ?? ''}" /></label>
          <label>Temp max<input name="temperatureMax" type="number" value="${herb.idealTemperature?.max ?? ''}" /></label>
          <label>Humidity min<input name="humidityMin" type="number" value="${herb.idealHumidity?.min ?? ''}" /></label>
          <label>Humidity max<input name="humidityMax" type="number" value="${herb.idealHumidity?.max ?? ''}" /></label>
          <label>Light min<input name="lightMin" type="number" value="${herb.idealLight?.min ?? ''}" /></label>
          <label>Light max<input name="lightMax" type="number" value="${herb.idealLight?.max ?? ''}" /></label>
          <button type="submit">Update herb</button>
        </form>` : ''}`,
        [{ text: herb.active === false ? 'inactive' : 'active', className: herb.active === false ? 'warning' : 'ok' }]
      )
    )
    .join('');
}

function renderTasks() {
  const filteredTasks = filteredTaskList();
  const pendingRows = filteredTasks.filter((task) => task.status === 'pending').map(taskRow).join('');
  const completedRows = filteredTasks.filter((task) => task.status === 'completed').map(taskRow).join('');
  const selectedStatus = $('#taskStatusFilter')?.value || 'all';
  $('#taskList').innerHTML = state.tasks.filter((task) => task.status === 'pending').map(taskRow).join('') || '<p class="muted">No pending tasks.</p>';
  $('#pendingTaskList').innerHTML =
    selectedStatus === 'completed' ? '<p class="muted">Status filter is set to completed.</p>' : pendingRows || '<p class="muted">No matching pending tasks.</p>';
  $('#completedTaskList').innerHTML =
    selectedStatus === 'pending' ? '<p class="muted">Status filter is set to pending.</p>' : completedRows || '<p class="muted">No matching completed tasks.</p>';
}

function filteredTaskList() {
  const search = ($('#taskSearch')?.value || '').trim().toLowerCase();
  const status = $('#taskStatusFilter')?.value || 'all';
  const type = $('#taskTypeFilter')?.value || 'all';
  const batch = $('#taskBatchFilter')?.value || 'all';
  return state.tasks.filter((task) => {
    const haystack = [task.type, task.status, task.batch?.code, task.plan?.name, task.notes, task.dueAt].filter(Boolean).join(' ').toLowerCase();
    return (
      (!search || haystack.includes(search)) &&
      (status === 'all' || task.status === status) &&
      (type === 'all' || task.type === type) &&
      (batch === 'all' || entityId(task.batch) === batch)
    );
  });
}

function taskRow(task) {
  const due = task.dueAt ? new Date(task.dueAt).toLocaleString() : 'No due date';
  const planName = task.plan?.name ? ` · ${task.plan.name}` : '';
  const action = task.status === 'pending' ? `<button data-complete="${task._id}">Complete</button>` : '<span class="pill ok">completed</span>';
  return `<div class="row"><div><strong>${task.type}</strong><div class="muted">${task.batch?.code || ''}${planName} · ${due}</div>${task.notes ? `<div class="muted">${task.notes}</div>` : ''}</div>${action}</div>`;
}

function renderMeasurements() {
  $('#measurementList').innerHTML = state.measurements
    .slice(0, 20)
    .map((m) => {
      const batch = state.batches.find((candidate) => entityId(candidate) === entityId(m.batch));
      const plan = firstRegularPlan(batch);
      const ranges = plan?.ranges || {};
      const expected = ranges.temperature
        ? `Expected: ${ranges.temperature.min}-${ranges.temperature.max}C · ${ranges.humidity?.min}-${ranges.humidity?.max}% · ${ranges.lightIntensity?.min}-${ranges.lightIntensity?.max} lx`
        : 'Expected values unavailable';
      return `<div class="row"><div><strong>${m.batch?.code || batch?.code || ''}</strong><div class="muted">${new Date(m.measuredAt).toLocaleString()}</div><div class="muted">${expected}</div></div><span>${m.temperature ?? '-'}C · ${m.humidity ?? '-'}% · ${m.lightIntensity ?? '-'} lx</span></div>`;
    })
    .join('');
}

function renderAlerts() {
  const alerts = filteredAlertList();
  $('#alertList').innerHTML = alerts.length
    ? alerts
    .map((alert) => {
      const className = alert.severity === 'Critical' ? 'critical' : alert.severity === 'Warning' ? 'warning' : '';
      const ignoreButton = roleAllows('Manager', 'Administrator') && alert.status === 'Open' ? `<button data-ignore="${alert._id}">Ignore</button>` : '';
      const resolveButton = alert.status === 'Open' ? `<button data-resolve="${alert._id}">Resolve</button>` : '';
      return card(
        alert.reason,
        `<p>${alert.suggestedAction || 'Review alert'} ${alert.executedAction ? `Executed: ${alert.executedAction}.` : ''}</p><div class="inline">${resolveButton}${ignoreButton}</div>`,
        [{ text: alert.severity, className }, { text: alert.status }, { text: alert.automationMode }]
      );
    })
    .join('')
    : '<p class="muted">No matching alerts.</p>';
}

function filteredAlertList() {
  const search = ($('#alertSearch')?.value || '').trim().toLowerCase();
  const status = $('#alertStatusFilter')?.value || 'all';
  const severity = $('#alertSeverityFilter')?.value || 'all';
  const mode = $('#alertModeFilter')?.value || 'all';
  return state.alerts.filter((alert) => {
    const haystack = [
      alert.reason,
      alert.suggestedAction,
      alert.executedAction,
      alert.status,
      alert.severity,
      alert.automationMode,
      alert.batch?.code
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return (
      (!search || haystack.includes(search)) &&
      (status === 'all' || alert.status === status) &&
      (severity === 'all' || alert.severity === severity) &&
      (mode === 'all' || alert.automationMode === mode)
    );
  });
}

async function renderHistory() {
  const history = await GreenStorage.getHistory();
  const pending = await GreenStorage.getPendingOperations();
  $('#offlineQueueCount').textContent = pending.length;
  $('#historyList').innerHTML = history
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8)
    .map((item) => `<div class="row"><strong>${item.action}</strong><span class="muted">${new Date(item.at).toLocaleString()}</span></div>`)
    .join('');
}

function renderAudit() {
  $('#auditList').innerHTML = state.audit
    .slice(0, 20)
    .map((log) => `<div class="row"><strong>${log.action} ${log.entityType}</strong><span class="muted">${log.user?.name || 'system'} · ${new Date(log.createdAt).toLocaleString()}</span></div>`)
    .join('');
}

function renderUsers() {
  const target = $('#userList');
  if (!target) return;
  if (!roleAllows('Administrator')) {
    target.innerHTML = '<p class="muted">Only Administrators can manage users.</p>';
    return;
  }
  target.innerHTML = state.users
    .map(
      (user) =>
        `<form class="user-edit-form row" data-user-id="${user._id}">
          <div><strong>${user.name}</strong><div class="muted">${user.email}</div></div>
          <label>Role<select name="role">
            <option ${user.role === 'Technician' ? 'selected' : ''}>Technician</option>
            <option ${user.role === 'Manager' ? 'selected' : ''}>Manager</option>
            <option ${user.role === 'Administrator' ? 'selected' : ''}>Administrator</option>
          </select></label>
          <label>Active<select name="active">
            <option value="true" ${user.active ? 'selected' : ''}>active</option>
            <option value="false" ${!user.active ? 'selected' : ''}>inactive</option>
          </select></label>
          <button type="submit">Update user</button>
        </form>`
    )
    .join('');
}

function render() {
  const user = GreenStorage.getUser();
  $('#loginPanel').classList.toggle('hidden', Boolean(user));
  $('#appPanel').classList.toggle('hidden', !user);
  $('#logoutBtn').classList.toggle('hidden', !user);
  $('#userLine').textContent = user ? `${user.name} · ${user.role}` : 'Not signed in';
  $$('.manager-panel').forEach((panel) => panel.classList.toggle('hidden', !roleAllows('Manager', 'Administrator')));
  $$('.admin-panel').forEach((panel) => panel.classList.toggle('hidden', !roleAllows('Administrator')));
  fillSelects();
  $('#batchCount').textContent = state.batches.length;
  $('#pendingCount').textContent = state.tasks.filter((t) => t.status === 'pending').length;
  $('#openAlertCount').textContent = state.alerts.filter((a) => a.status === 'Open').length;
  renderPlans();
  renderBatches();
  renderHerbs();
  renderTasks();
  renderMeasurements();
  renderAlerts();
  renderAudit();
  renderUsers();
  renderHistory();
}

function planPayload(values) {
  const base = { name: values.name, herb: values.herb, type: values.type, automationMode: values.automationMode };
  if (values.type === 'regular') {
    return {
      ...base,
      ranges: {
        temperature: { min: Number(values.tempMin), max: Number(values.tempMax) },
        humidity: { min: Number(values.humidityMin), max: Number(values.humidityMax) },
        lightIntensity: { min: Number(values.lightMin), max: Number(values.lightMax) }
      },
      wateringPlan: values.wateringPlan,
      fertilizationSchedule: values.fertilizationSchedule,
      estimatedCycleDays: Number(values.estimatedCycleDays)
    };
  }
  if (values.type === 'emergency') {
    return {
      ...base,
      emergency: {
        minimumIntervalHours: Number(values.minimumIntervalHours),
        interventionType: values.interventionType,
        dosageOrIntensity: values.dosageOrIntensity
      }
    };
  }
  return { ...base, oneTime: { authorizationNote: 'Authorized from frontend by manager' } };
}

function taskPayload(values) {
  const dueAt = values.dueDate ? new Date(`${values.dueDate}T${values.dueTime || '09:00'}`).toISOString() : undefined;
  return {
    batch: values.batch,
    plan: values.plan || undefined,
    type: values.type,
    dueAt,
    notes: values.notes
  };
}

function planEditPayload(existingPlan, values) {
  const payload = { name: values.name, automationMode: values.automationMode };
  if (existingPlan.type === 'regular') {
    payload.ranges = {
      temperature: { min: Number(values.tempMin), max: Number(values.tempMax) },
      humidity: { min: Number(values.humidityMin), max: Number(values.humidityMax) },
      lightIntensity: { min: Number(values.lightMin), max: Number(values.lightMax) }
    };
    payload.wateringPlan = values.wateringPlan;
    payload.fertilizationSchedule = values.fertilizationSchedule;
    payload.estimatedCycleDays = Number(values.estimatedCycleDays);
  }
  if (existingPlan.type === 'emergency') {
    payload.emergency = {
      minimumIntervalHours: Number(values.minimumIntervalHours),
      interventionType: values.interventionType,
      dosageOrIntensity: values.dosageOrIntensity
    };
  }
  return payload;
}

function applyAutomaticPlanDefaults(form, force = false) {
  const values = formValues(form);
  const selectedHerb = state.herbs.find((herb) => herb._id === values.herb);
  const defaults = {
    name: selectedHerb ? `${selectedHerb.commonName} Automatic Cycle` : 'Automatic Cultivation Cycle',
    tempMin: selectedHerb?.idealTemperature?.min ?? 20,
    tempMax: selectedHerb?.idealTemperature?.max ?? 28,
    humidityMin: selectedHerb?.idealHumidity?.min ?? 50,
    humidityMax: selectedHerb?.idealHumidity?.max ?? 70,
    lightMin: selectedHerb?.idealLight?.min ?? 12000,
    lightMax: selectedHerb?.idealLight?.max ?? 24000,
    wateringPlan: 'Automatic irrigation when humidity is below minimum range',
    fertilizationSchedule: 'Suggest fertilization every 14 days based on task history',
    estimatedCycleDays: 45,
    minimumIntervalHours: 12,
    interventionType: 'automatic climate correction',
    dosageOrIntensity: 'medium intensity'
  };
  Object.entries(defaults).forEach(([name, value]) => {
    const field = form.elements[name];
    if (field && (force || !String(field.value || '').trim())) field.value = value;
  });
}

function attachEvents() {
  $$('.nav').forEach((button) => button.addEventListener('click', () => showView(button.dataset.view)));
  $('#loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = formValues(event.target);
    const data = await API.login(values.email, values.password);
    GreenStorage.setSession(data.token, data.user);
    await GreenStorage.addHistory({ action: 'login' });
    await loadAll();
    toast('Signed in');
  });
  $('#logoutBtn').addEventListener('click', () => {
    GreenStorage.clearSession();
    render();
  });
  $('#syncBtn').addEventListener('click', async () => {
    const count = await API.syncPending();
    await loadAll();
    toast(`Synchronized ${count} pending operation(s)`);
  });
  ['taskSearch', 'taskStatusFilter', 'taskTypeFilter', 'taskBatchFilter'].forEach((id) => {
    const element = $(`#${id}`);
    if (element) element.addEventListener('input', renderTasks);
    if (element) element.addEventListener('change', renderTasks);
  });
  ['alertSearch', 'alertStatusFilter', 'alertSeverityFilter', 'alertModeFilter'].forEach((id) => {
    const element = $(`#${id}`);
    if (element) element.addEventListener('input', renderAlerts);
    if (element) element.addEventListener('change', renderAlerts);
  });
  $('#planForm select[name="automationMode"]').addEventListener('change', (event) => {
    if (event.target.value === 'Automatic') applyAutomaticPlanDefaults($('#planForm'), true);
  });
  $('#planForm select[name="herb"]').addEventListener('change', () => {
    const planForm = $('#planForm');
    if (planForm.elements.automationMode.value === 'Automatic') applyAutomaticPlanDefaults(planForm);
  });
  $('#planForm').addEventListener('submit', async (event) => submitForm(event, 'plans', planPayload(formValues(event.target))));
  $('#batchForm').addEventListener('submit', async (event) => {
    const values = formValues(event.target);
    await submitForm(event, 'batches', {
      code: values.code,
      herb: values.herb,
      plans: [values.plan],
      actualStartDate: values.actualStartDate,
      plannedQuantity: Number(values.plannedQuantity),
      notes: values.notes
    });
  });
  $('#taskForm').addEventListener('submit', async (event) => submitForm(event, 'tasks', taskPayload(formValues(event.target))));
  $('#herbForm').addEventListener('submit', async (event) => submitForm(event, 'herbs', herbPayload(formValues(event.target))));
  $('#measurementForm').addEventListener('submit', async (event) => {
    const values = formValues(event.target);
    await submitForm(event, 'measurements', {
      batch: values.batch,
      sensorId: values.sensorId,
      temperature: values.temperature === '' ? null : Number(values.temperature),
      humidity: values.humidity === '' ? null : Number(values.humidity),
      lightIntensity: values.lightIntensity === '' ? null : Number(values.lightIntensity)
    });
  });
  $('#userForm').addEventListener('submit', async (event) => submitForm(event, 'users', formValues(event.target)));
  $('#importForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    await API.importHerbs(new FormData(event.target));
    await GreenStorage.addHistory({ action: 'import herbs' });
    await loadAll();
  });
  document.body.addEventListener('submit', async (event) => {
    if (event.target.classList.contains('herb-edit-form')) {
      event.preventDefault();
      await API.update('herbs', event.target.dataset.herbId, herbPayload(formValues(event.target)));
      await GreenStorage.addHistory({ action: 'update herb' });
      await loadAll();
      toast('Herb updated');
    }
    if (event.target.classList.contains('plan-edit-form')) {
      event.preventDefault();
      const plan = state.plans.find((candidate) => candidate._id === event.target.dataset.planId);
      await API.update('plans', event.target.dataset.planId, planEditPayload(plan, formValues(event.target)));
      await GreenStorage.addHistory({ action: 'update plan' });
      await loadAll();
      toast('Plan updated');
    }
    if (event.target.classList.contains('user-edit-form')) {
      event.preventDefault();
      const values = formValues(event.target);
      await API.update('users', event.target.dataset.userId, {
        role: values.role,
        active: values.active === 'true'
      });
      await GreenStorage.addHistory({ action: 'update user' });
      await loadAll();
      toast('User updated');
    }
    if (event.target.classList.contains('batch-status-form')) {
      event.preventDefault();
      const values = formValues(event.target);
      const payload = {
        status: values.status,
        harvestedQuantity: Number(values.harvestedQuantity || 0),
        plans: values.plan ? [values.plan] : undefined
      };
      if (values.actualEndDate) payload.actualEndDate = values.actualEndDate;
      await API.updateBatch(event.target.dataset.batchId, payload);
      await GreenStorage.addHistory({ action: 'update batch' });
      await loadAll();
      toast('Batch updated');
    }
    if (event.target.classList.contains('batch-loss-form')) {
      event.preventDefault();
      const values = formValues(event.target);
      await API.registerBatchLoss(event.target.dataset.batchId, {
        quantity: Number(values.quantity),
        reason: values.reason
      });
      await GreenStorage.addHistory({ action: 'register batch loss' });
      event.target.reset();
      await loadAll();
      toast('Loss registered');
    }
    if (event.target.classList.contains('batch-split-form')) {
      event.preventDefault();
      const values = formValues(event.target);
      const payload = {
        code: values.code,
        plannedQuantity: Number(values.plannedQuantity)
      };
      if (values.actualStartDate) payload.actualStartDate = values.actualStartDate;
      await API.splitBatch(event.target.dataset.batchId, payload);
      await GreenStorage.addHistory({ action: 'split batch' });
      event.target.reset();
      await loadAll();
      toast('Batch split created');
    }
  });
  document.body.addEventListener('click', async (event) => {
    const complete = event.target.dataset.complete;
    const resolve = event.target.dataset.resolve;
    const ignore = event.target.dataset.ignore;
    const exportFormat = event.target.dataset.export;
    if (exportFormat) await API.downloadReport(exportFormat);
    if (complete) await API.completeTask(complete);
    if (resolve) await API.resolveAlert(resolve);
    if (ignore) {
      const justification = prompt('Justification for ignoring this alert');
      if (!justification) return;
      await API.ignoreAlert(ignore, justification);
    }
    if (complete || resolve || ignore) {
      await GreenStorage.addHistory({ action: complete ? 'complete task' : resolve ? 'resolve alert' : 'ignore alert' });
      await loadAll();
    }
  });
}

async function submitForm(event, resource, payload) {
  event.preventDefault();
  const result = await API.create(resource, payload);
  await GreenStorage.addHistory({ action: result.queued ? `queue ${resource}` : `create ${resource}` });
  event.target.reset();
  await loadAll();
  toast(result.queued ? 'Saved offline and queued for sync' : 'Saved');
}

window.addEventListener('online', () => {
  updateNetwork();
  toast('Back online');
});
window.addEventListener('offline', updateNetwork);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');

attachEvents();
updateNetwork();
showView(GreenStorage.getLastView());
if (GreenStorage.getToken()) loadAll();
render();
