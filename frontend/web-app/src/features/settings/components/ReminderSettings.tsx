import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing } from "lucide-react";
import { Card, Loading } from "@/shared";
import { reminderApi, type ReminderPreference, type ReminderType } from "../api/reminder.api";
const labels: Record<ReminderType, { title: string; description: string }> = {
  DAILY_CHECK_IN: { title: "Check-in cảm xúc", description: "Một lời nhắc nhẹ để ghi nhận cảm xúc trong ngày." },
  SELF_CARE: { title: "Tự chăm sóc", description: "Nhắc bạn dành thời gian cho hoạt động trong kế hoạch." },
  STRESS_THREE_DAY: { title: "Căng thẳng kéo dài", description: "Thông báo khi mức căng thẳng cao kéo dài trong 3 ngày." },
  STRESS_WEEKLY_SUMMARY: { title: "Tổng kết căng thẳng hằng tuần", description: "Nhận tổng kết mức căng thẳng trong tuần." },
};
export function ReminderSettings() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["reminders"], queryFn: reminderApi.list });
  const save = useMutation({ mutationFn: ({ type, value }: { type: ReminderType; value: ReminderPreference }) => reminderApi.update(type, value), onSuccess: () => client.invalidateQueries({ queryKey: ["reminders"] }) });
  if (query.isLoading) return <Card className="p-7"><Loading /></Card>;
  return (
    <Card className="p-7">
      <div className="flex items-start gap-3">
        <BellRing className="mt-1 size-6 text-brand-600" />
        <div>
          <h2 className="text-xl font-bold">Nhắc nhở hằng ngày</h2>
          <p className="mt-1 text-sm text-muted">Bạn quyết định loại nhắc và thời điểm phù hợp. Múi giờ: Việt Nam.</p>
        </div>
      </div>
      <div className="mt-6 divide-y divide-line">
        {query.data?.map((item) => {
          const label = labels[item.reminderType];
          // Older clients may receive reminder types added by a newer backend.
          if (!label) return null;

          return (
            <div className="grid gap-4 py-5 sm:grid-cols-[1fr_auto_auto] sm:items-center" key={item.reminderType}>
              <div>
                <p className="font-semibold">{label.title}</p>
                <p className="mt-1 text-sm text-muted">{label.description}</p>
              </div>
              <input
                aria-label={`Giờ nhắc ${label.title}`}
                className="rounded-xl border border-line px-3 py-2"
                disabled={!item.enabled || save.isPending}
                type="time"
                value={item.localTime.slice(0, 5)}
                onChange={(event) => save.mutate({ type: item.reminderType, value: { ...item, localTime: event.target.value } })}
              />
              <label className="flex cursor-pointer select-none items-center gap-2 text-sm font-semibold caret-transparent">
                <input
                  className="cursor-pointer caret-transparent disabled:cursor-not-allowed"
                  checked={item.enabled}
                  disabled={save.isPending}
                  type="checkbox"
                  onChange={(event) => save.mutate({ type: item.reminderType, value: { ...item, enabled: event.target.checked } })}
                />
                {item.enabled ? "Đang bật" : "Đang tắt"}
              </label>
            </div>
          );
        })}
      </div>
      {query.isError && <p className="mt-4 text-sm text-rose-600">Không tải được lịch nhắc.</p>}
      {save.isError && <p className="mt-4 text-sm text-rose-600">Không thể lưu thay đổi. Vui lòng thử lại.</p>}
    </Card>
  );
}
