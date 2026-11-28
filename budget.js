/* Per-project execution budgets; existing IndexedDB and JSON backups are retained. */
'use strict';
function ebRows(project) {
  return Array.isArray(project?.executionBudget?.rows) ? project.executionBudget.rows : [];
}
function ebMoney(value) {
  return value === null || value === undefined ? '미입력' : value.toLocaleString('ko-KR') + '원';
}
function ebRate(value) { return value === null ? '—' : value.toLocaleString('ko-KR', {maximumFractionDigits:1}) + '%'; }
function ebValue(label, value, percentage=false) {
  return `<div><dt>${label}</dt><dd class="${value !== null && value < 0 ? 'budget-negative' : ''}">${percentage ? ebRate(value) : ebMoney(value)}</dd></div>`;
}
function renderProjectBudget(box) {
  const owner = projects.find(p => p.id === projectId);
  if (!owner) return;
  const rows = ebRows(owner), totals = ExecutionBudget.summarize(rows);
  const stat = (label, value, emphasis=false, percentage=false) => `<div class="budget-stat ${emphasis?'emphasis':''}"><span>${label}</span><strong class="${value !== null && value < 0?'budget-negative':''}">${percentage?ebRate(value):ebMoney(value)}</strong></div>`;
  box.innerHTML = `<section class="budget-panel" aria-label="실행예산 관리">
    <div class="budget-heading"><div><h2>실행예산 관리</h2><p class="muted">${esc(owner.name)} · ${rows.length}개 공정 · 금액 단위: 원</p></div><button class="btn" id="ebAdd">+ 공정 추가</button></div>
    <p class="budget-help">공정별 누적 지출과 앞으로 쓸 금액을 입력하면 잔여예산과 준공 예상원가를 계산합니다.</p>
    ${rows.length ? `<div class="budget-summary">
      ${stat('전체 실행예산',totals.budget)}${stat('실제 지출액',totals.actual)}${stat('잔여예산',totals.remaining,true)}
      ${stat('집행률',totals.rate,false,true)}${stat('예상 추가 지출',totals.additional)}${stat('준공 예상원가',totals.forecast,true)}
      ${stat('절감 목표',totals.target)}${stat('예상 절감액',totals.saving)}${stat('목표까지 더 줄일 금액',totals.needed,true)}
    </div>${totals.incomplete?'<p class="budget-warning">미입력 금액이 있습니다. 해당 항목의 전체 합계와 관련 계산은 입력을 마칠 때 표시됩니다. 지출이나 목표가 없으면 0을 입력하세요.</p>':''}
    ${totals.overrun>0?`<p class="budget-warning">준공 시 전체 예산보다 ${ebMoney(totals.overrun)} 초과할 것으로 예상됩니다.</p>`:''}
    ${totals.tradeNeeded>0?`<p class="budget-help">공정별로 더 줄여야 할 금액의 합계: <strong>${ebMoney(totals.tradeNeeded)}</strong><br>전체 목표는 공정 간 여유 예산을 합산하므로 공정별 부족액 합계와 다를 수 있습니다.</p>`:''}`:''}
    <details class="budget-help"><summary>계산 기준과 입력 방법</summary><ul>
      <li>실제 지출액: 해당 공정에 지금까지 지출한 누적 금액입니다.</li>
      <li>예상 추가 지출: 앞으로 준공까지 더 지출할 금액입니다. 실제 지출액은 포함하지 않습니다.</li>
      <li>잔여예산 = 실행예산 − 실제 지출액</li><li>집행률 = 실제 지출액 ÷ 실행예산 × 100 (실행예산이 0이면 —)</li>
      <li>준공 예상원가 = 실제 지출액 + 예상 추가 지출</li><li>절감 목표: 실행예산에서 줄이고 싶은 금액입니다.</li>
      <li>예상 절감액 = 실행예산 − 준공 예상원가 (음수는 예상 초과액)</li>
      <li>목표까지 더 줄일 금액 = 준공 예상원가 − (실행예산 − 절감 목표), 0 미만은 0</li>
      <li>절감 목표를 바꿔도 준공 예상원가는 변하지 않습니다. 모든 금액은 같은 부가세 기준으로 입력하세요.</li>
      <li>빈칸은 미입력입니다. 0원과 구분하며, 각 합계는 모든 공정의 해당 금액이 입력되면 표시됩니다.</li>
    </ul></details>
    <div class="budget-list">${rows.map((row,index)=>{
      const calc=ExecutionBudget.calculate(row);
      return `<article class="budget-card"><div class="budget-heading"><h3>${esc(row.name)}</h3><span class="pill">${calc.overrun>0?'예산 초과 예상':calc.needed>0?'절감 필요':calc.needed===0?'목표 범위 내':'입력 확인'}</span></div>
        <dl>${ebValue('실행예산',calc.budget)}${ebValue('실제 지출액',calc.actual)}${ebValue('잔여예산',calc.remaining)}${ebValue('집행률',calc.rate,true)}</dl>
        ${calc.rate!==null?`<div class="budget-progress" aria-hidden="true"><span style="width:${Math.min(100,calc.rate)}%"></span></div>`:''}
        <dl class="budget-forecast">${ebValue('예상 추가 지출',calc.additional)}${ebValue('준공 예상원가',calc.forecast)}${ebValue('절감 목표',calc.target)}${ebValue('예상 절감액',calc.saving)}${ebValue('목표까지 더 줄일 금액',calc.needed)}</dl>
        ${calc.impossibleTarget?'<p class="budget-warning">이미 지출한 금액이 목표 원가를 넘었습니다. 추가 지출만 줄여서는 절감 목표를 달성할 수 없습니다.</p>':''}
        ${row.memo?`<p class="budget-memo">${esc(row.memo)}</p>`:''}
        <div class="row budget-actions"><button class="btn-outline" data-eb-edit="${index}" aria-label="${esc(row.name)} 금액 수정">금액 수정</button><button class="btn-outline danger" data-eb-delete="${index}" aria-label="${esc(row.name)} 공정 삭제">삭제</button></div>
      </article>`;
    }).join('')}</div>
    ${!rows.length?'<div class="budget-empty"><h3>첫 공정의 예산을 기록해 보세요</h3><p>철거·목공·전기 등 필요한 공정을 추가하세요.<br>금액은 직접 입력하기 전까지 비워 둡니다.</p></div>':''}
    <p class="budget-help">이 현장에만 저장되며, 백업·설정의 JSON 백업과 복원에 함께 포함됩니다.</p>
    <p id="ebStatus" class="budget-meta" role="status" aria-live="polite"></p>
  </section>`;
  box.querySelector('#ebAdd').onclick=()=>editBudgetRow();
  box.querySelectorAll('[data-eb-edit]').forEach(button=>button.onclick=()=>editBudgetRow(rows[Number(button.dataset.ebEdit)].id));
  box.querySelectorAll('[data-eb-delete]').forEach(button=>button.onclick=()=>deleteBudgetRow(owner.id,rows[Number(button.dataset.ebDelete)]));
}
function editBudgetRow(id) {
  const owner=projects.find(p=>p.id===projectId);
  if(!owner)return;
  const current=id?ebRows(owner).find(row=>row.id===id):null;
  if(id&&!current)return;
  const row=current||{id:uid(),name:'',budget:null,actual:null,additional:null,target:null,memo:''};
  const labels={budget:'실행예산',actual:'실제 지출액 (누적)',additional:'예상 추가 지출 (남은 공사)',target:'절감 목표'};
  showModal({title:id?'공정 금액 수정':'공정 추가',body:`<form id="ebForm" class="budget-form">
    <div class="form-col"><label for="ebName">공정명 *</label><input id="ebName" name="name" required maxlength="80" placeholder="예: 철거, 목공, 전기" value="${esc(row.name)}"></div>
    <p class="budget-help">단위: 원 · 지출이나 목표가 없으면 0을 입력하세요. 빈칸은 미입력으로 남습니다.</p>
    <div class="budget-inputs">${ExecutionBudget.fields.map(key=>`<div class="form-col"><label for="eb-${key}">${labels[key]}</label><input id="eb-${key}" name="${key}" inputmode="numeric" autocomplete="off" maxlength="21" placeholder="금액 입력" value="${ExecutionBudget.amount(row[key])===null?'':row[key].toLocaleString('ko-KR')}"></div>`).join('')}</div>
    <div id="ebPreview" class="budget-preview" aria-live="polite"></div><p id="ebError" role="alert"></p>
    <div class="form-col"><label for="ebMemo">메모</label><textarea id="ebMemo" name="memo" maxlength="2000" placeholder="지출 내역, 남은 발주, 절감 방법 등">${esc(row.memo||'')}</textarea></div>
    <button type="submit" class="btn budget-save">저장</button><p class="budget-help">저장을 누르면 이 현장의 금액과 합계에 반영됩니다.</p>
  </form>`});
  const form=document.getElementById('ebForm');
  const read=()=>Object.fromEntries(ExecutionBudget.fields.map(key=>[key,ExecutionBudget.parse(form.elements[key].value)]));
  const preview=()=>{
    try {
      const calc=ExecutionBudget.calculate(read());
      document.getElementById('ebError').textContent=calc.invalidTarget?'절감 목표는 실행예산보다 클 수 없습니다.':'';
      document.getElementById('ebPreview').innerHTML=`<dl>${ebValue('잔여예산',calc.remaining)}${ebValue('집행률',calc.rate,true)}${ebValue('준공 예상원가',calc.forecast)}${ebValue('목표까지 더 줄일 금액',calc.needed)}</dl>${calc.impossibleTarget?'<p class="budget-help">실제 지출액이 이미 목표 원가를 초과했습니다.</p>':''}`;
    }catch(error){document.getElementById('ebError').textContent=error.message;document.getElementById('ebPreview').textContent='금액 입력을 확인해 주세요.';}
  };
  form.addEventListener('input',preview);
  ExecutionBudget.fields.forEach(key=>form.elements[key].addEventListener('blur',()=>{
    try{const value=ExecutionBudget.parse(form.elements[key].value);form.elements[key].value=value===null?'':value.toLocaleString('ko-KR');}catch(_){};
  }));
  preview();
  form.onsubmit=async event=>{
    event.preventDefault();
    const button=form.querySelector('[type=submit]');
    try {
      const values=read(),name=form.elements.name.value.trim();
      if(!name)throw Error('공정명을 입력해 주세요.');
      if(ExecutionBudget.calculate(values).invalidTarget)throw Error('절감 목표는 실행예산보다 클 수 없습니다.');
      button.disabled=true;
      await ebWrite(owner.id,current,{...row,...values,name,memo:form.elements.memo.value.trim(),updatedAt:Date.now()});
      closeModal();
      const status=document.getElementById('ebStatus');if(status)status.textContent='저장되었습니다. '+new Date().toLocaleTimeString('ko-KR');
    }catch(error){document.getElementById('ebError').textContent=error.message;button.disabled=false;}
  };
}
async function ebWrite(ownerId, previous, next) {
  // Read and write within one transaction so independent tabs preserve other rows.
  await new Promise((resolve,reject)=>{
    const transaction=db.transaction('projects','readwrite'),store=transaction.objectStore('projects');
    let failure=null;
    transaction.oncomplete=resolve;
    transaction.onerror=()=>reject(failure||transaction.error||Error('저장에 실패했습니다. 다시 시도해 주세요.'));
    transaction.onabort=()=>reject(failure||transaction.error||Error('저장이 취소되었습니다. 다시 시도해 주세요.'));
    const read=store.get(ownerId);
    read.onsuccess=()=>{
      try {
        const owner=read.result;
        if(!owner)throw Error('현장이 삭제되었습니다. 현장 목록을 다시 확인해 주세요.');
        const rows=ebRows(owner).slice(),index=previous?rows.findIndex(row=>row.id===previous.id):-1;
        if(previous&&(index<0||JSON.stringify(rows[index])!==JSON.stringify(previous)))throw Error('다른 화면에서 이 공정이 변경되었습니다. 창을 닫고 새로고침한 뒤 다시 수정해 주세요.');
        if(next){if(index<0)rows.push(next);else rows[index]=next;}else if(index>=0)rows.splice(index,1);
        const totals=ExecutionBudget.summarize(rows);
        for(const key of ['budget','actual','additional','target','forecast','tradeNeeded']){
          if(totals[key]!==null&&!Number.isSafeInteger(totals[key]))throw Error('합계가 계산 가능한 금액 범위를 초과했습니다.');
        }
        store.put({...owner,executionBudget:{...owner.executionBudget,version:1,rows}});
      }catch(error){failure=error;transaction.abort();}
    };
  });
  markBackupDataChanged();await refresh();
}
async function deleteBudgetRow(ownerId,row) {
  if(!confirm(`“${row.name}” 공정의 예산과 금액을 삭제하시겠습니까?`))return;
  try{await ebWrite(ownerId,row,null);toast('공정을 삭제했습니다.');}catch(error){toast(error.message);}
}
