import { useQuery } from "@tanstack/react-query";
import { Bookmark } from "lucide-react";
import { assessmentApi } from "@/features/assessment/api/assessment.api";
import { AssessmentCard } from "@/features/assessment/components/AssessmentCard";
import { Card, Loading, PageHeader } from "@/shared";
import { bookmarkApi } from "../api/bookmark.api";

export function BookmarkPage() {
  const bookmarks = useQuery({ queryKey: ["bookmarks"], queryFn: bookmarkApi.list });
  const assessments = useQuery({ queryKey: ["bookmarked-assessments-source"], queryFn: assessmentApi.list });
  if (bookmarks.isLoading || assessments.isLoading) return <Loading />;

  const savedAssessments = (assessments.data ?? []).filter((item) => bookmarks.data?.some(
    (bookmark) => bookmark.targetType === "ASSESSMENT" && bookmark.targetId === item.code));

  return <div className="space-y-10">
    <PageHeader title="Nội dung đã lưu" description="Các bài đánh giá tâm lý bạn muốn xem lại." />
    {savedAssessments.length === 0 && <Card className="p-10 text-center">
      <Bookmark className="mx-auto size-10 text-muted" /><p className="mt-4 text-muted">Bạn chưa lưu bài đánh giá nào.</p>
    </Card>}
    {savedAssessments.length > 0 && <div><h2 className="mb-5 text-xl font-bold">Bài đánh giá đã lưu</h2><div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{savedAssessments.map((item) => <AssessmentCard key={item.code} assessment={item} />)}</div></div>}
  </div>;
}
