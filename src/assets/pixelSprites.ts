export type PixelSpriteId =
  | 'shield'
  | 'ranger'
  | 'mage'
  | 'banner'
  | 'devourer'
  | 'wild'
  | 'slime'
  | 'golem'
  | 'hound'
  | 'wraith'
  | 'axeman'
  | 'smith'
  | 'boss_act1'
  | 'boss_act2'
  | 'boss_act3';

export interface PixelArtSpec {
  width: number;
  height: number;
  palette: Record<string, string>;
  frames: string[][];
}

/**
 * 16×16 ~ 20×20 紧凑 ASCII 像素矩阵库（'.' 为透明）
 * 同行相邻同色像素在渲染时合并为单个 <rect>，保证 iPhone Retina 屏刀刻般锐利。
 */
export const PIXEL_SPRITES: Record<PixelSpriteId, PixelArtSpec> = {
  // ================= 我方 5 大兵种 + WILD（默认朝右） =================
  shield: {
    width: 16,
    height: 16,
    palette: {
      O: '#0b1020', // 深轮廓
      R: '#ef4444', // 红盔羽
      B: '#3b82f6', // 蓝钢盔/甲
      L: '#93c5fd', // 高光钢
      F: '#fde68a', // 肤色
      S: '#e2e8f0', // 银剑/盾边
      D: '#1d4ed8', // 盾面深蓝
      G: '#facc15' // 金饰
    },
    frames: [
      [
        '.....RRRR.......',
        '....RRRRRR......',
        '....OOOOOO......',
        '...OBBBBBBO.....',
        '...OBLLLLBO.....',
        '...OBOFFOBO.....',
        '....OOOOOO......',
        '..OOBBBBBBOO....',
        '.OSBBBBBBBBBO.S.',
        '.OSDGGGGGGDBOSS.',
        '.OSDDDDDDDDBOS..',
        '.OSDDDDDDDDBO...',
        '..OSDDDDDDDO....',
        '...OOB..BOO.....',
        '...OBO..OBO.....',
        '..OOOB..BOOO....'
      ],
      [
        '................',
        '.....RRRR.......',
        '....RRRRRR......',
        '....OOOOOO......',
        '...OBBBBBBO.....',
        '...OBLLLLBO.....',
        '...OBOFFOBO.....',
        '....OOOOOO......',
        '..OOBBBBBBOO..S.',
        '.OSBBBBBBBBBOSS.',
        '.OSDGGGGGGDBOS..',
        '.OSDDDDDDDDBO...',
        '.OSDDDDDDDDBO...',
        '..OSDDDDDDDO....',
        '...OOB..BOO.....',
        '..OOOB..BOOO....'
      ]
    ]
  },

  ranger: {
    width: 16,
    height: 16,
    palette: {
      O: '#0b1510',
      H: '#15803d', // 游侠绿帽/披风
      G: '#4ade80', // 亮绿饰边
      F: '#fde68a',
      E: '#ffffff',
      W: '#92400e', // 木弓
      A: '#facc15', // 金箭矢
      L: '#1e293b' // 靴子
    },
    frames: [
      [
        '.....OOOO.......',
        '....OHHHHO......',
        '...OHHHHHHO.....',
        '..OHHGGGGHHO....',
        '...OOFFEOOO.....',
        '...OHFFFFO......',
        '....OOOOOO..WO..',
        '..OHHHHHHHO.W.O.',
        '.OHHGGGGGHHOAAAO',
        '.OHHHHHHHHHO.W.O',
        '..OHHHHHHHO..WO.',
        '...OOHHHHOO.....',
        '....OL..LO......',
        '....OL..LO......',
        '...OOL..LOO.....',
        '................'
      ],
      [
        '................',
        '.....OOOO.......',
        '....OHHHHO......',
        '...OHHHHHHO.....',
        '..OHHGGGGHHO....',
        '...OOFFEOOO.....',
        '...OHFFFFO..WO..',
        '....OOOOOO..W.O.',
        '..OHHHHHHHOAAAO.',
        '.OHHGGGGGHHO.W.O',
        '.OHHHHHHHHHO.WO.',
        '..OHHHHHHHO.....',
        '...OOHHHHOO.....',
        '....OL..LO......',
        '...OOL..LOO.....',
        '................'
      ]
    ]
  },

  mage: {
    width: 16,
    height: 16,
    palette: {
      O: '#130921',
      P: '#7e22ce', // 巫师紫袍
      V: '#c084fc', // 亮紫高光
      G: '#facc15', // 金带/杖饰
      E: '#38bdf8', // 奥术蓝眼/魔晶
      W: '#e0f2fe', // 魔晶核
      S: '#78350f' // 法杖木柄
    },
    frames: [
      [
        '......OO........',
        '.....OPPO.......',
        '....OPPPPO......',
        '...OPPPPPPO.....',
        '..OGGGGGGGGO..EE',
        '.OOVVVVVVVVOOEWE',
        '...OOEEEEOO..EE.',
        '...OPPPPPPO..GS.',
        '..OPPVVVVPPO.OS.',
        '.OPPPPPPPPPPOOS.',
        '.OPPVGGGGVPPPOS.',
        '..OPPPPPPPPO.OS.',
        '..OPPPPPPPPO.OS.',
        '...OPPPPPPO..OS.',
        '...OO....OO..OO.',
        '................'
      ],
      [
        '................',
        '......OO........',
        '.....OPPO....EW.',
        '....OPPPPO..EWWE',
        '...OPPPPPPO..EE.',
        '..OGGGGGGGGO.GS.',
        '.OOVVVVVVVVOOOS.',
        '...OOEEEEOO..OS.',
        '...OPPPPPPO..OS.',
        '..OPPVVVVPPO.OS.',
        '.OPPPPPPPPPPOOS.',
        '.OPPVGGGGVPPPOS.',
        '..OPPPPPPPPO.OS.',
        '...OPPPPPPO..OO.',
        '...OO....OO.....',
        '................'
      ]
    ]
  },

  banner: {
    width: 16,
    height: 16,
    palette: {
      O: '#1a0f08',
      R: '#dc2626', // 战袍红
      G: '#facc15', // 黄金旗面/头盔
      Y: '#fef08a', // 高光金
      F: '#fde68a',
      S: '#e2e8f0', // 旗杆
      A: '#991b1b'
    },
    frames: [
      [
        '.........OYYYYYO',
        '........OSGGGGGO',
        '........OSGRRRGO',
        '........OSGGGGGO',
        '...OOOO.OSOOOO..',
        '..OGGGGO.S......',
        '..OGYYGO.S......',
        '..OOFFOO.S......',
        '.OORRRROOS......',
        '.ORGGGGROS......',
        '.ORRRRRROS......',
        '..OAAAOO.S......',
        '...OR.RO.S......',
        '...OR.RO.S......',
        '..OOR.ROOO......',
        '................'
      ],
      [
        '........OYYYYYO.',
        '.......OSGGGGGO.',
        '.......OSGRRRGO.',
        '.......OSGGGGGO.',
        '...OOOOOSOOOO...',
        '..OGGGGOS.......',
        '..OGYYGOS.......',
        '..OOFFOOS.......',
        '.OORRRROOS......',
        '.ORGGGGROS......',
        '.ORRRRRROS......',
        '..OAAAOO.S......',
        '...OR.RO.S......',
        '...OR.RO.S......',
        '..OOR.ROOO......',
        '................'
      ]
    ]
  },

  devourer: {
    width: 16,
    height: 16,
    palette: {
      O: '#19060a',
      H: '#e2e8f0', // 牛角白
      R: '#be123c', // 血红盔甲
      B: '#fb7185', // 亮红高光
      F: '#fca5a5', // 狂战肤色
      Y: '#facc15', // 怒眼
      M: '#94a3b8', // 巨斧刃
      W: '#f8fafc' // 斧刃亮边
    },
    frames: [
      [
        '.HO........OH...',
        '.HHO.OOOO.OHH...',
        '..OORRRRRROO..WW',
        '..ORBBBBBBRO.WMM',
        '...ORYFFYRO.WMMM',
        '....OOOOOO..WMMM',
        '..OORRRRRROO.OMM',
        '.ORBBBBBBBBROOO.',
        '.ORRRRRRRRRROO..',
        '.ORRGGGGGGGRRO..',
        '..ORRRRRRRRRO...',
        '...OOR..ROO.....',
        '...ORO..ORO.....',
        '..OORO..OROO....',
        '................',
        '................'
      ],
      [
        '................',
        '.HO........OH.WW',
        '.HHO.OOOO.OHHWMM',
        '..OORRRRRROO.WMM',
        '..ORBBBBBBRO.WMM',
        '...ORYFFYRO..OMM',
        '....OOOOOO..OO..',
        '..OORRRRRROOO...',
        '.ORBBBBBBBBRO...',
        '.ORRRRRRRRRRO...',
        '.ORRGGGGGGGRRO..',
        '..ORRRRRRRRRO...',
        '...OOR..ROO.....',
        '...ORO..ORO.....',
        '..OORO..OROO....',
        '................'
      ]
    ]
  },

  wild: {
    width: 16,
    height: 16,
    palette: {
      O: '#422006',
      G: '#facc15',
      Y: '#fef08a',
      W: '#ffffff',
      A: '#f59e0b'
    },
    frames: [
      [
        '.......OO.......',
        '......OWYO......',
        '......OYYO......',
        '.....OGGGGO.....',
        '.OOOOOGWWGOOOOO.',
        'OYYYYGGWWGGYYYYO',
        '.OGGGGGWWGGGGGO.',
        '..OAGGGWWGGGAO..',
        '...OGGGGGGGGO...',
        '...OGGGWWGGGO...',
        '..OGGGGWWGGGGO..',
        '..OGGGO..OGGGO..',
        '.OGGGO....OGGGO.',
        '.OOOO......OOOO.',
        '................',
        '................'
      ],
      [
        '..W..........W..',
        '.......OO.......',
        '......OWYO......',
        '.....OGGGGO.....',
        '.OOOOOGWWGOOOOO.',
        'OYYYYGGGGGGYYYYO',
        '.OGGGWWWWWWGGGO.',
        '..OAGGWWWWGGAO..',
        '...OGGGGGGGGO...',
        '...OGGGGGGGGO...',
        '..OGGGGOOGGGGO..',
        '..OGGO....OGGO..',
        '.OOOO......OOOO.',
        '................',
        '..W..........W..',
        '................'
      ]
    ]
  },

  // ================= 敌方 6 种常规像素怪物 =================
  slime: {
    width: 16,
    height: 16,
    palette: {
      O: '#1e1008',
      D: '#9a3412', // 铁锈暗橙
      M: '#ea580c', // 铁锈橙
      L: '#fdba74', // 金属泡高光
      E: '#fef08a', // 凶眼
      P: '#64748b' // 浮锈铁片
    },
    frames: [
      [
        '................',
        '................',
        '......OOOO......',
        '....OOMMMMO.....',
        '...OMLLMMMPO....',
        '..OMLLMMMMMPO...',
        '..OMMMEMMEMMO...',
        '.ODMMMEMMEMMDO..',
        '.ODMMMMMMMMMDO..',
        '.ODDDDDDDDDDDO..',
        '.ODDDDDDDDDDDO..',
        '..OOOOOOOOOOO...',
        '................',
        '................',
        '................',
        '................'
      ],
      [
        '................',
        '................',
        '................',
        '.....OOOOOO.....',
        '...OOMMMMMMOO...',
        '..OMLLMMMMMMPO..',
        '..OMMMEMMEMMMO..',
        '.ODMMMEMMEMMMDO.',
        '.ODMMMMMMMMMMDO.',
        '.ODDDDDDDDDDDDO.',
        '..OOOOOOOOOOOO..',
        '................',
        '................',
        '................',
        '................',
        '................'
      ]
    ]
  },

  golem: {
    width: 16,
    height: 16,
    palette: {
      O: '#090d16',
      S: '#475569', // 铁石身躯
      L: '#94a3b8', // 亮金属
      D: '#1e293b', // 阴影
      R: '#f43f5e', // 核心红眼
      B: '#e2e8f0' // 杠铃片高光
    },
    frames: [
      [
        '....OOOOOOOO....',
        '...OSSSSSSSSO...',
        '..OSSSSSSSSSSO..',
        '..OSDRRSSSSRSO..',
        '..OSSSSSSSSSSO..',
        'OOOSSLLLLLLSSOOO',
        'OBOSSSSSSSSSSOBO',
        'OBOSSSSSSSSSSOBO',
        'OOOSSDDDDDDSSOOO',
        '..OSSSSSSSSSSO..',
        '...OSSSSSSSSO...',
        '...OSSS..SSSO...',
        '...OSSO..OSSO...',
        '..OOSSO..OSSOO..',
        '................',
        '................'
      ],
      [
        '................',
        '....OOOOOOOO....',
        '...OSSSSSSSSO...',
        '..OSSSSSSSSSSO..',
        '..OSDRRSSSSRSO..',
        'OOOSSLLLLLLSSOOO',
        'OBOSSSSSSSSSSOBO',
        'OBOSSSSSSSSSSOBO',
        'OOOSSDDDDDDSSOOO',
        '..OSSSSSSSSSSO..',
        '...OSSSSSSSSO...',
        '...OSSS..SSSO...',
        '...OSSO..OSSO...',
        '..OOSSO..OSSOO..',
        '................',
        '................'
      ]
    ]
  },

  hound: {
    width: 16,
    height: 16,
    palette: {
      O: '#140812',
      M: '#64748b',
      D: '#334155',
      L: '#cbd5e1',
      R: '#fb7185',
      Y: '#facc15'
    },
    frames: [
      [
        '..OO......OO....',
        '.OMMO....OMMO...',
        '.OMRMO..OMRMO...',
        '..OMMOOOOOMMO...',
        '..OMMMMMMMMMO...',
        '...OOMMMMMMOO...',
        '....OMMMMMMMMO..',
        '...OMLLMMMMMMMO.',
        '...OMMMMMMMMMMO.',
        '...OMDMMMMMMMDMO',
        '...OM.O....O.MO.',
        '..OMO.O....O.MO.',
        '..OO..........OO',
        '................',
        '................',
        '................'
      ],
      [
        '................',
        '..OO......OO....',
        '.OMMO....OMMO...',
        '.OMRMO..OMRMO...',
        '..OMMOOOOOMMO...',
        '..OMMMMMMMMMO...',
        '...OOMMMMMMOO...',
        '....OMMMMMMMMO..',
        '...OMLLMMMMMMMO.',
        '...OMDMMMMMMMDMO',
        '....MO.O..O.MO..',
        '...OMO.O..O.MO..',
        '...OO........OO.',
        '................',
        '................',
        '................'
      ]
    ]
  },

  wraith: {
    width: 16,
    height: 16,
    palette: {
      O: '#0f0518',
      P: '#6b21a8',
      V: '#a855f7',
      C: '#94a3b8', // 铁链
      E: '#38bdf8' // 幽魂蓝眼
    },
    frames: [
      [
        '.....OOOOOO.....',
        '...OOPPPPPPOO...',
        '..OPPPPPPPPPPO..',
        '..OPPEEPPPPEPO..',
        '..OPPPPPPPPPPO..',
        '.OCCPPPPPPPPCCO.',
        '.OC.OPVVVVPO.CO.',
        '....OPPPPPPO....',
        '...OPPPPPPPPO...',
        '...OPVPPPPPVO...',
        '..OPPP.OP.PPPO..',
        '..OPP..OO..PPO..',
        '..OP........PO..',
        '................',
        '................',
        '................'
      ],
      [
        '................',
        '.....OOOOOO.....',
        '...OOPPPPPPOO...',
        '..OPPPPPPPPPPO..',
        '..OPPEEPPPPEPO..',
        '..OPPPPPPPPPPO..',
        '.OCCPPPPPPPPCCO.',
        '.OC.OPVVVVPO.CO.',
        '....OPPPPPPO....',
        '...OPVPPPPPVO...',
        '...OPP.OP.PPO...',
        '..OPP..OO..PPO..',
        '...P........P...',
        '................',
        '................',
        '................'
      ]
    ]
  },

  axeman: {
    width: 16,
    height: 16,
    palette: {
      O: '#11090c',
      D: '#3f3f46',
      S: '#71717a',
      L: '#e4e4e7',
      R: '#e11d48',
      G: '#fbbf24'
    },
    frames: [
      [
        '.LL...OOOO......',
        'LLLO.ODDDDO.....',
        'LLLOODDDDDDO....',
        'LLLOODRRRRDO....',
        '.OO..ODDDDO.....',
        '..OOSDDDDDDSO...',
        '..OODDDDDDDDO...',
        '..OODGGGGGGDO...',
        '...ODDDDDDDDO...',
        '...ODSSDDSSDO...',
        '...OOD....DOO...',
        '...ODO....ODO...',
        '..OODO....ODOO..',
        '................',
        '................',
        '................'
      ],
      [
        '................',
        '.LL...OOOO......',
        'LLLO.ODDDDO.....',
        'LLLOODDDDDDO....',
        'LLLOODRRRRDO....',
        '.OO.ODDDDDDO....',
        '..OOSDDDDDDSO...',
        '..OODGGGGGGDO...',
        '...ODDDDDDDDO...',
        '...ODSSDDSSDO...',
        '...OOD....DOO...',
        '...ODO....ODO...',
        '..OODO....ODOO..',
        '................',
        '................',
        '................'
      ]
    ]
  },

  smith: {
    width: 16,
    height: 16,
    palette: {
      O: '#160b07',
      B: '#451a03',
      F: '#f97316', // 熔炉火橙
      Y: '#fde047', // 白炽焰
      S: '#64748b',
      L: '#cbd5e1'
    },
    frames: [
      [
        '....OOOOOOOO....',
        '...OSSSSSSSSO...',
        '..OSYYYYYYYSSO..',
        '..OSFFYYYYFFSO..',
        '...OSSSSSSSSO...',
        'LL.OOBBBBBBOO...',
        'LLLOSBBBBBBBSO..',
        'LLLOSBFFFFFBSO..',
        '.OOOSBBBBBBBSO..',
        '..OOSBBBBBBBSO..',
        '...OSSSSSSSSO...',
        '...OSSS..SSSO...',
        '..OOSSO..OSSOO..',
        '................',
        '................',
        '................'
      ],
      [
        '....OOOOOOOO....',
        '...OSSSSSSSSO...',
        '..OSFFYYYYFFSO..',
        '..OSYYYYYYYYSO..',
        '...OSSSSSSSSO...',
        '...OOBBBBBBOO...',
        'LLLOSBBBBBBBSO..',
        'LLLOSBYFFFYBSO..',
        'LLLOSBBBBBBBSO..',
        '.OOOSBBBBBBBSO..',
        '...OSSSSSSSSO...',
        '...OSSS..SSSO...',
        '..OOSSO..OSSOO..',
        '................',
        '................',
        '................'
      ]
    ]
  },

  // ================= 3 大守关巨型 Boss (20×20) =================
  boss_act1: {
    width: 20,
    height: 20,
    palette: {
      O: '#090b10',
      S: '#334155', // 暗铁机甲
      L: '#94a3b8', // 金属高光
      R: '#f43f5e', // 灼热红眼/杠铃端
      P: '#fb7185',
      G: '#facc15', // 黄金核心
      B: '#1e293b'
    },
    frames: [
      [
        '......OOOOOOOO......',
        '....OOSSSSSSSSOO....',
        '...OSSSSSSSSSSSSO...',
        '...OSBBRRRRRRBBSO...',
        '...OSBBSSSSSSBBSO...',
        '.RRROOSSSSSSSSOORRR.',
        'RPPPOSSSSSSSSSSOPPP.',
        'RRRRLLLLLLLLLLLLRRR.',
        '.OO.OSSSSSSSSSSO.OO.',
        '....OSSSGGGGSSSO....',
        '...OSSSSGGGGSSSSO...',
        '...OSSSSSSSSSSSSO...',
        '...OSSSBBBBBBSSSO...',
        '....OSSSSSSSSSSO....',
        '....OSSSS..SSSSO....',
        '....OSSSO..OSSSO....',
        '...OOSSSO..OSSSOO...',
        '...OOOOO....OOOOO...',
        '....................',
        '....................'
      ],
      [
        '....................',
        '......OOOOOOOO......',
        '....OOSSSSSSSSOO....',
        '...OSSSSSSSSSSSSO...',
        '...OSBBRRRRRRBBSO...',
        '...OSBBSSSSSSBBSO...',
        '.RRROOSSSSSSSSOORRR.',
        'RPPPOSSSSSSSSSSOPPP.',
        'RRRRLLLLLLLLLLLLRRR.',
        '.OO.OSSSGGGGSSSO.OO.',
        '....OSSSGGGGSSSO....',
        '...OSSSSSSSSSSSSO...',
        '...OSSSBBBBBBSSSO...',
        '....OSSSSSSSSSSO....',
        '....OSSSS..SSSSO....',
        '....OSSSO..OSSSO....',
        '...OOSSSO..OSSSOO...',
        '...OOOOO....OOOOO...',
        '....................',
        '....................'
      ]
    ]
  },

  boss_act2: {
    width: 20,
    height: 20,
    palette: {
      O: '#0b0514',
      D: '#3b0764', // 深渊紫黑
      P: '#7e22ce',
      V: '#c084fc',
      C: '#94a3b8', // 铁链
      E: '#38bdf8', // 独眼青光
      W: '#f0f9ff'
    },
    frames: [
      [
        '..OO............OO..',
        '.ODDO..OOOOOO..ODDO.',
        '.ODDDOOPPPPPPOODDD0.'.replace('0', 'O'),
        '..ODDPPPPPPPPPPDDO..',
        '...OPPPPEEEEPPPPO...',
        '...OPPPPEWWEPPPPO...',
        '..CCOPPPPPPPPPPOCC..',
        '.OC.OPVVVVVVVVPO.CO.',
        '.OC.OPDDDDDDDDPO.CO.',
        '....OPPPPPPPPPPO....',
        '...OPPPDDDDDDPPPO...',
        '...OPPPDDDDDDPPPO...',
        '....OPPPPPPPPPPO....',
        '....OPPPP..PPPPO....',
        '....ODDD0..ODDD0....'.replace(/0/g, 'O'),
        '...OODDD0..ODDD0O...'.replace(/0/g, 'O'),
        '...OOOOO....OOOOO...',
        '....................',
        '....................',
        '....................'
      ],
      [
        '....................',
        '..OO............OO..',
        '.ODDO..OOOOOO..ODDO.',
        '.ODDDOOPPPPPPOODDD0.'.replace('0', 'O'),
        '..ODDPPPPPPPPPPDDO..',
        '...OPPPPEEEEPPPPO...',
        '...OPPPPEWWEPPPPO...',
        '.CCCOPPPPPPPPPPOCCC.',
        '.O..OPVVVVVVVVPO..O.',
        '....OPDDDDDDDDPO....',
        '...OPPPPPPPPPPPPO...',
        '...OPPPDDDDDDPPPO...',
        '....OPPPPPPPPPPO....',
        '....OPPPP..PPPPO....',
        '....ODDD0..ODDD0....'.replace(/0/g, 'O'),
        '...OODDD0..ODDD0O...'.replace(/0/g, 'O'),
        '...OOOOO....OOOOO...',
        '....................',
        '....................',
        '....................'
      ]
    ]
  },

  boss_act3: {
    width: 20,
    height: 20,
    palette: {
      O: '#05050a',
      K: '#1e1b4b', // 黑曜石甲
      G: '#facc15', // 黄金圣甲
      Y: '#fef08a',
      W: '#ffffff', // 核心白炽核
      C: '#38bdf8', // 奥林匹斯电光蓝
      R: '#f43f5e'
    },
    frames: [
      [
        '...GG...OOOO...GG...',
        '..GYYGOOGGGGOOGYYG..',
        '...OGGGGGGGGGGGGO...',
        '...OGKKRRRRRRKKGO...',
        '...OGKKKKKKKKKKGO...',
        '.OOOGGGGGGGGGGGGOOO.',
        'OGGYKKKKKKKKKKKKYGGO',
        'OGGKKKCCCWWCCCKKKGGO',
        'OGGKKKCWWWWWWCKKKGGO',
        '.OOGKKCCCWWCCCKKGOO.',
        '...OGKKKKKKKKKKGO...',
        '...OGGGGGGGGGGGGO...',
        '....OGKKK..KKKGO....',
        '....OGKKO..OKKGO....',
        '...OOGKKO..OKKGOO...',
        '...OGYYGO..OGYYGO...',
        '...OOOOO....OOOOO...',
        '....................',
        '....................',
        '....................'
      ],
      [
        '....G..........G....',
        '..GYYGOOGGGGOOGYYG..',
        '...OGGGGGGGGGGGGO...',
        '...OGKKRRRRRRKKGO...',
        '...OGKKKKKKKKKKGO...',
        '.OOOGGGGGGGGGGGGOOO.',
        'OGGYKKKKKKKKKKKKYGGO',
        'OGGKKKWWWWWWWWKKKGGO',
        'OGGKKKWWCCCCWWKKKGGO',
        '.OOGKKWWWWWWWWKKGOO.',
        '...OGKKKKKKKKKKGO...',
        '...OGGGGGGGGGGGGO...',
        '....OGKKK..KKKGO....',
        '....OGKKO..OKKGO....',
        '...OOGKKO..OKKGOO...',
        '...OGYYGO..OGYYGO...',
        '...OOOOO....OOOOO...',
        '....................',
        '....................',
        '....................'
      ]
    ]
  }
};

export function getWaveEnemySpriteId(
  act: 1 | 2 | 3,
  waveIndex: number
): PixelSpriteId {
  if (waveIndex >= 4) {
    if (act === 1) return 'boss_act1';
    if (act === 2) return 'boss_act2';
    return 'boss_act3';
  }
  if (act === 1) {
    const map: PixelSpriteId[] = ['slime', 'golem', 'hound', 'wraith'];
    return map[waveIndex] ?? 'slime';
  }
  if (act === 2) {
    const map: PixelSpriteId[] = ['wraith', 'golem', 'axeman', 'hound'];
    return map[waveIndex] ?? 'golem';
  }
  const map: PixelSpriteId[] = ['axeman', 'smith', 'smith', 'golem'];
  return map[waveIndex] ?? 'axeman';
}
