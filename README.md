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

## 结构

```
dsh-professional-refiner/
├── index.js           # 把 skills/ 注册到 ctx.skills
├── cordis.patch.yml   # bundle patch 层
├── package.json       # dsh.bundle manifest
├── icon.svg           # 插件图标
├── LICENSE
└── skills/professional-refiner/
    ├── SKILL.md
    └── references/
        ├── diagnosis-taxonomy.md   # D1–D9 完整定义与示例
        └── rewrite-rules.md        # 分领域概念替换 + 中性兜底
```

## 发布前待办

- 把 `package.json` 里 `repository.url` 的 `<your-username>` 换成你的 GitHub 用户名；
- 把 `LICENSE` 里的 `<your name>` 换成你的名字（或组织名）；
- 确认 `engines.dsh` 的版本范围覆盖你支持的 DSH 版本（当前 `^0.3.0-rc.1`）。

## License

MIT。技能内容为原创编写。

