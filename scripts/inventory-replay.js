(function () {
  "use strict";
  const root = document.getElementById("inventory-replay");
  if (!root) return;

  // Observations exported by python -m services.experiments.
  const scenarios = {
    "confirmation_replay": [
      {
        "step": "initial",
        "stock_g": 1500.0,
        "transactions": 0,
        "meal_plans": 0,
        "diet_records": 0,
        "commit_audits": 0
      },
      {
        "step": "first_confirmation",
        "stock_g": 1500.0,
        "transactions": 0,
        "meal_plans": 0,
        "diet_records": 0,
        "commit_audits": 0
      },
      {
        "step": "commit",
        "stock_g": 1320.0,
        "transactions": 1,
        "meal_plans": 1,
        "diet_records": 1,
        "commit_audits": 1
      },
      {
        "step": "replay",
        "stock_g": 1320.0,
        "transactions": 1,
        "meal_plans": 1,
        "diet_records": 1,
        "commit_audits": 1
      },
      {
        "step": "undo",
        "stock_g": 1500.0,
        "transactions": 1,
        "meal_plans": 1,
        "diet_records": 1,
        "commit_audits": 1
      },
      {
        "step": "replay_after_undo",
        "stock_g": 1500.0,
        "transactions": 1,
        "meal_plans": 1,
        "diet_records": 1,
        "commit_audits": 1
      }
    ],
    "mixed_unit_overdraw": [
      {
        "step": "first_confirmation",
        "stock_g": 1500.0,
        "transactions": 0,
        "meal_plans": 0,
        "diet_records": 0,
        "commit_audits": 0
      },
      {
        "step": "blocked_overdraw",
        "stock_g": 1500.0,
        "transactions": 0,
        "meal_plans": 0,
        "diet_records": 0,
        "commit_audits": 0
      }
    ],
    "stale_confirmation": [
      {
        "step": "first_confirmation",
        "stock_g": 1500.0,
        "transactions": 0,
        "meal_plans": 0,
        "diet_records": 0,
        "commit_audits": 0
      },
      {
        "step": "stock_changed",
        "stock_g": 1.0,
        "transactions": 0,
        "meal_plans": 0,
        "diet_records": 0,
        "commit_audits": 0
      },
      {
        "step": "revised_plan",
        "stock_g": 1.0,
        "transactions": 0,
        "meal_plans": 0,
        "diet_records": 0,
        "commit_audits": 0
      }
    ],
    "write_failure_retry": [
      {
        "step": "first_confirmation",
        "stock_g": 1500.0,
        "transactions": 0,
        "meal_plans": 0,
        "diet_records": 0,
        "commit_audits": 0
      },
      {
        "step": "write_failed",
        "stock_g": 1500.0,
        "transactions": 0,
        "meal_plans": 0,
        "diet_records": 0,
        "commit_audits": 0
      },
      {
        "step": "retry_committed",
        "stock_g": 1320.0,
        "transactions": 1,
        "meal_plans": 1,
        "diet_records": 1,
        "commit_audits": 1
      }
    ]
  };
  const labels = {
    "initial": [
      "Initial stock",
      "初始库存"
    ],
    "first_confirmation": [
      "Recipe approved. Inventory remains unchanged.",
      "确认菜谱，库存保持原值"
    ],
    "commit": [
      "Quantities approved. One deduction committed.",
      "确认实际用量，提交一次扣减"
    ],
    "replay": [
      "Duplicate confirmation returned the original transaction.",
      "重复确认返回原交易"
    ],
    "undo": [
      "Undo restored the stock. The original deduction remains in history.",
      "撤销恢复库存，原扣减保留于历史"
    ],
    "replay_after_undo": [
      "The reversed confirmation could not be replayed.",
      "已撤销的确认无法重放"
    ],
    "blocked_overdraw": [
      "800 g + 0.8 kg exceeded the stock and was rejected.",
      "800 g + 0.8 kg 超出库存，整笔被拦截"
    ],
    "stock_changed": [
      "Stock was changed to 1 g before quantity confirmation.",
      "确认用量前，库存改为 1 g"
    ],
    "revised_plan": [
      "Plan revision cleared both approvals. No deduction was written.",
      "方案替换使两次确认失效，未发生扣减"
    ],
    "write_failed": [
      "An injected diet-record error rolled back all writes.",
      "模拟饮食记录写入失败，所有写入回滚"
    ],
    "retry_committed": [
      "Retry succeeded after the injected error was cleared.",
      "故障解除后重试成功"
    ]
  };

  const locale = document.documentElement.lang === "en" ? "en" : "zh-CN";
  const select = root.querySelector("select");
  const back = root.querySelector("[data-back]");
  const next = root.querySelector("[data-next]");
  const stock = root.querySelector("[data-stock]");
  const records = root.querySelector("[data-transactions]");
  const diet = root.querySelector("[data-diet]");
  const event = root.querySelector("[data-event]");
  const counter = root.querySelector("[data-counter]");
  let index = 0;

  function render() {
    const rows = scenarios[select.value];
    const row = rows[index];
    stock.textContent = row.stock_g.toLocaleString(locale) + " g";
    records.textContent = String(row.transactions);
    diet.textContent = String(row.diet_records);
    event.textContent = labels[row.step][locale === "en" ? 0 : 1];
    counter.textContent = (index + 1) + " / " + rows.length;
    back.disabled = index === 0;
    next.disabled = index === rows.length - 1;
  }

  select.addEventListener("change", () => { index = 0; render(); });
  back.addEventListener("click", () => { index--; render(); });
  next.addEventListener("click", () => { index++; render(); });
  render();
  root.hidden = false;
})();
