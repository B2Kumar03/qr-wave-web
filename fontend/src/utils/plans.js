export const PLAN_RANK = { free: 0, pro: 1, business: 2 }

export const PLAN_LABELS = {
  free: 'Free',
  pro: 'Pro',
  business: 'Business',
}

export function getUserPlan(user) {
  return user?.plan && PLAN_RANK[user.plan] !== undefined ? user.plan : 'free'
}

export function canAccess(userPlan, requiredPlan) {
  return (PLAN_RANK[userPlan] ?? 0) >= (PLAN_RANK[requiredPlan] ?? 0)
}

export function requiredPlanLabel(plan) {
  return PLAN_LABELS[plan] || plan
}
