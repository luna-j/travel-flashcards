// Shared by the three Sejong pages. Resume state lives alongside existing ratings.
const mastery = $('#mastery'), overview = $('#overview'), list = $('#overviewList');
const trigger = $('#position');
let pendingMove;
function matches(c) {
  const level = statuses[c.id] || 'new';
  return (lesson === '全部' || c.lesson === lesson) &&
    (kind === '全部' || c.kind === kind) &&
    (!mastery.value || mastery.value === level ||
     (mastery.value === 'weak' && ['again','maybe'].includes(level)));
}
function restoreReview() {
  const state = saved.review || {};
  for (const el of [$('#lesson'),$('#kind'),mastery]) {
    if ([...el.options].some(o => o.value === state[el.id])) el.value = state[el.id];
    else el.selectedIndex = 0;
  }
  lesson = $('#lesson').value;
  kind = $('#kind').value;
  const ids = cards.filter(matches).map(c => c.id);
  const queue = state.queue;
  if (Array.isArray(queue) && queue.length === ids.length &&
      new Set(queue).size === ids.length && ids.every(id => queue.includes(id))) {
    random = true;
    order = queue;
    cursor = Math.max(0,order.indexOf(state.id));
    $('#random').classList.add('active');
    $('#random').setAttribute('aria-pressed','true');
    $('#random').setAttribute('aria-label','关闭乱序');
    render();
  } else reorder(state.id);
}
function updateReview() {
  clearTimeout(pendingMove);
  const known = cards.filter(c => statuses[c.id] === 'known').length;
  $('#progressText').textContent = known + ' / ' + cards.length;
  $('#progressFill').style.width = known/cards.length*100 + '%';
  document.documentElement.dataset.theme = theme;
  for (const id of ['prev','next','random']) $('#'+id).disabled = !order.length;
  save();
}
function applyFilters() {
  lesson = $('#lesson').value;
  kind = $('#kind').value;
  reorder(current()?.id);
}
for (const el of [$('#lesson'),$('#kind'),mastery]) el.onchange = applyFilters;
$('#ratings').onclick = e => {
  const button = e.target.closest('[data-value]');
  const c = current();
  if (!button || !flipped || !c) return;
  statuses[c.id] = button.dataset.value;
  toast(labels[button.dataset.value]);
  if (!matches(c)) {
    order.splice(cursor,1);
    if (cursor >= order.length) cursor = 0;
    render();
  } else {
    updateReview();
    $('#status').textContent = labels[statuses[c.id]];
    pendingMove = setTimeout(() => move(1),160);
  }
};
trigger.onclick = () => {
  clearTimeout(pendingMove);
  audio.pause();
  $('#audioState').textContent = current()?.audio_status || '';
  list.replaceChildren();
  const groups = new Map();
  cards.forEach((c,i) => {
    if (!matches(c)) return;
    const heading = c.lesson+' · '+c.kind;
    if (!groups.has(heading)) {
      const title = document.createElement('h3');
      title.textContent = heading;
      const grid = document.createElement('div');
      grid.className = c.kind === '单词' ? 'entries words' : 'entries';
      list.append(title,grid);
      groups.set(heading,grid);
    }
    const el = document.createElement('button');
    const number = document.createElement('small');
    number.textContent = i+1;
    const ko = document.createElement('span');
    ko.lang = 'ko';
    ko.textContent = c.front.split('\n')[0];
    const level = statuses[c.id];
    const mark = document.createElement('small');
    mark.className = level || 'new';
    mark.textContent = ({known:'✓',maybe:'△',again:'×'})[level] || '·';
    mark.setAttribute('aria-label',labels[level] || '未复习');
    el.append(number,ko,mark);
    if (current()?.id === c.id) el.setAttribute('aria-current','true');
    el.onclick = () => {
      cursor = order.indexOf(c.id);
      overview.close();
      render();
    };
    groups.get(heading).append(el);
  });
  $('#overviewNote').textContent = order.length ? '按原卡号排列 · '+order.length+' 张' : '没有匹配的卡片，试试清除筛选';
  $('#resetFilters').hidden = !mastery.value && kind === '全部' && lesson === '全部';
  overview.showModal();
  const active = list.querySelector('[aria-current]');
  list.scrollTop = 0;
  active?.focus({preventScroll:true});
  active?.scrollIntoView({block:'center'});
};
$('#resetFilters').onclick = () => {
  for (const el of [$('#lesson'),$('#kind'),mastery]) el.selectedIndex = 0;
  applyFilters();
  trigger.onclick();
};
$('#closeOverview').onclick = () => overview.close();
overview.onclick = e => { if (e.target === overview) overview.close(); };
overview.onclose = () => trigger.focus({preventScroll:true});
restoreReview();
