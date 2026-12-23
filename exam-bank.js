// 三年级上册 · 综合测试 / 随堂小测 题库与组卷
// 判断题为原创题，覆盖 10 个核心单元；其余题型从现有 chapters.js 抽取，不改动原 381 题。
(function () {
  const CORE_UNITS = [
    { id: "observe", title: "观察物体" },
    { id: "mixed", title: "混合运算" },
    { id: "length", title: "长度单位" },
    { id: "mass", title: "认识质量单位" },
    { id: "multiply", title: "多位数乘一位数" },
    { id: "coding", title: "数字编码" },
    { id: "lines", title: "线和角" },
    { id: "fraction", title: "分数的初步认识" },
    { id: "review", title: "数量关系与应用" },
    { id: "combo", title: "搭配问题" }
  ];
  const CORE_IDS = CORE_UNITS.map((u) => u.id);
  const UNIT_TITLE = {};
  CORE_UNITS.forEach((u) => { UNIT_TITLE[u.id] = u.title; });

  const TF_QUESTIONS = [
    // —— 观察物体 ——
    { id: "tf_obs_01", type: "tf", unit: "observe", src: "综合测试·观察物体",
      q: "从不同方向观察同一个物体，看到的形状可能不一样。", answer: true,
      explain: "观察物体时，前面、后面、左面、右面、上面看到的形状常常不同，所以这句话正确。" },
    { id: "tf_obs_02", type: "tf", unit: "observe", src: "综合测试·观察物体",
      q: "正方体有 6 个面，这 6 个面都是完全相同的正方形。", answer: true,
      explain: "正方体的 6 个面都是大小相同的正方形，这句话正确。" },
    { id: "tf_obs_03", type: "tf", unit: "observe", src: "综合测试·观察物体",
      q: "长方体有 3 组相对的面，每组两个面的形状和大小完全相同。", answer: true,
      explain: "长方体相对的面是一组，共有上和下、前和后、左和右 3 组，每组两个面完全相同。" },
    { id: "tf_obs_04", type: "tf", unit: "observe", src: "综合测试·观察物体",
      q: "长方体纸盒展开后，相对的两个面在展开图里一定是相邻的。", answer: false,
      explain: "长方体相对的两个面展开后不相邻，中间会隔着其他面。所以这句话错误。" },
    { id: "tf_obs_05", type: "tf", unit: "observe", src: "综合测试·观察物体",
      q: "把一个圆柱竖直放在桌上，从正上方往下看，看到的图形是圆形。", answer: true,
      explain: "圆柱的上下两个底面都是圆，竖直放置时从上面看到的是圆形。" },
    { id: "tf_obs_06", type: "tf", unit: "observe", src: "综合测试·观察物体",
      q: "把一个封闭的正方体纸盒沿棱剪开平铺，并且每个面至少有一条边相连，需要剪开 7 条棱。", answer: true,
      explain: "正方体有 12 条棱，6 个面连在一起需要保留 5 条棱，所以要剪开 12 − 5 = 7（条）棱。" },

    // —— 混合运算 ——
    { id: "tf_mix_01", type: "tf", unit: "mixed", src: "综合测试·混合运算",
      q: "计算 32 − 18 ÷ 2 时，应该先算除法 18 ÷ 2。", answer: true,
      explain: "没有括号时先算乘除、后算加减，所以要先算 18 ÷ 2 = 9，再算 32 − 9 = 23。" },
    { id: "tf_mix_02", type: "tf", unit: "mixed", src: "综合测试·混合运算",
      q: "算式里有小括号时，要先算小括号里面的。", answer: true,
      explain: "有小括号的算式，必须先算括号里面的，再算括号外面的。" },
    { id: "tf_mix_03", type: "tf", unit: "mixed", src: "综合测试·混合运算",
      q: "只有加法和减法的算式，要从左往右按顺序计算。", answer: true,
      explain: "只有同一级运算时，从左往右按顺序计算。" },
    { id: "tf_mix_04", type: "tf", unit: "mixed", src: "综合测试·混合运算",
      q: "56 ÷ 7 ÷ 2 的得数是 16。", answer: false,
      explain: "同级运算从左往右：先算 56 ÷ 7 = 8，再算 8 ÷ 2 = 4，得数是 4，不是 16。" },
    { id: "tf_mix_05", type: "tf", unit: "mixed", src: "综合测试·混合运算",
      q: "4 × 9 − 5 × 3 的得数是 21。", answer: true,
      explain: "先算两个乘法：4 × 9 = 36，5 × 3 = 15，再算 36 − 15 = 21。所以这句话正确。" },
    { id: "tf_mix_06", type: "tf", unit: "mixed", src: "综合测试·混合运算",
      q: "既有乘、除法又有加、减法，并且没有括号时，要先算乘、除法，再算加、减法。", answer: true,
      explain: "没有括号的混合运算，先乘除、后加减；同级运算再从左往右算。" },

    // —— 长度单位 ——
    { id: "tf_len_01", type: "tf", unit: "length", src: "综合测试·长度单位",
      q: "1 厘米 = 10 毫米。", answer: true,
      explain: "长度单位中，1 厘米 = 10 毫米，这句话正确。" },
    { id: "tf_len_02", type: "tf", unit: "length", src: "综合测试·长度单位",
      q: "1 千米 = 100 米。", answer: false,
      explain: "1 千米 = 1000 米，不是 100 米。所以这句话错误。" },
    { id: "tf_len_03", type: "tf", unit: "length", src: "综合测试·长度单位",
      q: "1 米 = 10 分米。", answer: true,
      explain: "1 米 = 10 分米，这句话正确。" },
    { id: "tf_len_04", type: "tf", unit: "length", src: "综合测试·长度单位",
      q: "比较两条线段的长短时，只凭眼睛看就一定准确。", answer: false,
      explain: "线段方向、位置不同时，眼睛看可能产生错觉。要用尺子或圆规量一量、比一比才准确。" },
    { id: "tf_len_05", type: "tf", unit: "length", src: "综合测试·长度单位",
      q: "1 分米 = 10 厘米。", answer: true,
      explain: "1 分米 = 10 厘米，这句话正确。" },
    { id: "tf_len_06", type: "tf", unit: "length", src: "综合测试·长度单位",
      q: "用圆规在直线上从同一起点出发，沿同一方向连续截取 2 次与线段 AB 同样长的长度，得到的新线段是 AB 的 2 倍。", answer: true,
      explain: "每次截取的长度都等于 AB，连续截取 2 次，新线段里正好有 2 个 AB，所以是 AB 的 2 倍。" },

    // —— 认识质量单位 ——
    { id: "tf_mas_01", type: "tf", unit: "mass", src: "综合测试·认识质量单位",
      q: "1 千克 = 1000 克。", answer: true,
      explain: "1 千克 = 1000 克，这句话正确。" },
    { id: "tf_mas_02", type: "tf", unit: "mass", src: "综合测试·认识质量单位",
      q: "1 吨 = 100 千克。", answer: false,
      explain: "1 吨 = 1000 千克，不是 100 千克。所以这句话错误。" },
    { id: "tf_mas_03", type: "tf", unit: "mass", src: "综合测试·认识质量单位",
      q: "一袋大米的质量大约是 5 克。", answer: false,
      explain: "一袋大米比较重，大约是 5 千克，不是 5 克。克用来计量很轻的物品。" },
    { id: "tf_mas_04", type: "tf", unit: "mass", src: "综合测试·认识质量单位",
      q: "3 千克比 2800 克重。", answer: true,
      explain: "3 千克 = 3000 克，3000 克 > 2800 克，所以 3 千克更重。" },
    { id: "tf_mas_05", type: "tf", unit: "mass", src: "综合测试·认识质量单位",
      q: "计量比较轻的物品，常用克作单位。", answer: true,
      explain: "较轻的物品用克，较重的用千克，很重的用吨。" },
    { id: "tf_mas_06", type: "tf", unit: "mass", src: "综合测试·认识质量单位",
      q: "1 斤 = 500 克。", answer: true,
      explain: "生活中 1 斤 = 500 克，这句话正确。" },

    // —— 多位数乘一位数 ——
    { id: "tf_mul_01", type: "tf", unit: "multiply", src: "综合测试·多位数乘一位数",
      q: "0 乘任何数都得 0。", answer: true,
      explain: "0 乘任何数都得 0，这句话正确。" },
    { id: "tf_mul_02", type: "tf", unit: "multiply", src: "综合测试·多位数乘一位数",
      q: "列竖式计算多位数乘一位数时，要从个位乘起。", answer: true,
      explain: "竖式乘法从个位乘起，哪一位乘得的积满几十，就向前一位进几。" },
    { id: "tf_mul_03", type: "tf", unit: "multiply", src: "综合测试·多位数乘一位数",
      q: "206 × 5 = 1000。", answer: false,
      explain: "个位 6 × 5 = 30，写 0 进 3；十位 0 × 5 = 0，加上进位的 3 得 3；百位 2 × 5 = 10。所以 206 × 5 = 1030，不是 1000。" },
    { id: "tf_mul_04", type: "tf", unit: "multiply", src: "综合测试·多位数乘一位数",
      q: "20 × 5 = 100。", answer: true,
      explain: "2 × 5 = 10，20 的末尾有 1 个 0，所以 20 × 5 = 100。" },
    { id: "tf_mul_05", type: "tf", unit: "multiply", src: "综合测试·多位数乘一位数",
      q: "因数中间有 0 时，这一位乘完后如果前面有进位，要把进上来的数加上。", answer: true,
      explain: "例如 206 × 5，十位 0 × 5 = 0，还要加上个位进上来的 3，这一位应写 3。" },
    { id: "tf_mul_06", type: "tf", unit: "multiply", src: "综合测试·多位数乘一位数",
      q: "12 × 8 = 86。", answer: false,
      explain: "个位 2 × 8 = 16，写 6 进 1；十位 1 × 8 = 8，加上进位的 1 得 9。所以 12 × 8 = 96，不是 86。" },

    // —— 数字编码 ——
    { id: "tf_cod_01", type: "tf", unit: "coding", src: "综合测试·数字编码",
      q: "我国现在使用的第二代公民身份号码一共有 18 位。", answer: true,
      explain: "第二代公民身份号码共 18 位，第一代是 15 位。" },
    { id: "tf_cod_02", type: "tf", unit: "coding", src: "综合测试·数字编码",
      q: "身份证号码第 7～14 位表示出生日期。", answer: true,
      explain: "第 7～14 位按年年月月日日排列，表示出生日期。" },
    { id: "tf_cod_03", type: "tf", unit: "coding", src: "综合测试·数字编码",
      q: "出生日期编码 20150308 表示 2015 年 3 月 8 日。", answer: true,
      explain: "20150308 分成 2015 | 03 | 08，是 2015 年 3 月 8 日。" },
    { id: "tf_cod_04", type: "tf", unit: "coding", src: "综合测试·数字编码",
      q: "出生日期编码 20150308 表示 2015 年 8 月 3 日。", answer: false,
      explain: "要按年、月、日的顺序读：2015 年 3 月 8 日，不能把 03 和 08 对调。" },
    { id: "tf_cod_05", type: "tf", unit: "coding", src: "综合测试·数字编码",
      q: "身份证号码第 17 位是单数，表示这个人是男性。", answer: true,
      explain: "第 17 位表示性别：单数是男性，双数是女性。" },
    { id: "tf_cod_06", type: "tf", unit: "coding", src: "综合测试·数字编码",
      q: "第一代身份证编号有 18 位。", answer: false,
      explain: "第一代身份证编号有 15 位，第二代才是 18 位。所以这句话错误。" },

    // —— 线和角 ——
    { id: "tf_lin_01", type: "tf", unit: "lines", src: "综合测试·线和角",
      q: "线段有两个端点，可以量出长度。", answer: true,
      explain: "线段有两个端点，长度可以度量。" },
    { id: "tf_lin_02", type: "tf", unit: "lines", src: "综合测试·线和角",
      q: "射线只有一个端点。", answer: true,
      explain: "射线有一个端点，向另一端无限延伸。" },
    { id: "tf_lin_03", type: "tf", unit: "lines", src: "综合测试·线和角",
      q: "直线没有端点。", answer: true,
      explain: "直线没有端点，可以向两端无限延伸。" },
    { id: "tf_lin_04", type: "tf", unit: "lines", src: "综合测试·线和角",
      q: "角的大小与两条边张开的程度有关，与边画的长短无关。", answer: true,
      explain: "角的大小只看两边张开的程度。边画得长一些或短一些，角的大小不变。" },
    { id: "tf_lin_05", type: "tf", unit: "lines", src: "综合测试·线和角",
      q: "把一个角的两条边分别延长，这个角就会变大。", answer: false,
      explain: "角的大小与边的长短无关。把两边延长，张开的程度没有变，角也就没有变大。" },
    { id: "tf_lin_06", type: "tf", unit: "lines", src: "综合测试·线和角",
      q: "直角比锐角大，比钝角小。", answer: true,
      explain: "锐角小于直角，直角等于 90°，钝角大于直角且小于平角。所以直角比锐角大、比钝角小。" },

    // —— 分数的初步认识 ——
    { id: "tf_frc_01", type: "tf", unit: "fraction", src: "综合测试·分数的初步认识",
      q: "把一个物体平均分成 4 份，其中的 1 份是这个物体的 1/4。", answer: true,
      explain: "平均分成 4 份，其中的 1 份就是 1/4。" },
    { id: "tf_frc_02", type: "tf", unit: "fraction", src: "综合测试·分数的初步认识",
      q: "把一个蛋糕分成 4 份，每份一定是这个蛋糕的 1/4。", answer: false,
      explain: "必须是平均分成 4 份，每份才是 1/4。如果分得大小不一样，就不能说每份是 1/4。" },
    { id: "tf_frc_03", type: "tf", unit: "fraction", src: "综合测试·分数的初步认识",
      q: "分母相同的两个分数，分子大的分数比较大。", answer: true,
      explain: "分母相同，表示平均分的份数相同，分子大就表示取的份数多，这个分数就比较大。" },
    { id: "tf_frc_04", type: "tf", unit: "fraction", src: "综合测试·分数的初步认识",
      q: "1/2 比 1/3 小。", answer: false,
      explain: "把同样大的图形分别平均分成 2 份和 3 份，1 份的 1/2 比 1 份的 1/3 大。所以 1/2 比 1/3 大，不是小。" },
    { id: "tf_frc_05", type: "tf", unit: "fraction", src: "综合测试·分数的初步认识",
      q: "把 8 个苹果平均分成 4 份，每份是这些苹果的 1/4。", answer: true,
      explain: "把一些物体看作一个整体，平均分成 4 份，每份就是这个整体的 1/4。" },
    { id: "tf_frc_06", type: "tf", unit: "fraction", src: "综合测试·分数的初步认识",
      q: "3/8 里面有 3 个 1/8。", answer: true,
      explain: "分数的分母是 8，分子是 3，表示有 3 个 1/8。" },

    // —— 数量关系与应用 ——
    { id: "tf_rev_01", type: "tf", unit: "review", src: "综合测试·数量关系与应用",
      q: "每份数 × 份数 = 总数。", answer: true,
      explain: "这是本册数量关系：每份数乘份数等于总数。" },
    { id: "tf_rev_02", type: "tf", unit: "review", src: "综合测试·数量关系与应用",
      q: "4 千米 = 400 米。", answer: false,
      explain: "1 千米 = 1000 米，所以 4 千米 = 4000 米，不是 400 米。" },
    { id: "tf_rev_03", type: "tf", unit: "review", src: "综合测试·数量关系与应用",
      q: "总数 ÷ 份数 = 每份数。", answer: true,
      explain: "已知总数和份数，求每份数，用除法：总数 ÷ 份数 = 每份数。" },
    { id: "tf_rev_04", type: "tf", unit: "review", src: "综合测试·数量关系与应用",
      q: "解答两步应用题时，可以先画线段图，理清先求什么、再求什么。", answer: true,
      explain: "两步应用题可以先画线段图，分清数量关系，再列式计算。" },
    { id: "tf_rev_05", type: "tf", unit: "review", src: "综合测试·数量关系与应用",
      q: "8000 千克 = 8 吨。", answer: true,
      explain: "1 吨 = 1000 千克，8000 千克 = 8 吨。" },
    { id: "tf_rev_06", type: "tf", unit: "review", src: "综合测试·数量关系与应用",
      q: "总数 ÷ 每份数 = 份数。", answer: true,
      explain: "已知总数和每份数，求份数，用除法：总数 ÷ 每份数 = 份数。" },

    // —— 搭配问题 ——
    { id: "tf_cmb_01", type: "tf", unit: "combo", src: "综合测试·搭配问题",
      q: "2 件上衣和 3 条裤子，每次上衣和裤子各选 1 件，一共有 5 种搭配方法。", answer: false,
      explain: "上衣和裤子要各选 1 件，是分步搭配，用乘法：2 × 3 = 6（种），不是 5 种。" },
    { id: "tf_cmb_02", type: "tf", unit: "combo", src: "综合测试·搭配问题",
      q: "分步搭配（两类各选一个搭配起来）一般用乘法计算。", answer: true,
      explain: "既要选上衣又要选裤子，属于分步完成，用乘法求搭配数。" },
    { id: "tf_cmb_03", type: "tf", unit: "combo", src: "综合测试·搭配问题",
      q: "分类选择（任选其中一类就能完成）一般用加法计算。", answer: true,
      explain: "例如坐飞机或坐高铁都能到达，属于分类任选其一，用加法。" },
    { id: "tf_cmb_04", type: "tf", unit: "combo", src: "综合测试·搭配问题",
      q: "从家到公园有 2 条路，从公园到学校有 3 条路。从家经过公园去学校，一共有 6 种走法。", answer: true,
      explain: "先选去公园的路，再选去学校的路，2 × 3 = 6（种）。" },
    { id: "tf_cmb_05", type: "tf", unit: "combo", src: "综合测试·搭配问题",
      q: "搭配时按一定顺序，固定一个再依次搭配另一个，可以做到不重复、不遗漏。", answer: true,
      explain: "按顺序固定一个、再依次搭配另一个，就能做到不重复、不遗漏。" },
    { id: "tf_cmb_06", type: "tf", unit: "combo", src: "综合测试·搭配问题",
      q: "早餐有 3 种主食、2 种饮料，选 1 种主食和 1 种饮料，一共有 5 种搭配。", answer: false,
      explain: "主食和饮料要各选 1 种，用乘法：3 × 2 = 6（种），不是 5 种。" }
  ];

  const EXAM_MODES = {
    full: {
      id: "full",
      title: "综合测试",
      minutes: 40,
      totalScore: 100,
      sections: [
        { id: "choice", name: "一、选择题", count: 8, points: 3 },
        { id: "tf", name: "二、判断题", count: 8, points: 2 },
        { id: "fill", name: "三、填空题", count: 8, points: 3 },
        { id: "word", name: "四、解决问题", count: 4, points: 9 }
      ]
    },
    quiz: {
      id: "quiz",
      title: "随堂小测",
      minutes: 10,
      totalScore: 25,
      sections: [
        { id: "choice", name: "一、选择题", count: 2, points: 3 },
        { id: "tf", name: "二、判断题", count: 2, points: 2 },
        { id: "fill", name: "三、填空题", count: 2, points: 3 },
        { id: "word", name: "四、解决问题", count: 1, points: 9 }
      ]
    }
  };

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function isCalcLike(q) {
    const t = String(q.q || "");
    return /^(计算|直接写出|列竖式|按顺序计算|单位换算|口算)/.test(t) ||
      (/=\s*\?$/.test(t) && t.length < 36) ||
      /有人把 .+ 错算成/.test(t) ||
      /被减数|被除数|列综合算式/.test(t);
  }

  function isWordProblem(q) {
    const t = String(q.q || "");
    if (isCalcLike(q)) return false;
    if (/单位换算/.test(t)) return false;
    // 观察物体、线和角里的概念计数题，更适合填空/选择，不作为解决问题
    if (/纸盒|展开图|正方体纸盒|长方体纸盒/.test(t) && !/小[明红丽]|买|学校/.test(t)) return false;
    if (/一共有几条线段|一共有几个角|能算作 1 条线段/.test(t)) return false;
    if (/身份号码一共有多少位/.test(t)) return false;
    const life = /小[明红丽刚军华华]|老师|妈妈|爸爸|奶奶|同学|学校|商店|买|运来|还剩|修路|研学|飞机|火车|果蔬|幼儿园|电影院|台灯|彩带|绳子|木板|青蛙|鸡蛋|海豚|方阵|花箱|矿泉水|兔子|面粉|操场|蜗牛|珠子|穿梭|护盾|球场|曹冲|苹果|粮食|茶叶|三轮车|羽毛球|槐树|杨树|上衣|裤子|主食|饮料|故事书|科技书|燕麦|儿童|零花钱|手链|饲养|巧克力|脚踏船|兴趣小组|太空|队员|穿梭车/.test(t);
    const ask = /多少|能不能|能否|还剩|应找回|需要|一共/.test(t);
    if (q.type === "choice") {
      return life && (ask || /能不能|能否|更近|谁长|到达/.test(t)) && t.length >= 22;
    }
    return life && ask;
  }

  function unitOf(ch, q) {
    if (CORE_IDS.indexOf(ch.id) >= 0) return ch.id;
    const blob = String((q && q.src) || "") + " " + String((q && q.q) || "") + " " + String(ch.title || "");
    if (/观察|展开|纸盒|圆柱/.test(blob)) return "observe";
    if (/编码|身份证|ISBN|学号/.test(blob)) return "coding";
    if (/搭配|上衣|下装|走法|选法/.test(blob)) return "combo";
    if (/分数|几分之|平均分/.test(blob)) return "fraction";
    if (/线段|射线|直线|锐角|直角|钝角|线和角|七巧板/.test(blob)) return "lines";
    if (/混合运算|括号|先乘除/.test(blob)) return "mixed";
    if ((/千克|质量|吨/.test(blob) || /\d+\s*斤|\d+\s*两|1 斤|1 两/.test(blob)) && !/千米/.test(blob)) return "mass";
    if (/千米|厘米|毫米|分米|测量|断尺|长度/.test(blob)) return "length";
    if (/乘一位数|竖式|×/.test(blob) && /乘/.test(blob)) return "multiply";
    if (ch.id === "thinking" || ch.id === "starmission" || ch.id === "guangdong") return "review";
    return "review";
  }

  function classifyBank(chapters) {
    const choice = [];
    const fill = [];
    const word = [];
    (chapters || []).forEach((ch) => {
      (ch.questions || []).forEach((q) => {
        const item = { q: q, ch: ch, unit: unitOf(ch, q) };
        if (q.type === "choice") {
          const nOpt = (q.options || []).length;
          if (nOpt < 3) return;
          if (isWordProblem(q)) word.push(item);
          else choice.push(item);
        } else if (q.type === "number" || q.type === "fraction") {
          if (isWordProblem(q)) word.push(item);
          else fill.push(item);
        }
      });
    });
    return { choice: choice, fill: fill, word: word };
  }

  function recencyRank(id, recent) {
    if (!recent) return 0;
    if (recent.last && recent.last[id]) return 2;
    if (recent.older && recent.older[id]) return 1;
    return 0;
  }

  function orderByFreshness(items, recent) {
    const groups = [[], [], []];
    shuffle(items).forEach((item) => {
      groups[recencyRank(item.q.id, recent)].push(item);
    });
    // pop() 从末尾取：未见过的题优先，其次较久未见，最后才回退到上一套刚出现过的题
    return groups[2].concat(groups[1]).concat(groups[0]);
  }

  function pickBalanced(pool, count, usedIds, recent, preferUnits) {
    const picked = [];
    const used = usedIds || {};
    const byUnit = {};
    CORE_IDS.forEach((id) => { byUnit[id] = []; });
    pool.forEach((item) => {
      if (used[item.q.id]) return;
      const u = item.unit || "review";
      if (!byUnit[u]) byUnit[u] = [];
      byUnit[u].push(item);
    });
    Object.keys(byUnit).forEach((u) => {
      byUnit[u] = orderByFreshness(byUnit[u], recent);
    });
    const order = shuffle(preferUnits && preferUnits.length ? preferUnits : CORE_IDS);
    function takeFromBucket(bucket, maxRank) {
      for (let i = bucket.length - 1; i >= 0; i--) {
        const item = bucket[i];
        if (used[item.q.id]) { bucket.splice(i, 1); continue; }
        if (recencyRank(item.q.id, recent) <= maxRank) {
          bucket.splice(i, 1);
          return item;
        }
      }
      return null;
    }
    for (let maxRank = 0; maxRank <= 2 && picked.length < count; maxRank++) {
      let guard = 0;
      while (picked.length < count && guard < 400) {
        guard++;
        let progressed = false;
        for (let i = 0; i < order.length && picked.length < count; i++) {
          const item = takeFromBucket(byUnit[order[i]] || [], maxRank);
          if (!item) continue;
          used[item.q.id] = true;
          picked.push(item);
          progressed = true;
        }
        if (!progressed) break;
      }
    }
    if (picked.length < count) {
      orderByFreshness(pool, recent).reverse().forEach((item) => {
        if (picked.length >= count || used[item.q.id]) return;
        used[item.q.id] = true;
        picked.push(item);
      });
    }
    return shuffle(picked);
  }

  function wrapTf(tf) {
    return {
      q: tf,
      ch: { id: tf.unit, title: UNIT_TITLE[tf.unit] || tf.unit, icon: "📝" },
      unit: tf.unit
    };
  }

  function toIdSet(list) {
    const set = {};
    (list || []).forEach((id) => { if (id) set[id] = true; });
    return set;
  }

  function generatePaper(modeId, chapters, recentIds) {
    const mode = EXAM_MODES[modeId] || EXAM_MODES.full;
    const bank = classifyBank(chapters);
    const used = {};
    const recent = {
      last: toIdSet(recentIds && recentIds.last),
      older: toIdSet(recentIds && recentIds.older)
    };
    const tfPool = TF_QUESTIONS.map(wrapTf);
    const sections = mode.sections.map((sec) => {
      let items = [];
      if (sec.id === "choice") items = pickBalanced(bank.choice, sec.count, used, recent);
      else if (sec.id === "tf") items = pickBalanced(tfPool, sec.count, used, recent);
      else if (sec.id === "fill") items = pickBalanced(bank.fill, sec.count, used, recent);
      else {
        const preferred = bank.word.filter((it) => it.q.type === "number" || it.q.type === "fraction");
        items = pickBalanced(preferred.length >= sec.count ? preferred : bank.word, sec.count, used, recent);
        if (items.length < sec.count) {
          items = items.concat(pickBalanced(bank.word, sec.count - items.length, used, recent));
        }
      }
      items = shuffle(items.slice(0, sec.count));
      return {
        id: sec.id,
        name: sec.name,
        points: sec.points,
        count: sec.count,
        items: items
      };
    });
    const questions = [];
    sections.forEach((sec) => {
      sec.items.forEach((item, idx) => {
        questions.push({
          sectionId: sec.id,
          sectionName: sec.name,
          points: sec.points,
          indexInSection: idx,
          q: item.q,
          ch: item.ch,
          unit: item.unit
        });
      });
    });
    return { mode: mode, sections: sections, questions: questions };
  }

  function validatePaper(paper) {
    const errors = [];
    if (!paper || !paper.mode) return ["missing paper"];
    paper.mode.sections.forEach((sec, i) => {
      const got = paper.sections[i];
      if (!got || got.items.length !== sec.count) {
        errors.push(sec.name + " 题量不足：需要 " + sec.count + "，实际 " + (got ? got.items.length : 0));
      }
    });
    const ids = {};
    paper.questions.forEach((item) => {
      if (ids[item.q.id]) errors.push("重复题目 " + item.q.id);
      ids[item.q.id] = true;
    });
    return errors;
  }

  window.EXAM_BANK = {
    CORE_UNITS: CORE_UNITS,
    UNIT_TITLE: UNIT_TITLE,
    TF_QUESTIONS: TF_QUESTIONS,
    EXAM_MODES: EXAM_MODES,
    classifyBank: classifyBank,
    generatePaper: generatePaper,
    validatePaper: validatePaper,
    unitOf: unitOf
  };
})();
