# 陈蔚昕的项目作品集

[中](https://lincoln3079938241-coder.github.io/weixin-ai-product-portfolio/) · [EN](https://lincoln3079938241-coder.github.io/weixin-ai-product-portfolio/en/)

按项目记录实现、技术取舍、验证方法与适用范围。每个案例可以直接跳到技术说明、结果证据和复现资源。

| 项目 | 可以检查的内容 |
| --- | --- |
| [Auto-LifeOS](auto-lifeos.html) | 幂等库存写入、方案失效检查、原子回滚，以及从实际测试导出的事务回放 |
| [零售决策分析](retail-analytics.html) | 家庭分组留出、历史触达预算交互、严格按历史选品的滚动回测 |
| [2027 届秋招岗位雷达](job-radar.html) | 双标记样例准入、跨来源冲突复核和保留来源记录 |
| [新加坡用电峰值预测](energy-forecasting.html) | 24 个月时间留出与分预测期的误差审计 |
| [流媒体留存模型审计](streaming-retention.html) | 合成流失特征消融、阈值指标区间与公开评论主题分析 |
| [DriveMate](drivemate.html) | 可操作的工具回执原型、时效判断、异常优先级与确认状态 |

## 本地预览与检查

直接打开 `index.html`，或在仓库目录运行 `python -m http.server 8000` 后打开 `http://localhost:8000`。

```sh
python scripts/check_static.py --html-only
node --test scripts/drivemate.test.cjs
```

运行完整的静态检查需要 `pypdf`，用于核对已归档的 PDF。各数据案例独立的复算命令和固定版本见详情页。

## 更新 Auto-LifeOS 回放

回放数据由 Auto-LifeOS 的工作流评测生成。切换回放版本时，先在目标提交运行
`python -m services.experiments` 并将输出保存为 `workflow-evaluation.json`，再导入同一提交的数据。

```sh
python scripts/sync_inventory_replay.py workflow-evaluation.json --revision AUTO_LIFEOS_COMMIT_SHA
python scripts/sync_inventory_replay.py workflow-evaluation.json --check
python scripts/check_static.py --html-only
```

将中英文详情页的轨迹链接更新到同一个提交。检查脚本会核对页面的来源链接与导入数据。

## 发布流程

向 `main` 提交时，GitHub Actions 先组装待发布目录，并验证其中的页面、静态资源、交互测试和 Auto-LifeOS 回放数据。验证通过后，同一条工作流才部署该目录。拉取请求会运行验证，线上版本由 `main` 上通过验证的提交更新。

验证单独组装的目录时，可以运行 `python scripts/check_static.py --site-dir 目录 --html-only`。

