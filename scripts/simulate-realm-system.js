#!/usr/bin/env node
/* 境界体系集成模拟：五族对照 / 升级边界 / 散修映射 / 只升不降 */
const R = require('../realm-system.js');
let pass = 0, total = 0;
const t = (name, cond) => { total++; if (cond) { pass++; console.log('  ✓ ' + name); } else console.log('  ✗ ' + name); };

console.log('场景1: 五族同阶对照');
const table = R.compareTable();
t('18阶齐全', table.length === 18);
t('每阶五族名称齐全', table.every(r => r.cultivator && r.mortal && r.spirit && r.wild && r.demon));
t('仙门阶为标准列', table[0].cultivator === '有灵根' && table[10].cultivator === '筑基' && table[17].cultivator === '渡劫飞升');
t('各族巅峰不同', new Set(table[17].cultivator + table[17].mortal + table[17].spirit + table[17].wild + table[17].demon).size > 5);

console.log('场景2: 12角色映射');
t('仙凡各2', R.raceOf('cultivator-m') === 'cultivator' && R.raceOf('mortal-f') === 'mortal');
t('灵族2', R.raceOf('spirit-m') === 'spirit' && R.raceOf('spirit-f') === 'spirit');
t('荒族2', R.raceOf('wild-m') === 'wild' && R.raceOf('wild-f') === 'wild');
t('魔族2', R.raceOf('demon-m') === 'demon' && R.raceOf('demon-f') === 'demon');
t('熊猫猴为散修', R.raceOf('monkey') === 'free' && R.raceOf('panda') === 'free');
t('散修沿用仙门阶名', R.nameOf('free', 10) === '筑基');
t('未知角色安全降级', R.raceOf('unknown') === 'cultivator');

console.log('场景3: 升级边界');
t('起点0分=有灵根', R.tierOf(0) === 0 && R.nameOf('cultivator', 0) === '有灵根');
t('14分仍在起点', R.tierOf(14) === 0);
t('15分=练气一层', R.tierOf(15) === 1 && R.nameOf('cultivator', 1) === '练气一层');
t('1130分=筑基', R.tierOf(1130) === 10);
t('7000分=飞升', R.tierOf(7000) === 17);
t('超上限封顶', R.tierOf(999999) === 17);

console.log('场景4: 境界分公式（经验+经历）');
t('纯修行值', R.scoreFormula(100, 0, 0) === 100);
t('来访天数加成', R.scoreFormula(100, 7, 0) === 142);
t('里程碑加成', R.scoreFormula(100, 7, 3) === 172);
t('负数归零', R.scoreFormula(-10, -5, -2) === 0);
t('同阶进度单调', R.progressOf(20).ratio < R.progressOf(30).ratio);
t('满级进度1', R.progressOf(7000).ratio === 1);

console.log('RESULT ' + pass + '/' + total + ' PASS');
process.exit(pass === total ? 0 : 1);
