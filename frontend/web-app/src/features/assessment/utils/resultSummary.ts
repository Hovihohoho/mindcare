import type { AssessmentResult } from "../types/assessment.types";
import { resultInterpretation } from "./riskLevel";

const assessmentNames: Record<string, string> = {
  "WHO-5": "Cảm nhận sức khỏe tinh thần",
  "PHQ-9": "Những dấu hiệu buồn chán và mất hứng thú",
  "GAD-7": "Những dấu hiệu lo âu",
  "PSS-10": "Cảm nhận về căng thẳng",
};

export function resultSummary(result: AssessmentResult) {
  const level = resultInterpretation(result);
  const code = result.assessmentCode;
  const hasSafetySignal = (result.riskSignals ?? []).length > 0;
  const who = code === "WHO-5";
  const score = who ? result.normalizedScore ?? result.totalScore * 4 : result.totalScore;
  const maximum = ({ "WHO-5": 100, "PHQ-9": 27, "GAD-7": 21, "PSS-10": 40 } as Record<string, number>)[code];
  let title = "Một ghi nhận để hiểu mình hơn";
  let explanation = "Kết quả ghi lại cảm nhận của bạn tại thời điểm làm bài. Bạn có thể xem lại cùng chuyên gia để hiểu rõ hơn.";
  let scoreMeaning = "Điểm số cần được đọc cùng nội dung bài đánh giá.";
  let nextSteps = ["Ghi lại điều bạn muốn hiểu rõ hơn về cảm xúc hiện tại để trao đổi khi cần."];

  if (who) {
    scoreMeaning = "Điểm càng cao, cảm nhận tích cực về sức khỏe tinh thần càng nhiều.";
    if (level === "ADEQUATE_WELL_BEING") {
      title = "Bạn đang có cảm nhận tích cực về tinh thần";
      explanation = "Câu trả lời cho thấy bạn nhìn chung cảm thấy khá tốt trong hai tuần qua. Đây là một tín hiệu tích cực, nhưng không có nghĩa là bạn phải luôn vui hoặc không cần hỗ trợ khi thấy khó khăn.";
      nextSteps = ["Ghi lại một điều gần đây giúp bạn cảm thấy dễ chịu và dành thời gian cho điều đó.", "Tiếp tục ghi nhận cảm xúc để xem trạng thái của mình thay đổi thế nào."];
    } else if (level === "LOW_WELL_BEING") {
      title = "Tinh thần của bạn cần được quan tâm thêm";
      explanation = "Câu trả lời cho thấy cảm nhận tích cực của bạn trong hai tuần qua còn ít. Kết quả này gợi ý nên tìm hiểu thêm điều bạn đang trải qua, không tự kết luận rằng bạn mắc bệnh.";
      nextSteps = ["Chọn một người bạn tin tưởng và chia sẻ điều đang khiến bạn thấy khó khăn.", "Cân nhắc trao đổi với chuyên gia để hiểu rõ hơn cảm xúc và nhu cầu hỗ trợ của mình."];
    }
  } else if (code === "PSS-10") {
    title = "Một mốc để theo dõi cảm giác căng thẳng";
    explanation = "Bài này ghi nhận mức căng thẳng bạn cảm nhận trong tháng qua. Một lần làm bài chưa đủ để kết luận mức độ bệnh; kết quả hữu ích hơn khi bạn theo dõi qua nhiều lần.";
    scoreMeaning = "Điểm cao hơn thể hiện cảm giác căng thẳng nhiều hơn. Bài này không chia ngưỡng bệnh nhẹ, vừa hay nặng.";
    nextSteps = ["Ghi lại tình huống khiến bạn cảm thấy nhiều áp lực nhất gần đây.", "Khi xem lại kết quả ở lần sau, đối chiếu cả hoàn cảnh lúc làm bài để hiểu sự thay đổi."];
  } else if (code === "PHQ-9" || code === "GAD-7") {
    const topic = code === "GAD-7" ? "lo âu" : "buồn chán, mất hứng thú";
    const labels: Record<string, string> = {
      MINIMAL: "ít", NORMAL: "ít", MILD: "nhẹ", MODERATE: "vừa", MODERATELY_SEVERE: "khá nhiều", SEVERE: "nhiều", EXTREME: "rất nhiều",
    };
    const amount = labels[level];
    if (amount) {
      title = ["MINIMAL", "NORMAL"].includes(level) ? `Bạn ghi nhận ít dấu hiệu ${topic}` : `Dấu hiệu ${topic} ở mức ${amount}`;
      explanation = `Đây là mức phản ánh từ các câu trả lời của bạn trong hai tuần qua, không phải kết luận bạn mắc ${code === "GAD-7" ? "rối loạn lo âu" : "trầm cảm"}. Hãy chú ý thêm những cảm nhận này có làm việc học, công việc hoặc sinh hoạt trở nên khó khăn không.`;
      nextSteps = ["Ghi lại cảm xúc và những việc trong ngày đang bị ảnh hưởng để dễ trao đổi hơn.",
        ["MODERATELY_SEVERE", "SEVERE", "EXTREME"].includes(level)
          ? "Sớm liên hệ chuyên gia hoặc cơ sở y tế để được lắng nghe và hỗ trợ trực tiếp."
          : ["MINIMAL", "NORMAL"].includes(level)
            ? "Tiếp tục theo dõi; nếu vẫn thấy khó khăn, bạn có thể tìm hỗ trợ dù điểm số thấp."
            : "Cân nhắc chia sẻ với người tin tưởng hoặc chuyên gia, nhất là khi sinh hoạt bị ảnh hưởng."];
    }
    scoreMeaning = "Điểm càng cao, các dấu hiệu được hỏi trong bài càng xuất hiện nhiều.";
  }

  if (hasSafetySignal) {
    title = "Có câu trả lời cần được quan tâm ngay";
    explanation = "Một câu trả lời trong bài cho thấy bạn cần được hỗ trợ thêm, dù tổng điểm có thể thấp. Hãy ưu tiên thông tin hỗ trợ bên dưới và trao đổi trực tiếp với người bạn tin tưởng hoặc chuyên gia.";
    nextSteps = ["Chia sẻ với một người bạn tin tưởng về điều bạn đang trải qua.", "Liên hệ chuyên gia hoặc cơ sở y tế để được hỗ trợ trực tiếp."];
  }

  return { name: assessmentNames[code] ?? "Bài đánh giá sức khỏe tinh thần", title, explanation, score, maximum, scoreMeaning, nextSteps, hasSafetySignal };
}

export function assessmentReviewQuestion(result: AssessmentResult) {
  const summary = resultSummary(result);
  return `Giúp tôi hiểu kết quả bài ${result.assessmentCode} — ${summary.name}.\n`
    + `Điểm: ${summary.score}${summary.maximum ? `/${summary.maximum}` : ""}. Điểm gốc: ${result.totalScore}.\n`
    + `Diễn giải đang hiển thị: ${summary.title}. ${summary.explanation}\n`
    + `Cách đọc điểm: ${summary.scoreMeaning}\n`
    + `Gợi ý hiện có: ${summary.nextSteps.join(" ")}\n`
    + "Hãy giải thích trực tiếp kết quả này trong 2–3 câu dễ hiểu, rồi đưa ra 2 bước tiếp theo phù hợp. "
    + "Không suy đoán câu trả lời từng câu, nguyên nhân, hoặc sự thay đổi so với trước. "
    + "Không chẩn đoán và không tự đặt ngưỡng điểm. Nếu thiếu nguồn về đúng bài này, hãy nói rõ thay vì đưa lời khuyên chung.";
}
