import { Check, ChevronRight, Heart, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/shared";

const DISMISS_KEY = "mindcare.onboarding.dismissed";

/** A small, dismissible first-run guide instead of a blocking product tour. */
export function ContextualOnboardingCard() {
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) === "true");
  if (dismissed) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "true");
    setDismissed(true);
  };

  return (
    <Card className="relative border-brand-100 bg-brand-50/60 p-5 sm:p-6">
      <button aria-label="Ẩn gợi ý bắt đầu" className="focus-ring absolute right-3 top-3 rounded-full p-2 text-muted hover:bg-white" onClick={dismiss} type="button"><X className="size-4" /></button>
      <div className="pr-8">
        <p className="text-sm font-bold text-brand-800">Bắt đầu theo nhịp của bạn</p>
        <p className="mt-1 text-sm leading-6 text-slate-600">Bạn không cần làm tất cả. Một check-in ngắn hôm nay là đủ để bắt đầu.</p>
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-3">
        <li><Link className="focus-ring flex min-h-11 items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:text-brand-700" to="/emotion"><Heart className="size-4 text-brand-600" /> Check-in cảm xúc <ChevronRight className="ml-auto size-4" /></Link></li>
        <li><Link className="focus-ring flex min-h-11 items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:text-brand-700" to="/assessments"><Check className="size-4 text-brand-600" /> Khi muốn, làm đánh giá <ChevronRight className="ml-auto size-4" /></Link></li>
        <li><Link className="focus-ring flex min-h-11 items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:text-brand-700" to="/care-plan"><Sparkles className="size-4 text-brand-600" /> Chọn một việc nhỏ <ChevronRight className="ml-auto size-4" /></Link></li>
      </ol>
    </Card>
  );
}
