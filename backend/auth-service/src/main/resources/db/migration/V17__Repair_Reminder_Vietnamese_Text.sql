-- Repair only known corrupted scheduler templates; preserve all notification metadata.
UPDATE auth_schema.notifications AS n
SET title = fixes.corrected
FROM (VALUES
    ('SELF_CARE', 'M?t ho?t ??ng nh? cho ch?nh m?nh', 'Một hoạt động nhỏ cho chính mình'),
    ('DAILY_CHECK_IN', 'M?t ph?t cho c?m x?c h?m nay', 'Một phút cho cảm xúc hôm nay'),
    ('STRESS_THREE_DAY', 'M?t l?i h?i th?m cho h?m nay', 'Một lời hỏi thăm cho hôm nay'),
    ('STRESS_WEEKLY_SUMMARY', 'T?ng k?t stress tu?n qua', 'Tổng kết stress tuần qua')
) AS fixes(type, corrupted, corrected)
WHERE n.type = fixes.type AND n.title = fixes.corrupted;

UPDATE auth_schema.notifications AS n
SET message = fixes.corrected
FROM (VALUES
    ('SELF_CARE',
     'K? ho?ch t? ch?m s?c c?a b?n v?n ?ang ch?. Kh?ng sao n?u h?m nay b?n ch? l?m m?t b??c nh?.',
     'Kế hoạch tự chăm sóc của bạn vẫn đang chờ. Không sao nếu hôm nay bạn chỉ làm một bước nhỏ.'),
    ('DAILY_CHECK_IN',
     'B?n ?ang c?m th?y th? n?o? H?y ghi nh?n khi b?n th?y ph? h?p.',
     'Bạn đang cảm thấy thế nào? Hãy ghi nhận khi bạn thấy phù hợp.'),
    ('STRESS_THREE_DAY',
     'Ba ng?y d? li?u g?n ??y c? t?n hi?u c?n ???c quan t?m. H?m nay b?n c?m th?y th? n?o?',
     'Ba ngày dữ liệu gần đây có tín hiệu cần được quan tâm. Hôm nay bạn cảm thấy thế nào?')
) AS fixes(type, corrupted, corrected)
WHERE n.type = fixes.type AND n.message = fixes.corrupted;

-- Keep the original weekly counts instead of recalculating historical data.
WITH weekly AS (
    SELECT id, regexp_match(message,
        $pattern$^Tu\?n qua c\? d\? li\?u trong ([0-9]+) ng\?y, ([0-9]+) ng\?y c\? t\?n hi\?u stress cao\. H\?y xem l\?i c\?m nh\?n c\?a b\?n\.$pattern$) AS counts
    FROM auth_schema.notifications
    WHERE type = 'STRESS_WEEKLY_SUMMARY'
)
UPDATE auth_schema.notifications AS n
SET message = 'Tuần qua có dữ liệu trong ' || weekly.counts[1]
    || ' ngày, ' || weekly.counts[2]
    || ' ngày có tín hiệu stress cao. Hãy xem lại cảm nhận của bạn.'
FROM weekly
WHERE n.id = weekly.id AND weekly.counts IS NOT NULL;
