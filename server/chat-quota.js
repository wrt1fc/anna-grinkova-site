import { DEFAULT_PLAN, planFor } from './plans.js';

// Keep the receipts for the counters that were actually charged. A failed
// generation refunds those same counters, even if the plan or day has changed.
export async function reserveChatQuestion(store, user, day, tarot = false) {
  const planId = await store.getPlan(user.id);
  const plan = planFor(planId);
  const kind = `${tarot ? 'tarot' : 'chat'}:${user.id}`, month = day.slice(0, 7);
  const refunds = [];
  async function refund() {
    while (refunds.length) {
      await refunds.at(-1)();
      refunds.pop();
    }
  }
  async function charge(consume, undo) {
    if (!await consume()) return false;
    refunds.push(undo);
    return true;
  }
  const usePromo = () => charge(() => store.consumePromoQuestion(user.id), () => store.refundPromoQuestion(user.id));
  try {
    if (planId === DEFAULT_PLAN && user.chatUnlimited !== true) {
      const welcome = await charge(() => store.consumeWelcomeQuestion(user.id), () => store.refundWelcomeQuestion(user.id));
      if (!welcome && (tarot || !await usePromo())) {
        return { status: 402, metric: 'welcome_bonus_exhausted', error: { error: 'subscription_required', message: 'Бесплатные вопросы закончились. Чтобы продолжить разговор, оформи подписку. Твоя натальная карта остаётся доступной.' } };
      }
    }
    if (tarot || (planId !== DEFAULT_PLAN && user.chatUnlimited !== true)) {
      const monthly = !tarot && !!plan.monthlyChatMessages;
      const success = monthly
        ? await charge(() => store.consumeMonthlyChatQuota(kind, month, plan.monthlyChatMessages), () => store.refundMonthlyChatQuota(kind, month))
        : await charge(() => store.consumeDailyQuota(kind, day, tarot ? plan.dailyTarotReadings : plan.dailyChatMessages), () => store.refundDailyQuota(kind, day));
      if (!success && (tarot || !await usePromo())) {
        await refund();
        const error = tarot ? { error: 'tarot_daily_limit', message: `Расклады на сегодня по тарифу «${plan.label}» закончились. Возвращайся завтра.` }
          : monthly ? { error: 'chat_daily_limit', quotaPeriod: 'month', message: '30 вопросов за месяц использованы. Лимит обновится первого числа следующего месяца по московскому времени.' }
          : { error: 'chat_daily_limit', message: `Сообщения на сегодня по тарифу «${plan.label}» закончились. Возвращайся завтра.` };
        return { status: 429, metric: error.error, error };
      }
    }
    const round = tarot ? (await store.dailyQuotaUsed(kind, day)) - 1 : 0;
    return { refund, round };
  } catch (error) {
    await refund().catch(() => {});
    throw error;
  }
}
