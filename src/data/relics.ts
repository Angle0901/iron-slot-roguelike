import { RelicDef, RelicId } from '../types/game';

export const RELICS_LIST: RelicDef[] = [
  {
    id: 'belt',
    name: '扩容腰带',
    icon: '🥋',
    desc: '小丑牌槽位上限 5 → 6，且商店每次刷新改为 4 选 1'
  },
  {
    id: 'gold_reel',
    name: '纯金滚轴核心',
    icon: '🌟',
    desc: '3条滚轴各将1个普通格永久替换为 ★WILD，高频暴击多连线'
  },
  {
    id: 'plate',
    name: '狂暴增重片',
    icon: '🏋️',
    desc: '每次吞噬喂养算作双倍经验与双倍吞噬层数'
  },
  {
    id: 'horn',
    name: '战神号角',
    icon: '📯',
    desc: '每场战斗第1回合伤害 ×1.6，且完美首杀额外金币翻倍'
  },
  {
    id: 'visor',
    name: '铁馆透视镜',
    icon: '🥽',
    desc: '永久掀开老虎机上下格 ? 预览，且每次进入新幕赠送 +2 ↕️微移'
  }
];

export const RELICS_MAP: Record<RelicId, RelicDef> = Object.fromEntries(
  RELICS_LIST.map((r) => [r.id, r])
) as Record<RelicId, RelicDef>;
