/* Execution budget amounts are whole KRW. Blank and zero are distinct. */
(function (root) {
  'use strict';
  const fields = ['budget', 'actual', 'additional', 'target'];
  function amount(value) {
    if (value === null || value === undefined || value === '') return null;
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
  }
  function parse(value) {
    const text = String(value ?? '').trim();
    if (!text) return null;
    if (!/^(\d+|\d{1,3}(,\d{3})+)$/.test(text)) throw Error('금액은 0 이상의 정수로 입력해 주세요.');
    const number = Number(text.replace(/,/g, ''));
    if (!Number.isSafeInteger(number)) throw Error('입력 가능한 금액 범위를 초과했습니다.');
    return number;
  }
  function calculate(row) {
    const values = Object.fromEntries(fields.map(key => [key, amount(row[key])]));
    const {budget, actual, additional, target} = values;
    const remaining = budget !== null && actual !== null ? budget - actual : null;
    const forecast = actual !== null && additional !== null ? actual + additional : null;
    if (forecast !== null && !Number.isSafeInteger(forecast)) throw Error('준공 예상원가가 계산 가능한 금액 범위를 초과했습니다.');
    const ceiling = budget !== null && target !== null ? budget - target : null;
    const saving = budget !== null && forecast !== null ? budget - forecast : null;
    const needed = ceiling !== null && forecast !== null ? Math.max(0, forecast - ceiling) : null;
    return {...values, remaining, forecast, saving, ceiling, needed,
      rate: budget !== null && budget > 0 && actual !== null ? actual / budget * 100 : null,
      invalidTarget: budget !== null && target !== null && target > budget,
      impossibleTarget: ceiling !== null && actual !== null && actual > ceiling,
      overrun: budget !== null && forecast !== null ? Math.max(0, forecast - budget) : null};
  }
  function summarize(rows) {
    const data = rows.map(calculate);
    const sum = key => {
      if (!data.length || !data.every(row => row[key] !== null)) return null;
      const total = data.reduce((total, row) => total + row[key], 0);
      if (!Number.isSafeInteger(total)) throw Error('합계가 계산 가능한 금액 범위를 초과했습니다.');
      return total;
    };
    const totals = calculate(Object.fromEntries(fields.map(key => [key, sum(key)])));
    // Keep each trade's shortfall visible even if another trade has a surplus.
    return {...totals, tradeNeeded: sum('needed'), count: rows.length,
      incomplete: data.some(row => fields.some(key => row[key] === null))};
  }
  const api = {fields, amount, parse, calculate, summarize};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ExecutionBudget = api;
})(typeof window === 'object' ? window : globalThis);
