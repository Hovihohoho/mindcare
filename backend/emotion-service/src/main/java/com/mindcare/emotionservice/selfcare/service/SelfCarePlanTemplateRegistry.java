package com.mindcare.emotionservice.selfcare.service;

import com.mindcare.emotionservice.selfcare.dto.SelfCarePlanTemplateResponse;
import com.mindcare.emotionservice.selfcare.dto.UpsertSelfCarePlanRequest;
import com.mindcare.emotionservice.selfcare.entity.SelfCareGoal;
import com.mindcare.emotionservice.shared.exception.InvalidRequestException;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class SelfCarePlanTemplateRegistry {
    private static final String WHO_STRESS = "https://www.who.int/publications/i/item/9789240003927";
    private static final String WHO_STRESS_GUIDE = "https://cdn.who.int/media/docs/default-source/mental-health/july-2020.pdf?sfvrsn=bf75d66d_3";
    private static final String AASM_SLEEP = "https://aasm.org/wp-content/uploads/2021/08/Behavioral-and-Psychological-Treatments-for-Insomnia-Patient-Guide.pdf";
    private static final String VA_CBTI = "https://ptsd.va.gov/PTSD/appvid/mobile/cbticoach_app_public.asp";
    private static final String WHO_MACTIVE = "https://www.who.int/publications/i/item/9789240033474";
    private static final String WHO_MACTIVE_GUIDE = "https://iris.who.int/bitstream/10665/348214/1/9789240033474-eng.pdf";
    private static final String WHO_STRESS_TITLE = "Doing What Matters in Times of Stress: An Illustrated Guide";
    private static final String AASM_SLEEP_TITLE = "A patient's guide to understanding Behavioral and Psychological Treatments for Chronic Insomnia Disorder in Adults";
    private static final String VA_CBTI_TITLE = "CBT-i Coach — U.S. Department of Veterans Affairs";
    private static final String WHO_MACTIVE_TITLE = "Be He@lthy, be mobile: a handbook on how to implement mobile health for physical activity";

    private final Map<String, SelfCarePlanTemplateResponse> templates;

    public SelfCarePlanTemplateRegistry() {
        Map<String, SelfCarePlanTemplateResponse> values = new LinkedHashMap<>();
        add(values, template("STRESS_WHO_V1", SelfCareGoal.REDUCE_STRESS, "Giảm căng thẳng",
                "Các bài thực hành tự hỗ trợ ngắn theo hướng dẫn của WHO.", WHO_STRESS, WHO_STRESS_GUIDE,
                List.of(whoActivity("GROUNDING", "Thực hành Grounding", 5, "Grounding",
                                "WHO xếp grounding là một kỹ năng thực hành để ứng phó với căng thẳng."),
                        whoActivity("NOTICE_AND_NAME", "Nhận biết và gọi tên suy nghĩ, cảm xúc", 5, "Unhooking from difficult thoughts",
                                "Kỹ năng unhooking trong hướng dẫn giúp nhận ra suy nghĩ khó chịu và gọi chúng là suy nghĩ."),
                        whoActivity("UNHOOKING", "Thực hành gỡ khỏi suy nghĩ khó chịu", 3, "Unhooking from difficult thoughts",
                                "Hoạt động dựa trên kỹ năng tạo khoảng cách với suy nghĩ khó chịu trong hướng dẫn."),
                        whoActivity("ACT_ON_VALUES", "Thực hiện một hành động theo giá trị cá nhân", 3, "Acting on your values",
                                "Hướng dẫn có kỹ năng thực hiện hành động theo giá trị cá nhân."),
                        whoActivity("SELF_KINDNESS", "Thực hành tử tế với bản thân", 3, "Being kind to yourself",
                                "Hướng dẫn có kỹ năng đối xử tử tế với bản thân khi gặp khó khăn."))));
        add(values, template("ANXIETY_WHO_V1", SelfCareGoal.MANAGE_ANXIETY, "Hỗ trợ quản lý lo âu",
                "Các bài thực hành tự hỗ trợ ngắn theo hướng dẫn của WHO.", WHO_STRESS, WHO_STRESS_GUIDE,
                List.of(whoActivity("GROUNDING", "Thực hành Grounding", 5, "Grounding",
                                "WHO xếp grounding là một kỹ năng thực hành để ứng phó với căng thẳng."),
                        whoActivity("NOTICE_AND_NAME", "Nhận biết và gọi tên điều đang xuất hiện", 5, "Unhooking from difficult thoughts",
                                "Kỹ năng unhooking trong hướng dẫn giúp nhận ra suy nghĩ khó chịu và gọi chúng là suy nghĩ."),
                        whoActivity("UNHOOKING", "Thực hành gỡ khỏi suy nghĩ lo âu", 3, "Unhooking from difficult thoughts",
                                "Hoạt động dựa trên kỹ năng tạo khoảng cách với suy nghĩ khó chịu trong hướng dẫn."),
                        whoActivity("MAKING_ROOM", "Tạo không gian cho cảm xúc khó chịu", 3, "Making room for difficult thoughts and feelings",
                                "Hướng dẫn có kỹ năng tạo không gian cho suy nghĩ và cảm xúc khó chịu."),
                        whoActivity("ACT_ON_VALUES", "Thực hiện một hành động theo giá trị cá nhân", 3, "Acting on your values",
                                "Hướng dẫn có kỹ năng thực hiện hành động theo giá trị cá nhân."))));
        add(values, template("SLEEP_WELLNESS_V1", SelfCareGoal.IMPROVE_SLEEP, "Hỗ trợ giấc ngủ",
                "Thói quen theo dõi và hỗ trợ giấc ngủ; không phải chương trình điều trị CBT-I.", AASM_SLEEP, VA_CBTI,
                List.of(sleepActivity("SLEEP_DIARY", "Ghi giờ ngủ, giờ thức và cảm nhận sau khi ngủ", 7, VA_CBTI_TITLE, VA_CBTI,
                                "Sleep diary", "VA mô tả nhật ký để ghi lại giờ ngủ và giờ thức."),
                        sleepActivity("CONSISTENT_WAKE_TIME", "Thức dậy theo giờ đã chọn", 7, VA_CBTI_TITLE, VA_CBTI,
                                "Wake-time reminders and sleep routines", "CBT-i Coach có nhắc giờ thức; hoạt động này dùng giờ thức đã chọn làm gợi nhắc thói quen."),
                        sleepActivity("PRE_SLEEP_RELAXATION", "Thực hành thư giãn trước khi ngủ", 5, AASM_SLEEP_TITLE, AASM_SLEEP,
                                "Relaxation Therapy", "AASM mô tả bài tập thư giãn trước khi ngủ, gồm thở và thả lỏng cơ."),
                        sleepActivity("QUIET_SLEEP_ENVIRONMENT", "Chuẩn bị không gian ngủ yên tĩnh, tối và thoải mái", 5, VA_CBTI_TITLE, VA_CBTI,
                                "Positive sleep routines and sleep environment", "VA giới thiệu cách xây dựng thói quen ngủ tích cực và cải thiện môi trường ngủ."),
                        sleepActivity("WEEKLY_SLEEP_REVIEW", "Xem lại nhật ký giấc ngủ cuối tuần", 1, VA_CBTI_TITLE, VA_CBTI,
                                "Sleep diary and personalized feedback", "VA mô tả việc ghi nhật ký và phản hồi về giấc ngủ; xem lại hằng tuần là thói quen tự theo dõi."))));
        add(values, template("LOW_ACTIVITY_MACTIVE_V1", SelfCareGoal.BUILD_BALANCE, "Tăng vận động bằng đi bộ",
                "Chương trình khởi đầu bằng đi bộ ngắn và tăng dần theo khả năng.", WHO_MACTIVE, WHO_MACTIVE_GUIDE,
                List.of(mActiveActivity("SET_WALKING_GOAL", "Đặt mục tiêu đi bộ phù hợp trong tuần", 1, "mActive walking programme and incremental goals",
                                "Sổ tay mô tả chương trình đi bộ với các mục tiêu tăng dần."),
                        mActiveActivity("WALK_10_MINUTES", "Đi bộ ít nhất 10 phút", 7, "Walking as an accessible starting activity",
                                "Sổ tay mô tả đi bộ là cách bắt đầu cho người ít vận động; mốc 10 phút là mục tiêu thói quen nhỏ của template này."),
                        mActiveActivity("TRACK_DAILY_STEPS", "Theo dõi số bước trong ngày", 7, "Self-monitoring and physical-activity tracking",
                                "Sổ tay đề cập hỗ trợ theo dõi hoạt động thể chất bằng công nghệ di động."),
                        mActiveActivity("GRADUAL_WALK_INCREASE", "Tăng dần thời gian đi bộ nếu cảm thấy phù hợp", 3, "Walking and gradual increase",
                                "Sổ tay mô tả việc bắt đầu bằng đi bộ và tăng hoạt động dần dần."),
                        mActiveActivity("REVIEW_WALKING_PROGRESS", "Xem lại tiến độ đi bộ cuối tuần", 1, "Incremental goals and programme review",
                                "Sổ tay mô tả mục tiêu theo từng tuần; hoạt động này là thói quen tự xem lại tiến độ."))));
        templates = Map.copyOf(values);
    }

    public List<SelfCarePlanTemplateResponse> all() { return List.copyOf(templates.values()); }

    public SelfCarePlanTemplateResponse require(String code) {
        SelfCarePlanTemplateResponse template = templates.get(code);
        if (template == null) throw new InvalidRequestException("UNKNOWN_PLAN_TEMPLATE", "Plan template is not supported");
        return template;
    }

    public SelfCarePlanTemplateResponse match(UpsertSelfCarePlanRequest request) {
        return templates.values().stream().filter(template -> same(template, request)).findFirst()
                .orElseThrow(() -> new InvalidRequestException("PLAN_TEMPLATE_REQUIRED", "Kế hoạch phải khớp một form cố định đã được duyệt"));
    }

    private boolean same(SelfCarePlanTemplateResponse template, UpsertSelfCarePlanRequest request) {
        if (template.goal() != request.goal() || template.activities().size() != request.activities().size()) return false;
        for (int index = 0; index < template.activities().size(); index++) {
            var expected = template.activities().get(index);
            var actual = request.activities().get(index);
            if (!expected.activityCode().equals(actual.activityCode()) || !expected.title().equals(actual.title().trim())
                    || expected.targetPerWeek() != actual.targetPerWeek()) return false;
        }
        return true;
    }

    private void add(Map<String, SelfCarePlanTemplateResponse> values, SelfCarePlanTemplateResponse template) {
        values.put(template.templateCode(), template);
    }

    private SelfCarePlanTemplateResponse template(String code, SelfCareGoal goal, String title, String description,
                                                   String source, String implementation, List<SelfCarePlanTemplateResponse.ActivityTemplateResponse> activities) {
        return new SelfCarePlanTemplateResponse(code, "1.0", goal, title, description, activities,
                source.contains("who.int") ? "World Health Organization" : "American Academy of Sleep Medicine / U.S. Department of Veterans Affairs",
                source, implementation, "Công cụ tự chăm sóc và xây dựng thói quen; không thay thế chẩn đoán hoặc điều trị.");
    }

    private SelfCarePlanTemplateResponse.ActivityTemplateResponse whoActivity(String code, String title, int target,
                                                                               String section, String note) {
        return evidenceActivity(code, title, target, WHO_STRESS_TITLE, WHO_STRESS, section, note);
    }

    private SelfCarePlanTemplateResponse.ActivityTemplateResponse sleepActivity(String code, String title, int target,
                                                                                 String sourceTitle, String sourceUrl,
                                                                                 String section, String note) {
        return evidenceActivity(code, title, target, sourceTitle, sourceUrl, section, note);
    }

    private SelfCarePlanTemplateResponse.ActivityTemplateResponse mActiveActivity(String code, String title, int target,
                                                                                    String section, String note) {
        return evidenceActivity(code, title, target, WHO_MACTIVE_TITLE, WHO_MACTIVE, section, note);
    }

    private SelfCarePlanTemplateResponse.ActivityTemplateResponse evidenceActivity(String code, String title, int target,
                                                                                     String sourceTitle, String sourceUrl,
                                                                                     String section, String note) {
        String instructions = activityInstructions(code, section, note);
        return new SelfCarePlanTemplateResponse.ActivityTemplateResponse(
                code, title, activityDescription(code, section), instructions, estimatedMinutes(code), target, sourceTitle, sourceUrl, section, note);
    }

    private int estimatedMinutes(String code) {
        return switch (code) {
            case "WALK_10_MINUTES" -> 10;
            case "PRE_SLEEP_RELAXATION", "GROUNDING", "UNHOOKING", "MAKING_ROOM" -> 5;
            case "NOTICE_AND_NAME", "ACT_ON_VALUES", "SELF_KINDNESS", "TRACK_DAILY_STEPS", "SLEEP_DIARY", "CONSISTENT_WAKE_TIME", "QUIET_SLEEP_ENVIRONMENT" -> 3;
            case "SET_WALKING_GOAL", "GRADUAL_WALK_INCREASE", "WEEKLY_SLEEP_REVIEW", "REVIEW_WALKING_PROGRESS" -> 10;
            default -> 5;
        };
    }

    private String activityDescription(String code, String fallback) {
        return switch (code) {
            case "GROUNDING" -> "Đưa sự chú ý trở lại cơ thể và môi trường xung quanh.";
            case "NOTICE_AND_NAME" -> "Nhận ra suy nghĩ, cảm xúc đang xuất hiện và gọi tên chúng.";
            case "UNHOOKING" -> "Tạo khoảng cách với suy nghĩ khó chịu thay vì làm theo nó ngay.";
            case "MAKING_ROOM" -> "Cho phép cảm xúc khó chịu hiện diện trong khi vẫn chọn việc mình muốn làm.";
            case "ACT_ON_VALUES" -> "Chọn một hành động nhỏ phù hợp với điều bạn coi trọng.";
            case "SELF_KINDNESS" -> "Dành cho bản thân sự tử tế mà bạn sẽ dành cho một người thân thiết.";
            case "SLEEP_DIARY" -> "Ghi lại giờ ngủ, giờ thức và cảm nhận để nhận biết nhịp ngủ.";
            case "CONSISTENT_WAKE_TIME" -> "Giữ giờ thức đã chọn ổn định theo khả năng.";
            case "PRE_SLEEP_RELAXATION" -> "Thả lỏng cơ thể và giảm nhịp trước khi đi ngủ.";
            case "QUIET_SLEEP_ENVIRONMENT" -> "Chuẩn bị không gian ngủ yên tĩnh, tối và dễ chịu.";
            case "WEEKLY_SLEEP_REVIEW" -> "Nhìn lại nhật ký ngủ để nhận ra điều gì đang hỗ trợ giấc ngủ.";
            case "SET_WALKING_GOAL" -> "Chọn một mục tiêu đi bộ nhỏ, phù hợp với tuần này.";
            case "WALK_10_MINUTES" -> "Thử đi bộ nhẹ trong khoảng mười phút nếu phù hợp với thể trạng.";
            case "TRACK_DAILY_STEPS" -> "Ghi nhận số bước để hiểu mức vận động thường ngày.";
            case "GRADUAL_WALK_INCREASE" -> "Tăng thời gian đi bộ từ từ khi cơ thể thấy thoải mái.";
            case "REVIEW_WALKING_PROGRESS" -> "Xem lại mục tiêu và điều chỉnh nhịp đi bộ cho tuần tới.";
            default -> fallback;
        };
    }

    private String activityInstructions(String code, String section, String note) {
        return switch (code) {
            case "GROUNDING" -> "1. Dừng lại ở nơi bạn cảm thấy an toàn và đặt hai bàn chân chạm sàn.\n"
                    + "2. Chú ý lần lượt đến những gì bạn nhìn thấy, nghe thấy và cảm nhận bằng cơ thể.\n"
                    + "3. Thở tự nhiên, gọi tên một điều bạn sẽ làm tiếp theo.";
            case "NOTICE_AND_NAME" -> "1. Tạm dừng và nhận biết điều đang diễn ra trong tâm trí hoặc cơ thể.\n"
                    + "2. Nhẹ nhàng gọi tên: “Tôi đang nhận thấy suy nghĩ/cảm xúc …”.\n"
                    + "3. Để ý điều đang ở trước mặt và chọn bước tiếp theo phù hợp.";
            case "UNHOOKING" -> "1. Nhận ra suy nghĩ đang kéo sự chú ý của bạn.\n"
                    + "2. Thử nói: “Tôi đang có suy nghĩ rằng …” để nhắc mình đó là một suy nghĩ.\n"
                    + "3. Quay lại một hành động nhỏ phù hợp với điều bạn coi trọng.";
            case "MAKING_ROOM" -> "1. Nhận ra cảm xúc khó chịu mà không cần đẩy nó đi.\n"
                    + "2. Thở chậm và để ý cảm giác đó trong cơ thể, trong giới hạn bạn thấy an toàn.\n"
                    + "3. Chọn một việc có ý nghĩa mà bạn vẫn có thể làm lúc này.";
            case "ACT_ON_VALUES" -> "1. Chọn một giá trị quan trọng với bạn hôm nay.\n"
                    + "2. Nghĩ ra một hành động nhỏ thể hiện giá trị đó.\n"
                    + "3. Thực hiện khi phù hợp và ghi nhận nỗ lực của mình.";
            case "SELF_KINDNESS" -> "1. Nhận ra điều đang khó khăn mà không trách móc bản thân.\n"
                    + "2. Tự hỏi bạn sẽ nói gì với một người mình quan tâm trong hoàn cảnh này.\n"
                    + "3. Dành cho mình một lời nói hoặc hành động tử tế.";
            case "SLEEP_DIARY" -> "1. Ghi giờ bạn lên giường và ước lượng lúc bắt đầu ngủ.\n"
                    + "2. Ghi giờ thức dậy, những lần tỉnh giấc đáng nhớ và cảm nhận buổi sáng.\n"
                    + "3. Chỉ ghi nhận để theo dõi, không cần cố đạt một con số cụ thể.";
            case "CONSISTENT_WAKE_TIME" -> "1. Chọn giờ thức phù hợp với lịch sinh hoạt.\n"
                    + "2. Đặt lời nhắc nhẹ và thử duy trì giờ đó trong tuần.\n"
                    + "3. Điều chỉnh nếu lịch hoặc sức khỏe của bạn cần thay đổi.";
            case "PRE_SLEEP_RELAXATION" -> "1. Dành vài phút ở nơi yên tĩnh trước giờ ngủ.\n"
                    + "2. Thả lỏng vai, hàm và các nhóm cơ; thở tự nhiên, không ép nhịp thở.\n"
                    + "3. Dừng lại nếu bạn thấy không thoải mái.";
            case "QUIET_SLEEP_ENVIRONMENT" -> "1. Giảm ánh sáng và tiếng ồn trong khả năng có thể.\n"
                    + "2. Chuẩn bị giường và nhiệt độ phòng dễ chịu.\n"
                    + "3. Để những việc có thể gây xao nhãng sang một bên trước giờ ngủ.";
            case "WEEKLY_SLEEP_REVIEW" -> "1. Xem lại các ghi chép về giờ ngủ và giờ thức trong tuần.\n"
                    + "2. Nhận ra một điều có vẻ giúp ích và một điều bạn muốn thử điều chỉnh.\n"
                    + "3. Chọn thay đổi nhỏ, không xem đây là bài kiểm tra.";
            case "SET_WALKING_GOAL" -> "1. Chọn số ngày hoặc khoảng thời gian đi bộ phù hợp với tuần này.\n"
                    + "2. Bắt đầu từ mức nhẹ và chọn tuyến đường an toàn.\n"
                    + "3. Điều chỉnh hoặc nghỉ nếu cơ thể báo hiệu cần dừng.";
            case "WALK_10_MINUTES" -> "1. Chọn thời điểm và tuyến đường an toàn, dễ đi.\n"
                    + "2. Đi với nhịp thoải mái trong khoảng mười phút nếu phù hợp.\n"
                    + "3. Dừng hoặc giảm nhịp nếu thấy đau, chóng mặt hay khó chịu.";
            case "TRACK_DAILY_STEPS" -> "1. Dùng thiết bị bạn thường mang theo để ghi nhận số bước.\n"
                    + "2. Cuối ngày xem con số như thông tin tham khảo, không phải điểm số.\n"
                    + "3. Chú ý xu hướng theo thời gian thay vì so sánh với người khác.";
            case "GRADUAL_WALK_INCREASE" -> "1. So sánh thời gian đi bộ hiện tại với mức bạn thấy dễ chịu.\n"
                    + "2. Nếu phù hợp, tăng một chút thời gian hoặc thêm một buổi ngắn.\n"
                    + "3. Giữ nguyên hoặc giảm lại nếu cơ thể cần thêm thời gian thích nghi.";
            case "REVIEW_WALKING_PROGRESS" -> "1. Xem lại những buổi đi bộ đã ghi nhận trong tuần.\n"
                    + "2. Chú ý điều gì thuận tiện và điều gì gây khó khăn.\n"
                    + "3. Chọn mục tiêu thực tế cho tuần kế tiếp.";
            default -> "1. Chọn thời điểm và nơi bạn cảm thấy phù hợp.\n"
                    + "2. Thực hành “" + section + "” theo nhịp của riêng bạn.\n"
                    + "3. Dừng lại nếu thấy không thoải mái. " + note;
        };
    }
}
