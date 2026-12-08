// 规程·序列Ⅰ 1.0.1 策略资料。
window.GARRISON_STRATEGIES = [
  {
    "name": "众志合一",
    "characterName": "阿米娅",
    "avatar": "./assets/strategies/icon_amiya.webp",
    "initialLife": 25,
    "alliance": null,
    "effect": "被动效果：场上存在3、4或5种以上激活盟约时，所有干员攻击力、生命上限分别+20%/30%/40%",
    "targetType": null,
    "active": false
  },
  {
    "name": "坚不可摧",
    "characterName": "歌利亚",
    "avatar": "./assets/strategies/icon_sarkazb.webp",
    "initialLife": 40,
    "alliance": null,
    "effect": "被动效果：初始目标生命值为40点",
    "targetType": null,
    "active": false
  },
  {
    "name": "加急调派",
    "characterName": "大帝",
    "avatar": "./assets/strategies/icon_emperor.webp",
    "initialLife": 26,
    "alliance": null,
    "effect": "被动效果：我方干员每次部署后都会使自身在本场战斗内的再部署时间-50%",
    "targetType": null,
    "active": false
  },
  {
    "name": "食腐之蝶",
    "characterName": "卡莱莎",
    "avatar": "./assets/strategies/icon_qalaisa.webp",
    "initialLife": 26,
    "alliance": null,
    "effect": "被动效果：我方干员被击倒时，场上剩余我方单位攻击力+20%(最大+200%，持续至被击倒或战斗结束)",
    "targetType": null,
    "active": false
  },
  {
    "name": "统御号令",
    "characterName": "伊奥莱塔·罗素",
    "avatar": "./assets/strategies/icon_ioleta.webp",
    "initialLife": 29,
    "alliance": null,
    "effect": "被动效果：战斗开始时，场上每有1名精锐干员，精锐干员的攻击力、生命上限+10%",
    "targetType": null,
    "active": false
  },
  {
    "name": "意志鼓舞",
    "characterName": "百炼嘉维尔",
    "avatar": "./assets/strategies/icon_gvial2.webp",
    "initialLife": 27,
    "alliance": null,
    "effect": "拖拽使用(消耗0)：选择一名我方干员，下次战斗开始时立即击倒并复活，并获得额外2次复活次数",
    "targetType": "COMMON_CHESS",
    "active": true
  },
  {
    "name": "内部货源",
    "characterName": "天空盒",
    "avatar": "./assets/strategies/icon_skybx.webp",
    "initialLife": 28,
    "alliance": null,
    "effect": "点击使用(消耗0)：下一件购买的装备价格-1(最多减至0)",
    "targetType": "NO_TARGET",
    "active": true
  },
  {
    "name": "纸片替身",
    "characterName": "风丸",
    "avatar": "./assets/strategies/icon_kazema.webp",
    "initialLife": 25,
    "alliance": null,
    "effect": "拖拽使用(消耗0)：选择一名调度中心内的干员，使其变为相同等阶的随机干员(每回合限2次)",
    "targetType": "SHOP_SLOT",
    "active": true
  },
  {
    "name": "溃心领域",
    "characterName": "妮芙",
    "avatar": "./assets/strategies/icon_nymph.webp",
    "initialLife": 28,
    "alliance": null,
    "effect": "拖拽使用(消耗0)：选择一个可用地块，战斗开始后首次经过该地块的敌人获得恐惧，持续3秒(每回合限1次)；第4、8、12回合时升级，增加使用次数",
    "targetType": "MAP_TILE",
    "active": true
  },
  {
    "name": "幻画为真",
    "characterName": "夕",
    "avatar": "./assets/strategies/icon_dusk.webp",
    "initialLife": 28,
    "alliance": null,
    "effect": "拖拽使用(消耗0)：选择一名我方干员，获得他的复制体，包括精锐状态和携带的装备(每场模拟限1次)",
    "targetType": "COMMON_CHESS",
    "active": true
  },
  {
    "name": "条文修正",
    "characterName": "但书",
    "avatar": "./assets/strategies/icon_provs.webp",
    "initialLife": 26,
    "alliance": null,
    "effect": "第4回合解锁；拖拽使用(消耗0)：选择一名我方干员，使该干员已激活的所有盟约层数+9(冷却3回合)",
    "targetType": "COMMON_CHESS",
    "active": true
  },
  {
    "name": "全场聚焦",
    "characterName": "大嘴莫布",
    "avatar": "./assets/strategies/icon_mob.webp",
    "initialLife": 26,
    "alliance": null,
    "effect": "拖拽使用(消耗1)：选择一名我方干员，下次战斗开始时变为精锐干员，持续至战斗结束",
    "targetType": "COMMON_CHESS",
    "active": true
  },
  {
    "name": "集结指示",
    "characterName": "杰西卡",
    "avatar": "./assets/strategies/icon_jesica.webp",
    "initialLife": 22,
    "alliance": null,
    "effect": "被动效果：在第4、7、10、13回合进入休整期时获得1个<寻呼模块>；<寻呼模块>：装备时销毁，在调度中心出现至多3名拥有该干员第一盟约的其他干员，免费获取其中1名(等阶不高于当前调度中心)",
    "targetType": null,
    "active": false
  },
  {
    "name": "重点监护",
    "characterName": "华法琳",
    "avatar": "./assets/strategies/icon_bldsk.webp",
    "initialLife": 24,
    "alliance": null,
    "effect": "被动效果：战斗开始时，使场上每个不同等阶的1个随机我方干员所属的已激活盟约层数+1；调度中心等级达到3级、5级时升级使盟约层数额外+1",
    "targetType": null,
    "active": false
  },
  {
    "name": "药枚实验",
    "characterName": "桑葚",
    "avatar": "./assets/strategies/icon_mberry.webp",
    "initialLife": 24,
    "alliance": null,
    "effect": "拖拽使用(消耗0)：选择一名我方干员，在下次战斗开始时获得效果：每次攻击时有20%的概率获得1层护盾(最多1层)；第7回合时效果升级",
    "targetType": "COMMON_CHESS",
    "active": true
  },
  {
    "name": "全力熔铸",
    "characterName": "奥达",
    "avatar": "./assets/strategies/icon_odda.webp",
    "initialLife": 26,
    "alliance": null,
    "effect": "被动效果：在第3、6、9、12、14回合进入休整期时获得1件当前调度中心等级的随机装备",
    "targetType": null,
    "active": false
  },
  {
    "name": "以己之长",
    "characterName": "陈",
    "avatar": "./assets/strategies/icon_chen.webp",
    "initialLife": 26,
    "alliance": null,
    "effect": "被动效果：所有干员造成的物理和法术伤害变为弱点伤害(根据敌人的防御力和法术抗性变更伤害类型)，精锐干员额外获得攻击力+16%，攻击速度+16",
    "targetType": null,
    "active": false
  },
  {
    "name": "得闲饮茶",
    "characterName": "老鲤",
    "avatar": "./assets/strategies/icon_lmlee.webp",
    "initialLife": 27,
    "alliance": null,
    "effect": "被动效果：第1、2回合的资金暂存至第3回合发放；第3回合进入休整期时，获得2、4阶随机干员各1名",
    "targetType": null,
    "active": false
  },
  {
    "name": "协力共进",
    "characterName": "芬",
    "avatar": "./assets/strategies/icon_fang.webp",
    "initialLife": 24,
    "alliance": null,
    "effect": "被动效果：第8、10、12、14回合进入休整期时获得1个<信标>；<信标>：装备时销毁携带干员，在调度中心出现2名同等阶干员，免费获得其中1名；被销毁干员在下回合传递给对应盟约人数最多的队友",
    "targetType": null,
    "active": false
  },
  {
    "name": "外勤医疗",
    "characterName": "Touch",
    "avatar": "./assets/strategies/icon_amedic.png",
    "initialLife": 28,
    "alliance": null,
    "effect": "被动效果：所有玩家场上出现一名<预备干员-医疗>；战斗开始时，若场上至少有2名精锐干员，则替换为<Touch>",
    "targetType": null,
    "active": false
  },
  {
    "name": "暴躁铁皮",
    "characterName": "森蚺",
    "avatar": "./assets/strategies/icon_zumama.webp",
    "initialLife": 29,
    "alliance": null,
    "effect": "被动效果：第1回合获得1名可以装备4件装备的特殊干员<“暴躁铁皮”>",
    "targetType": null,
    "active": false
  },
  {
    "name": "宝藏探机",
    "characterName": "寻宝人",
    "avatar": "./assets/strategies/icon_trsrhuntr.webp",
    "initialLife": 22,
    "alliance": null,
    "effect": "拖拽使用(消耗1)：选择一个可用地块，部署1个<“模拟宝藏”>(冷却3回合)；<“模拟宝藏”>：被敌人触碰就会永久消失，战斗结束时若仍存在则获得额外1资金",
    "targetType": "MAP_TILE",
    "active": true
  },
  {
    "name": "至纯凝结",
    "characterName": "缪尔赛思",
    "avatar": "./assets/strategies/icon_mlyss.webp",
    "initialLife": 28,
    "alliance": null,
    "effect": "拖拽使用(消耗0)：选择一名我方干员，立即使该干员晋升为精锐干员(每场模拟限1次)",
    "targetType": "COMMON_CHESS",
    "active": true
  },
  {
    "name": "消解空间",
    "characterName": "Misery",
    "avatar": "./assets/strategies/icon_acspec.webp",
    "initialLife": 27,
    "alliance": null,
    "effect": "拖拽使用(消耗0)：选择一名我方干员，下场战斗开始后首次受到伤害时使其击倒，并召唤整备区最右侧干员",
    "targetType": "COMMON_CHESS",
    "active": true
  },
  {
    "name": "变形同构",
    "characterName": "“变形者集群”",
    "avatar": "./assets/strategies/icon_damaztic.webp",
    "initialLife": 22,
    "alliance": null,
    "effect": "被动效果：每5回合获得1件特殊装备<变形同构体>；<变形同构体>：与特定装备一同装备时装备者将视为特定盟约成员",
    "targetType": null,
    "active": false
  },
  {
    "name": "私募基金",
    "characterName": "小贾斯汀",
    "avatar": "./assets/strategies/icon_justin.webp",
    "initialLife": 23,
    "alliance": null,
    "effect": "点击使用(消耗0)：随机获得1-6资金(冷却回合数等同于获得资金)",
    "targetType": "NO_TARGET",
    "active": true
  },
  {
    "name": "御守之力",
    "characterName": "铃兰",
    "avatar": "./assets/strategies/icon_lisa.webp",
    "initialLife": 20,
    "alliance": null,
    "effect": "拖拽使用(消耗0)：选择一名我方干员，触发该干员的<获得时>类特质",
    "targetType": "COMMON_CHESS",
    "active": true
  },
  {
    "name": "强制休整",
    "characterName": "苏苏洛",
    "avatar": "./assets/strategies/icon_susuro.webp",
    "initialLife": 21,
    "alliance": null,
    "effect": "拖拽使用(消耗0)：选择一名我方干员，使该干员的<休整期结束时>类特质本回合可以额外触发一次",
    "targetType": "COMMON_CHESS",
    "active": true
  },
  {
    "name": "不稳定要素",
    "characterName": "昆图斯",
    "avatar": "./assets/strategies/icon_quintus.webp",
    "initialLife": 24,
    "alliance": null,
    "effect": "第4回合解锁；拖拽使用(消耗0)：选择一名我方干员，立即使其变为更高一阶的随机干员(最高不超过6阶)",
    "targetType": "COMMON_CHESS",
    "active": true
  },
  {
    "name": "献身护卫",
    "characterName": "信仰搅拌机",
    "avatar": "./assets/strategies/icon_rmixer.webp",
    "initialLife": 27,
    "alliance": null,
    "effect": "第4回合解锁；点击使用(消耗0)：自身目标生命值降至与场上最低的玩家相同并获得等同损失生命值的资金(至多10资金)，在<休整期结束时>为该玩家回复等额目标生命值",
    "targetType": "NO_TARGET",
    "active": true
  },
  {
    "name": "好多委托！",
    "characterName": "“追随者们”",
    "avatar": "./assets/strategies/icon_ayaji.webp",
    "initialLife": 21,
    "alliance": null,
    "effect": "被动效果：每次进入休整期时，从2个随机指令中选择1个并替换当前指令",
    "targetType": null,
    "active": false
  },
  {
    "name": "利滚利",
    "characterName": "坎诺特",
    "avatar": "./assets/strategies/icon_cannot.webp",
    "initialLife": 27,
    "alliance": null,
    "effect": "被动效果：每回合剩余的资金可以继承，剩余至少5资金时，每回合额外获得1资金",
    "targetType": null,
    "active": false
  },
  {
    "name": "“神秘顾客”",
    "characterName": "鸭爵",
    "avatar": "./assets/strategies/icon_ducklord.webp",
    "initialLife": 29,
    "alliance": null,
    "effect": "被动效果：从第5回合起，你和队友遭遇的部分敌人可能会替换为<鸭爵>、<高普尼克>、<流泪小子>、<圆仔>，击倒这些敌人可以获得1资金奖励(包括联防阶段)",
    "targetType": null,
    "active": false
  },
  {
    "name": "最佳品味",
    "characterName": "琳琅诗怀雅",
    "avatar": "./assets/strategies/icon_swire2.webp",
    "initialLife": 24,
    "alliance": null,
    "effect": "消耗资金达到60时解锁；点击使用(消耗0)：随机获取当前调度中心内的1名干员；消耗资金达到120时升级为获取2名",
    "targetType": "NO_TARGET",
    "active": true
  },
  {
    "name": "替身娃娃",
    "characterName": "巫恋",
    "avatar": "./assets/strategies/icon_vodfox.webp",
    "initialLife": 25,
    "alliance": null,
    "effect": "被动效果：每回合首次出售初始干员时，改为与调度中心中随机1名干员交换",
    "targetType": null,
    "active": false
  },
  {
    "name": "东之极道",
    "characterName": "三船光平",
    "avatar": "./assets/strategies/icon_ymgscm.webp",
    "initialLife": 22,
    "alliance": null,
    "effect": "拖拽使用(消耗0)：选择一名我方干员，将其出售并为所有已激活盟约叠加等同于该干员等阶的层数",
    "targetType": "COMMON_CHESS",
    "active": true
  },
  {
    "name": "人才锁定",
    "characterName": "雅拉",
    "avatar": "./assets/strategies/icon_yara.webp",
    "initialLife": 24,
    "alliance": null,
    "effect": "点击使用(消耗1)：刷新调度中心，必定包含1名比当前调度中心等级更高一阶(最高不超过6阶)的干员(每回合限3次)",
    "targetType": "NO_TARGET",
    "active": true
  },
  {
    "name": "专享情报",
    "characterName": "渡桥",
    "avatar": "./assets/strategies/icon_mitm.webp",
    "initialLife": 30,
    "alliance": null,
    "effect": "点击使用(消耗3)：进行一次特殊刷新：此次刷新出现的干员优先为已部署在场上的干员(每场模拟限1次)",
    "targetType": "NO_TARGET",
    "active": true
  },
  {
    "name": "精巧设计",
    "characterName": "Mechanist",
    "avatar": "./assets/strategies/icon_acfend.webp",
    "initialLife": 29,
    "alliance": null,
    "effect": "被动效果：每回合首次装备合并进阶时，在调度中心出现3件装备(可能出现更高一阶的装备)免费获取其中1件；点击使用(消耗0)：使调度中心出现1件新的装备并替换(每回合限2次)",
    "targetType": "NO_TARGET",
    "active": true
  },
  {
    "name": "电气化！",
    "characterName": "布丁",
    "avatar": "./assets/strategies/icon_pudd.webp",
    "initialLife": 23,
    "alliance": null,
    "effect": "拖拽使用(消耗1)：选择调度中心的一件装备使其立刻销毁，并在下次战斗开始时使场上所有还有空栏位的干员暂时获得该装备直到战斗结束(无法对<装备时销毁>的装备使用)",
    "targetType": "SHOP_SLOT",
    "active": true
  },
  {
    "name": "打包速递",
    "characterName": "拜松",
    "avatar": "./assets/strategies/icon_bison.webp",
    "initialLife": 23,
    "alliance": null,
    "effect": "点击使用(消耗9)：获得当前调度中心中的所有干员，每回合休整期结束时指令消耗资金-1，使用后指令重置并可再次使用",
    "targetType": "NO_TARGET",
    "active": true
  },
  {
    "name": "优等生",
    "characterName": "Pith",
    "avatar": "./assets/strategies/icon_pith.webp",
    "initialLife": 24,
    "alliance": null,
    "effect": "被动效果：第1回合获得1名可以造成神经、灼燃、凋亡损伤的特殊干员，其属于[调和]盟约；[调和]：激活时使场上核心盟约的激活人数+1，[调和]干员享受已激活的核心盟约的效果",
    "targetType": null,
    "active": false
  },
  {
    "name": "正直教官",
    "characterName": "坚雷",
    "avatar": "./assets/strategies/icon_durnar.webp",
    "initialLife": 25,
    "alliance": null,
    "effect": "拖拽使用(消耗0)：选择一名我方干员，使其在下场战斗中卫戍能力的叠层上限提升，数量等同于当前回合数",
    "targetType": "COMMON_CHESS",
    "active": true
  },
  {
    "name": "二重奏",
    "characterName": "复奏",
    "avatar": "./assets/strategies/icon_liesel.webp",
    "initialLife": 18,
    "alliance": null,
    "effect": "被动效果：每回合首次晋升精锐干员时，获得1次额外的晋升奖励",
    "targetType": null,
    "active": false
  },
  {
    "name": "黑白相易",
    "characterName": "望",
    "avatar": "./assets/strategies/icon_wang.webp",
    "initialLife": 23,
    "alliance": "炎",
    "effect": "拖拽使用(消耗1)：选择一名我方干员移除，获得1名不高于该干员等阶的[炎]干员；<在场6名不同[炎]干员> 效果替换为战斗开始时收集[炎]干员部分属性召唤“炎佑”；<在场9名不同[炎]干员> 效果改为召唤两只“炎佑”",
    "targetType": "COMMON_CHESS",
    "active": true
  },
  {
    "name": "广交豪杰",
    "characterName": "杜遥夜",
    "avatar": "./assets/strategies/icon_duyaoy.webp",
    "initialLife": 26,
    "alliance": "炎",
    "effect": "点击使用(消耗1)：刷新调度中心，优先刷新出1名[炎]干员(每回合限2次)",
    "targetType": "NO_TARGET",
    "active": true
  },
  {
    "name": "沙洲梦魇",
    "characterName": "娜仁图亚",
    "avatar": "./assets/strategies/icon_narant.webp",
    "initialLife": 24,
    "alliance": "萨尔贡",
    "effect": "被动效果：获得3名[萨尔贡]干员后使当前调度中心升级消耗资金-3，调度中心每个等级至多生效1次；<在场6名不同[萨尔贡]干员> 效果替换为[萨尔贡]干员开启技能会使所有[萨尔贡]干员攻击力增加",
    "targetType": null,
    "active": false
  },
  {
    "name": "博学多通",
    "characterName": "佩佩",
    "avatar": "./assets/strategies/icon_pepe.webp",
    "initialLife": 23,
    "alliance": "萨尔贡",
    "effect": "被动效果：升级调度中心至2、4和6级后，获得1次特殊刷新：此次刷新出现的干员优先为[萨尔贡]干员",
    "targetType": null,
    "active": false
  },
  {
    "name": "自发制造",
    "characterName": "洛洛",
    "avatar": "./assets/strategies/icon_rockr.webp",
    "initialLife": 25,
    "alliance": "维多利亚",
    "effect": "被动效果：每购买3名[维多利亚]干员，获得1件随机装备(等阶不高于当前调度中心)；<在场6名不同[维多利亚]干员> 效果替换为[维多利亚]干员技能开启后，周围八格干员同时享受该干员携带的装备效果，持续一定时间",
    "targetType": null,
    "active": false
  },
  {
    "name": "人才盲盒",
    "characterName": "哈洛德",
    "avatar": "./assets/strategies/icon_harold.webp",
    "initialLife": 23,
    "alliance": "维多利亚",
    "effect": "被动效果：从第4回合开始每2回合获得1名[维多利亚]干员(等阶不高于当前调度中心)",
    "targetType": null,
    "active": false
  },
  {
    "name": "猎人战法",
    "characterName": "歌蕾蒂娅",
    "avatar": "./assets/strategies/icon_glady.webp",
    "initialLife": 23,
    "alliance": "阿戈尔",
    "effect": "调度中心等级达到4级解锁；点击使用(消耗1)：获得1名[阿戈尔]干员(等阶不高于当前调度中心)；<在场6名不同[阿戈尔]干员> 效果替换为前3名[阿戈尔]干员首次被击倒时召唤整备区最右侧一名可部署至当前位置的[阿戈尔]干员",
    "targetType": "NO_TARGET",
    "active": true
  },
  {
    "name": "崇高牺牲",
    "characterName": "克莱门莎",
    "avatar": "./assets/strategies/icon_clementia.webp",
    "initialLife": 26,
    "alliance": "阿戈尔",
    "effect": "被动效果：[阿戈尔]干员被击倒时，使已激活的[阿戈尔]盟约叠加等同于该干员等阶的层数",
    "targetType": null,
    "active": false
  },
  {
    "name": "骑士团长",
    "characterName": "焰尾",
    "avatar": "./assets/strategies/icon_flamtl.webp",
    "initialLife": 25,
    "alliance": "卡西米尔",
    "effect": "点击使用(消耗6)：获得1名[卡西米尔]干员(等阶不高于当前调度中心)，每回合休整期结束时指令消耗资金-2，使用后指令重置并可再次使用；<在场6名不同[卡西米尔]干员> 效果替换为[卡西米尔]干员阻挡时每2秒对周围敌人造成真实伤害并晕眩，未阻挡时攻击附带真实伤害",
    "targetType": "NO_TARGET",
    "active": true
  },
  {
    "name": "业务指标",
    "characterName": "玛恩纳",
    "avatar": "./assets/strategies/icon_mlynar.webp",
    "initialLife": 28,
    "alliance": "卡西米尔",
    "effect": "被动效果：每购买1名[卡西米尔]干员，下回合开始时资金+1，每回合至多3资金",
    "targetType": null,
    "active": false
  },
  {
    "name": "不融信念",
    "characterName": "耶拉",
    "avatar": "./assets/strategies/icon_kjera.webp",
    "initialLife": 23,
    "alliance": "谢拉格",
    "effect": "被动效果：在第4、7、10、13回合进入休整期时获得1名【谢拉格】干员<耶拉>\n<在场6名不同【谢拉格】干员> 效果替换为战斗开始时召唤可自主行动的“不眠雪山”，其攻击力和生命值随谢拉格层数提升而提升。不眠雪山基础生命 33000、攻击力 1500、阻挡数 5，技能技力 14。",
    "targetType": null,
    "active": false
  },
  {
    "name": "雪域礼赠",
    "characterName": "休露丝",
    "avatar": "./assets/strategies/icon_sciurus.webp",
    "initialLife": 23,
    "alliance": "谢拉格",
    "effect": "被动效果：每回合首次购买的[谢拉格]干员消耗资金为1",
    "targetType": null,
    "active": false
  },
  {
    "name": "量体裁衣",
    "characterName": "裁度",
    "avatar": "./assets/strategies/icon_talr.webp",
    "initialLife": 26,
    "alliance": "叙拉古",
    "effect": "被动效果：每回合首次主动刷新后获得1资金\n<在场6名不同【叙拉古】干员> 效果替换为【叙拉古】干员每次攻击时有一定概率为敌人随机附加一个异常状态，持续一定时间（受层数影响）；敌人存在2种或以上异常状态时，每秒对自身及周围的敌人造成真实伤害。异常状态附加概率 65%，持续（1.5 + 0.003 × 层数）秒，每秒真实伤害为 1400 + 12 × 层数。",
    "targetType": null,
    "active": false
  },
  {
    "name": "团伙行动",
    "characterName": "贾维",
    "avatar": "./assets/strategies/icon_chiave.webp",
    "initialLife": 24,
    "alliance": "叙拉古",
    "effect": "被动效果：每回合内主动刷新4次调度中心后，获得1名[叙拉古]干员(等阶不高于当前调度中心)，每回合至多触发1次",
    "targetType": null,
    "active": false
  },
  {
    "name": "流动乐章",
    "characterName": "车尔尼",
    "avatar": "./assets/strategies/icon_pianst.webp",
    "initialLife": 24,
    "alliance": "莱塔尼亚",
    "effect": "点击使用(消耗1)：获得1名[莱塔尼亚]干员(等阶不高于当前调度中心)，每次使用后指令消耗资金永久+1",
    "targetType": "NO_TARGET",
    "active": true
  },
  {
    "name": "无惧风雪",
    "characterName": "怒潮凛冬",
    "avatar": "./assets/strategies/icon_headb2.webp",
    "initialLife": 26,
    "alliance": "乌萨斯",
    "effect": "点击使用(消耗5)：获得1名[乌萨斯]干员(等阶不高于当前调度中心)，每次购买[乌萨斯]干员时指令消耗资金-1，使用后指令重置并可再次使用",
    "targetType": "NO_TARGET",
    "active": true
  },
  {
    "name": "出航时刻",
    "characterName": "引星棘刺",
    "avatar": "./assets/strategies/icon_thorn2.webp",
    "initialLife": 23,
    "alliance": "伊比利亚",
    "effect": "拖拽使用（消耗1）：选择一名调度中心内的干员，使其替换为不高于该干员等阶的【伊比利亚】干员（每回合限2次）",
    "targetType": "SHOP_SLOT",
    "active": true
  }
];
