# dsh-professional-refiner

文本专业化诊断与改写：先逐句识别口语化、情绪化、空泛、因果断裂、道德评判、
术语缺失、结构松散、限定缺失等问题并标注类型（D1–D9），再在不改变事实、
数字、立场与原意的前提下，把口语化、情绪化、空泛化的表达重构为理性、
概念化、有论证链条、语体一致的专业表达。适用于影评、报告、分析、总结、
邮件、方案、评论、论述文等成稿，领域不限。

## 安装

```sh
# 从 npm 安装
dsh plugin --profile web add dsh-professional-refiner

# 或本地目录开发/试用
dsh plugin --profile web add link:<绝对路径>/dsh-professional-refiner
```

安装后重启对应的 dsh 会话即可加载 `professional-refiner` 技能。

## 使用

对 agent 说"把这段改得更专业""去掉口语化""专业化改写/诊断""补全论证链条"
等，粘贴文本，`professional-refiner` 会输出：

1. **诊断表**：原文片段 → 问题类型（D1–D9）→ 问题说明 → 改写方向；
2. **改写稿**：保留标题与章节结构、每段以论点领句开头、文末附自检结论。

## 示例

**原文**

> 这个功能太花哨了，大家都不爱用，根本没啥用，迟早得砍掉。

**诊断（节选）**

| 原文片段 | 问题类型 | 说明 |
| --- | --- | --- |
| 太花哨了 | D2 情绪化、D3 比喻替代概念 | 以强度词和形象化说法代替可指称的判断 |
| 大家都不爱用 | D4 空泛无锚点、D9 限定缺失 | 主体与范围不清，且表述绝对化 |
| 根本没啥用，迟早得砍掉 | D2 情绪化、D5 因果断裂 | 结论缺少判断依据与中间机制 |

**改写稿**

> 该功能界面展示成本较高，且在核心使用场景下用户采用意愿较低，实际价值有限，建议评估其保留必要性。

改写保留了原意与立场，只把情绪化、形象化、绝对化的表达，替换为有明确主体、范围和判断方向的专业表述。

## 结构

```
dsh-professional-refiner/
├── index.js           # 把 skills/ 注册到 ctx.skills
├── cordis.patch.yml   # bundle patch 层
├── package.json       # dsh.bundle manifest
├── icon.svg           # 插件图标
├── LICENSE
├── test/index.test.js # 单元测试（npm test）
└── skills/professional-refiner/
    ├── SKILL.md
    └── references/
        ├── diagnosis-taxonomy.md   # D1–D9 完整定义与示例
        └── rewrite-rules.md        # 分领域概念替换 + 中性兜底
```

## License

MIT。技能内容为原创编写。

