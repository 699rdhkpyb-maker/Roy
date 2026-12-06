/* 成长经济系统四场景集成模拟：挂机收益 / 七日去重 / 集市限购 / 灵契认主 */
const G = require('../growth-economy.js');
const r = G.rules;
const H = 3600000;
const now = new Date('2026-12-07T12:00:00').getTime();
let pass = 0, total = 0;
function t(name, cond) {
  total++;
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else console.log('  ✗ ' + name);
}

console.log('场景1: 挂机收益与边界');
t('无护法8小时 = 48 修行值', r.idleGain(now, now - 8 * H, 1, false, 0, 0).gain === 48);
t('本命圆满12小时封顶 = 96', r.idleGain(now, now - 12 * H, 4, true, 0, 0).gain === 96);
t('相熟护法8小时 = 52', r.idleGain(now, now - 8 * H, 2, false, 0, 0).gain === 52);
t('行囊扩容后容量10小时', r.capHoursFor(1, false, 2) === 10);
t('本命第四相容量12小时', r.capHoursFor(4, true, 2) === 12);
t('时间回拨不产出', r.idleGain(now, now + H, 4, true, 0, 0).gain === 0);
t('超容量标记已封顶', r.idleGain(now, now - 9 * H, 1, false, 0, 0).capped === true);
t('单日领取封顶120', r.dailyGain(200, 0).cultivation === 120);
t('溢出80可换8灵石', Math.floor(r.dailyGain(200, 0).overflow / 10) === 8);
t('已领50只再给70', r.dailyGain(100, 50).cultivation === 70);

console.log('场景2: 七日登临去重与循环');
const day = '2026-12-07';
t('同日重复进入不重复发', r.nextStreak(3, day, day).isNew === false);
t('昨日续上 +1', r.nextStreak(3, '2026-12-06', day).streak === 4);
t('断签重置为1', r.nextStreak(5, '2026-12-03', day).streak === 1);
t('断签标记可供埋点', r.nextStreak(5, '2026-12-03', day).broken === true);
t('第七天后开启新一轮', r.nextStreak(7, '2026-12-06', day).streak === 1);
t('奖励表含第7天100', JSON.stringify(r.LOGIN_REWARDS) === '[3,5,5,8,8,10,100]');
t('一轮合计139灵石', r.LOGIN_REWARDS.reduce((a, b) => a + b, 0) === 139);
t('第7天奖励100', r.loginReward(7) === 100);

console.log('场景3: 灵石集市限购');
const dailyItem = { id: 'incense', cost: 8, period: 'day' };
const foreverItem = { id: 'bag_cap', cost: 30, period: 'forever' };
const dk = 'incense|' + r.periodKey('day', now);
const fk = 'bag_cap|forever';
t('余额足够可买', r.canBuy(10, dailyItem, []).ok === true);
t('灵石不足拒绝', r.canBuy(7, dailyItem, []).ok === false);
t('每日品当日限购', r.canBuy(50, dailyItem, [dk]).ok === false);
t('永久品不可复购', r.canBuy(500, foreverItem, [fk]).ok === false);
t('每日品跨日重置', r.canBuy(50, dailyItem, ['incense|2026-12-06']).ok === true);
t('周期键按周归一', /^makeup\|2026-W\d\d$/.test('makeup|' + r.periodKey('week', now)));
t('修行值换灵石单向：商品表无换修行值', G.ITEMS.every(x => x.id !== 'cultivation'));

console.log('场景4: 灵契认主与本命');
t('三缘缺照面不可认主', r.canBond(1, 1, 29999).ok === false);
t('三缘齐备可认主', r.canBond(1, 1, 30000).ok === true);
t('缺缘清单可读', r.canBond(0, 0, 0).missing.length === 3);
const bonds = [
  { pet_key: 'dragon', bonded_at: new Date(now - 2 * H).toISOString(), is_destiny: true, destiny_since: new Date(now - 2 * H).toISOString() },
  { pet_key: 'fox', bonded_at: new Date(now - 3 * H).toISOString(), is_destiny: false, destiny_since: null }
];
t('未认主不可设本命', r.canSetDestiny([], 'fox', now, false).ok === false);
t('七日内换本命被拒', r.canSetDestiny(bonds, 'fox', now, false).ok === false);
t('换契券可绕过冷却', r.canSetDestiny(bonds, 'fox', now, true).ok === true);
t('已是本命不可重复设', r.canSetDestiny(bonds, 'dragon', now, true).ok === false);
t('七日后可换本命', r.canSetDestiny(bonds, 'fox', now + 8 * 24 * H, false).ok === true);

console.log('RESULT: ' + pass + '/' + total + ' PASS');
process.exit(pass === total ? 0 : 1);
