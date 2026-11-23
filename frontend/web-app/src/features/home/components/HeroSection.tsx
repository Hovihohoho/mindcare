/* Hallmark · tone: soft · anchor hue: MindCare blue · restored illustrated hero */
import { ArrowRight, Bot, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

const heroActionClass = "focus-ring inline-flex min-h-14! w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-base font-semibold";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-[radial-gradient(circle_at_70%_30%,var(--color-blue-50),transparent_60%)] py-10 sm:py-14 lg:py-16" aria-labelledby="home-hero-title">
      <div className="page-container grid items-center gap-10 lg:min-h-[564px] lg:grid-cols-2 lg:gap-8">
        <div className="flex min-w-0 flex-col items-start gap-5 sm:gap-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-200 px-4 py-1.5 text-sm font-medium text-teal-800">
            <ShieldCheck aria-hidden="true" className="size-4 shrink-0" /> Đồng hành riêng tư mỗi ngày
          </span>
          <h1 id="home-hero-title" className="max-w-[620px] text-3xl font-bold leading-[1.2] text-slate-800 [overflow-wrap:anywhere] sm:text-4xl md:text-5xl">
            Chăm sóc sức khỏe <span className="text-brand-700">tinh thần</span> mỗi ngày.
          </h1>
          <p className="max-w-[590px] text-base leading-7 text-slate-500 md:text-lg">
            Theo dõi cảm xúc, thực hiện bài đánh giá tâm lý và nhận gợi ý từ AI trong một không gian riêng tư, dễ sử dụng.
          </p>
          <div className="flex w-full max-w-[300px] flex-col gap-4">
            <Link className={`${heroActionClass} bg-brand-700 text-white! shadow-sm hover:bg-brand-900 active:bg-brand-900`} to="/assessments">
              Bắt đầu đánh giá <ArrowRight aria-hidden="true" className="size-5 shrink-0" />
            </Link>
            <Link className={`${heroActionClass} border border-line bg-white text-brand-700! hover:border-brand-500 active:bg-brand-50`} to="/ai-chat">
              <Bot aria-hidden="true" className="size-5 shrink-0" /> Trò chuyện với AI
            </Link>
          </div>
        </div>
        <div className="relative mx-auto w-full min-w-0 max-w-[640px]">
          <div aria-hidden="true" className="pointer-events-none absolute -right-6 -top-10 size-64 rounded-full bg-sky-200/30 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 size-64 rounded-full bg-emerald-200/30 blur-3xl" />
          <img
            className="relative aspect-[640/429] w-full rounded-sm object-cover shadow-[0_25px_25px_rgba(0,0,0,0.15)]"
            src="/assets/mindcare-wellness-illustration.png"
            width={1536}
            height={1024}
            alt="Một người đang nghỉ ngơi trên ghế trong không gian yên tĩnh"
          />
        </div>
      </div>
    </section>
  );
}
