// 흑서방사주 - 풀이 기준연도
// 기준연도가 올해면 '오늘'부터, 다른 해면 그 해 1월 1일부터 운을 봐요.
const HSRef = {
  year: null,
  set(y) { this.year = y ? +y : null; },
  thisYear() { return new Date().getFullYear(); },
  y() { return this.year || this.thisYear(); },
  isCurrent() { return this.y() === this.thisYear(); },
  // 기준이 되는 날
  date() { return this.isCurrent() ? new Date() : new Date(this.y(), 0, 1); },
  // '올해' / '2027년', '내년' / '2028년'
  yw() { return this.isCurrent() ? '올해' : `${this.y()}년`; },
  nyw() { return this.isCurrent() ? '내년' : `${this.y() + 1}년`; },
  // 월운 12개월: 올해면 다음 달부터 12개월, 다른 해면 그 해 1~12월
  months() {
    const out = [];
    for (let i = 0; i < 12; i++) {
      const d = this.isCurrent()
        ? new Date(new Date().getFullYear(), new Date().getMonth() + i + 1, 15)
        : new Date(this.y(), i, 15);
      out.push({ date: d, label: `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}` });
    }
    return out;
  },
  // 시기별 전략 6개 시점
  timeline() {
    const f = d => `${d.getFullYear()}. ${String(d.getMonth() + 1).padStart(2, '0')}. ${String(d.getDate()).padStart(2, '0')}`;
    if (this.isCurrent()) {
      const t = new Date();
      const add = (days, months = 0) => { const d = new Date(t); d.setMonth(d.getMonth() + months); d.setDate(d.getDate() + days); return d; };
      return [['오늘', t], ['1주일 뒤', add(7)], ['1개월 뒤', add(0, 1)], ['3개월 뒤', add(0, 3)], ['6개월 뒤', add(0, 6)], ['1년 뒤', add(0, 12)]]
        .map(([when, d], i) => ({ when, d, date: f(d), yearly: i === 5 }));
    }
    const y = this.y();
    return [['새해 첫날', new Date(y, 0, 1)], ['봄 (3월)', new Date(y, 2, 1)], ['여름 (6월)', new Date(y, 5, 1)], ['가을 (9월)', new Date(y, 8, 1)], ['겨울 (12월)', new Date(y, 11, 1)], ['그다음 해', new Date(y + 1, 0, 1)]]
      .map(([when, d], i) => ({ when, d, date: f(d), yearly: i === 5 }));
  }
};
