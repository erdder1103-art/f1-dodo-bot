import { Bot, InlineKeyboard } from "grammy";
import { insertLog } from "./db.js";

const BOT_TOKEN = process.env.BOT_TOKEN;
if (!BOT_TOKEN) throw new Error("Missing BOT_TOKEN");

const GAS_WEBAPP_URL = process.env.GAS_WEBAPP_URL;
const GAS_SECRET = process.env.GAS_SECRET;
if (!GAS_WEBAPP_URL) throw new Error("Missing GAS_WEBAPP_URL");
if (!GAS_SECRET) throw new Error("Missing GAS_SECRET");

const bot = new Bot(BOT_TOKEN);

// ====== 連結設定 ======
const URL_REGISTER = "https://s.f1.top/r?p=I2LUFeEJDUQC";
const URL_SUPPORT = "https://t.me/Dodo_1026";

// 固定用台北時間
function nowStr() {
  const dtf = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return dtf.format(new Date()).replace(/\s/g, " ");
}

let writeQueue = Promise.resolve();
function enqueueWrite(fn) {
  writeQueue = writeQueue.then(fn).catch((e) => {
    safeLog("QUEUE_ERROR", e?.message || String(e));
  });
  return writeQueue;
}

function safeLog(action, message) {
  try {
    insertLog(action, String(message ?? ""));
  } catch (e) {
    console.error("Local log failed:", e?.message || e);
  }
}

async function upsertUserBasic(ctx, action = "USER_UPSERT") {
  return enqueueWrite(async () => {
    try {
      const tgId = String(ctx.from?.id ?? "");
      if (!tgId) return;

      const username = ctx.from?.username ? `@${ctx.from.username}` : "";
      const name = [ctx.from?.first_name, ctx.from?.last_name].filter(Boolean).join(" ").trim();

      const payload = {
        secret: GAS_SECRET,
        now: nowStr(),
        tgId,
        username,
        name,
        action,
      };

      safeLog(action, JSON.stringify(payload));

      const res = await fetch(GAS_WEBAPP_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const t = await res.text().catch(() => "");
        safeLog("GAS_FAIL", `action=${action} status=${res.status} body=${t}`);
      } else {
        const t = await res.text().catch(() => "");
        safeLog("GAS_OK", `tgId=${tgId} action=${action} body=${t}`);
      }
    } catch (e) {
      safeLog("GAS_ERROR", e?.message || String(e));
    }
  });
}

function mainMenu() {
  return new InlineKeyboard()
    .url("✅ 注册账号", URL_REGISTER)
    .row()
    .text("🎁 活动内容", "menu_promo")
    .row()
    .text("📝 领取申请表单", "menu_claim_form")
    .row()
    .text("👨‍💻 朵朵小编", "menu_support");
}

function startIntroText() {
  return (
    `🔥 新会员专属福利开放中！\n\n` +
    `我是 电子大师兄专属小编-朵朵\n\n` +
    `🎁 现在加入立即送【10 USDT 体验金】\n` +
    `👉 免充值即可直接体验真实游戏！\n` +
    `👉 每日数量有限，不是人人都有！\n\n` +
    `🎁 首次充值还可享【最高 100% 优惠】\n` +
    `👉 新会员专属首存红利同步开放\n` +
    `👉 先领体验金，再拿首存优惠更划算！\n\n` +
    `━━━━━━━━━━━━━━\n` +
    `📌 4 步快速申请\n` +
    `━━━━━━━━━━━━━━\n` +
    `① 注册账号并完成「钱包绑定」⚠（非常重要）\n` +
    `② 联系「电子大师兄小编」咨询活动详情\n` +
    `③ 根据需求领取体验金 / 选择首存优惠方案\n` +
    `④ 完成申请后即可参与对应福利\n\n` +
    `✅ 新人可申请 10 USDT 体验金\n` +
    `✅ 首存最高可享 100% 优惠\n\n` +
    `━━━━━━━━━━━━━━\n` +
    `💎 体验金说明\n` +
    `━━━━━━━━━━━━━━\n` +
    `🎮 电子游戏只需 5 倍流水\n` +
    `🎮 其他游戏 15 倍流水\n\n` +
    `💰 体验金最高可提现 50 USDT\n` +
    `（超过部分将调整为 50 USDT）\n\n` +
    `💳 提现方式简单：\n` +
    `充值 30 USDT，完成 1 倍流水即可提现\n\n` +
    `✨ 重点：充值后的盈利没有提现上限！\n\n` +
    `━━━━━━━━━━━━━━\n` +
    `💎 首存优惠内容\n` +
    `━━━━━━━━━━━━━━\n` +
    `🎁 充值送彩金：50% ～ 100%\n` +
    `🎁 红利上限最高：500 USDT\n` +
    `🎮 流水要求：3 ～ 5 倍\n\n` +
    `🌐 平台支持多元出入金通道：\n` +
    `虚拟货币 / 三方支付 / 全球货币 / 信用卡\n\n` +
    `⚡ 名额有限，建议尽早联系小编申请\n\n` +
    `👇 立即从下方菜单开始申请`
  );
}

function promoText() {
  return (
    `🎁【大师兄专属活动】🎁\n\n` +
    `🔥 首次充值优惠\n` +
    `━━━━━━━━━━━━━━\n` +
    `✔ 充值送彩金：50% ～ 100%\n` +
    `✔ 流水要求：3 ～ 5 倍\n` +
    `✔ 彩金赠送上限：500USDT\n` +
    `📩 想了解适合你的方案，请直接点「朵朵小编」\n\n` +
    `💰 每日投注奖励（连续 7 天有效）\n` +
    `━━━━━━━━━━━━━━\n` +
    `说明：自会员「首存当日」起算，连续 7 天内有效\n\n` +
    `🔹 有效投注 ≥ 300 USDT\n` +
    `　🎁 奖励 8 USDT（5 倍流水）\n\n` +
    `🔹 有效投注 ≥ 800 USDT\n` +
    `　🎁 奖励 25 USDT（5 倍流水）\n\n` +
    `🔹 有效投注 ≥ 1500 USDT\n` +
    `　🎁 奖励 50 USDT（5 倍流水）\n\n` +
    `📌 需要协助请点「朵朵小编」`
  );
}

function claimFormText() {
  return (
    `📝【领取申请表单】（请复制填写后回传小编）\n\n` +
    `1) 从什么渠道得知体验金？\n` +
    `   [脸书&IG广告 / TG广告 / Live直播 / 朋友介绍(朋友会员ID)]\n\n` +
    `2) 是否玩过存 USDT 的平台？\n` +
    `   请填平台名称（可加快审核），没有请填「无」\n\n` +
    `3) 我的会员账号：\n\n` +
    `4) 账户是否已完成钱包绑定？\n` +
    `   [已绑定 / 未绑定]\n\n` +
    `5) 是否知晓体验金规则？\n` +
    `   请回答「知道」或「不知道」\n\n` +
    `6) 是否有意願充值？(不影响申请)\n` +
    `   请回答「有」或「沒有」\n\n` +
    `✅ 填写完成后：\n` +
    `请点「朵朵小编」→ 粘贴以上内容提交即可。`
  );
}

bot.command("start", async (ctx) => {
  await upsertUserBasic(ctx, "CMD_START");
  try {
    await ctx.reply(startIntroText(), { reply_markup: mainMenu() });
  } catch (e) {
    safeLog("SEND_FAIL", e?.description || e?.message || String(e));
  }
});

bot.on("message", async (ctx) => {
  await upsertUserBasic(ctx, "MESSAGE");
});

bot.callbackQuery("menu_promo", async (ctx) => {
  await ctx.answerCallbackQuery().catch(() => {});
  await upsertUserBasic(ctx, "CLICK_PROMO");
  try {
    await ctx.reply(promoText(), { reply_markup: mainMenu() });
  } catch (e) {
    safeLog("SEND_FAIL", e?.description || e?.message || String(e));
  }
});

bot.callbackQuery("menu_claim_form", async (ctx) => {
  await ctx.answerCallbackQuery().catch(() => {});
  await upsertUserBasic(ctx, "CLICK_FORM");
  try {
    await ctx.reply(claimFormText(), { reply_markup: mainMenu() });
  } catch (e) {
    safeLog("SEND_FAIL", e?.description || e?.message || String(e));
  }
});

bot.callbackQuery("menu_support", async (ctx) => {
  await ctx.answerCallbackQuery().catch(() => {});
  safeLog("CLICK_SUPPORT", `tgId=${String(ctx.from?.id ?? "")} now=${nowStr()}`);
  await upsertUserBasic(ctx, "CLICK_SUPPORT");

  const kb = new InlineKeyboard().url("👨‍💻 前往朵朵小编", URL_SUPPORT);
  try {
    await ctx.reply("已为你打开客服入口，请点下面按钮联系小编 👇", { reply_markup: kb });
  } catch (e) {
    safeLog("SEND_FAIL", e?.description || e?.message || String(e));
  }
});

bot.catch((err) => {
  console.error("BOT ERROR:", err);
  safeLog("BOT_ERROR", err?.message || String(err));
});

safeLog("SYSTEM", "Bot started");
bot.start();
console.log("Bot is running...");
