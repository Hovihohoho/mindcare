import { Link } from "react-router-dom";
import { cn } from "@/shared";
import { homeServices } from "../constants/home.constants";

export function ServicesSection() {
  return (
    <section className="bg-gray-100 px-5 py-12 sm:py-16 md:px-10" aria-labelledby="home-services-title">
      <div className="mx-auto max-w-[896px]">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="home-services-title" className="text-2xl font-bold leading-tight text-slate-800 sm:text-3xl">Giải pháp toàn diện cho tâm trí của bạn</h2>
          <p className="mt-4 leading-6 text-slate-500">
            Chúng tôi cung cấp các công cụ và nguồn lực cần thiết để bạn hiểu rõ bản thân và cải thiện chất lượng cuộc sống tinh thần.
          </p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {homeServices.map(({ icon: Icon, ...service }) => (
            <Link className="focus-ring group block min-w-0 rounded-2xl" key={service.to} to={service.to}>
              <article className="h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_10px_30px_-5px_rgba(95,168,211,0.08)] transition group-hover:-translate-y-1 group-hover:shadow-lg sm:min-h-60 sm:p-8">
                <span className={cn("grid size-14 place-items-center rounded-xl text-slate-800", service.tone)}><Icon aria-hidden="true" className="size-6" /></span>
                <h3 className="mt-6 text-2xl font-semibold leading-8 text-slate-800">{service.title}</h3>
                <p className="mt-3 leading-6 text-slate-500">{service.description}</p>
              </article>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
