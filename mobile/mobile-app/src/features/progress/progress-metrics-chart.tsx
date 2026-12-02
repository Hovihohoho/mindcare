import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { optionFromScore } from '@/features/emotion/emotion.constants';
import { colors, fonts, radius, spacing, type } from '@/theme/tokens';
import { displayDate, formatNumber, metricDomain, metricLabels, metricUnits, stressText, toggleMetric, type DailyProgress, type MetricKey } from './progress-data';

const metricColors: Record<MetricKey, string> = { emotion: colors.brand, steps: colors.emotionNeutral, sleep: colors.inkSoft, exercise: colors.warning, stress: colors.danger };
const keys = Object.keys(metricLabels) as MetricKey[];
const HEIGHT = 180;
const PAD = 8;
export function metricText(key: MetricKey, value: number | null) {
  if (key === 'stress') return stressText(value);
  if (value === null) return 'Chưa có dữ liệu';
  if (key === 'emotion') return optionFromScore(value)?.label ?? 'Chưa xác định';
  return `${formatNumber(value)} ${metricUnits[key]}`;
}

export function ProgressMetricsChart({ rows }: { rows: DailyProgress[] }) {
  const [selected, setSelected] = useState<MetricKey[]>(['emotion', 'stress']);
  const [days, setDays] = useState(7);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const plotRef = useRef<View>(null);
  const visible = rows.slice(-days);
  const series = selected.map((key) => ({ key, ...metricDomain(key, visible) }));
  const hasData = visible.some((row) => selected.some((key) => row[key] !== null));
  const activeRow = active === null ? null : visible[active];
  const x = (index: number) => PAD + index / Math.max(1, visible.length - 1) * Math.max(0, width - PAD * 2);
  const y = (value: number, min: number, max: number) => PAD + (1 - (value - min) / (max - min)) * (HEIGHT - PAD * 2);
  const tooltipWidth = Math.min(250, width);
  const tooltipLeft = active === null ? 0 : Math.max(0, Math.min(width - tooltipWidth, x(active) - tooltipWidth / 2));
  const selectDay = (location: number) => setActive(Math.max(0, Math.min(visible.length - 1, Math.round((location - PAD) / Math.max(1, width - PAD * 2) * (visible.length - 1)))));
  const pressChart = (event: GestureResponderEvent) => {
    const { locationX, pageX } = event.nativeEvent;
    if (Number.isFinite(locationX)) selectDay(locationX);
    // React Native Web's click event supplies pageX rather than locationX.
    else if (Number.isFinite(pageX)) plotRef.current?.measureInWindow((left) => selectDay(pageX - left));
    else setActive(visible.length - 1);
  };

  return <View style={styles.section}>
    <View style={styles.heading}>
      <Text style={styles.eyebrow}>THEO DÕI THEO THỜI GIAN</Text>
      <Text accessibilityRole="header" style={styles.title}>Xu hướng của bạn</Text>
      <Text style={styles.description}>Chọn tối đa 2 chỉ số để xem cùng nhau.</Text>
    </View>
    <View accessibilityRole="tablist" style={styles.periods}>{[7, 14, 28].map((period) => <Pressable key={period} accessibilityRole="tab" accessibilityState={{ selected: days === period }} aria-selected={days === period} onPress={() => { setDays(period); setActive(null); }} style={({ pressed }) => [styles.period, days === period && styles.periodSelected, pressed && styles.pressed]}><Text style={[styles.periodText, days === period && styles.selectedText]}>{period} ngày</Text></Pressable>)}</View>
    <View style={styles.choices}>{keys.map((key) => {
      const checked = selected.includes(key), disabled = !checked && selected.length === 2;
      return <Pressable key={key} accessibilityRole="checkbox" accessibilityLabel={metricLabels[key]} accessibilityState={{ checked, disabled }} aria-checked={checked} disabled={disabled} onPress={() => { setSelected((current) => toggleMetric(current, key)); setActive(null); }} style={({ pressed }) => [styles.choice, checked && styles.choiceSelected, disabled && styles.disabled, pressed && styles.pressed]}>
        <View style={[styles.checkbox, { borderColor: checked ? metricColors[key] : colors.muted, backgroundColor: checked ? metricColors[key] : colors.transparent }]}><Text style={styles.check}>{checked ? '✓' : ''}</Text></View>
        <Text style={styles.choiceLabel}>{metricLabels[key]}</Text>
      </Pressable>;
    })}</View>
    <View style={styles.selectionRow}><Text style={styles.small}>Đã chọn {selected.length}/2</Text><Pressable accessibilityRole="button" disabled={!selected.length} onPress={() => { setSelected([]); setActive(null); }} style={({ pressed }) => [styles.clear, !selected.length && styles.disabled, pressed && styles.pressed]}><Text style={styles.link}>Bỏ chọn</Text></Pressable></View>
    {!selected.length || !hasData ? <View style={styles.empty}><Text style={styles.emptyTitle}>{!selected.length ? 'Bạn muốn theo dõi chỉ số nào?' : 'Chưa có dữ liệu trong khoảng này'}</Text><Text style={styles.description}>{!selected.length ? 'Tích chọn 1 hoặc 2 chỉ số ở trên.' : 'Thử chọn khoảng ngày khác hoặc đồng bộ dữ liệu sức khỏe.'}</Text></View> : <>
      <Text style={styles.axisCaption}>{selected.length === 2 ? 'Vị trí trong thang riêng của từng chỉ số (%)' : `${metricLabels[selected[0]]} (${metricUnits[selected[0]]})`}</Text>
      <View style={styles.chartRow}>
        <View style={styles.axis}>{[1, .75, .5, .25, 0].map((fraction) => <Text key={fraction} style={[styles.tick, { top: PAD + (1 - fraction) * (HEIGHT - 2 * PAD) - 8 }]}>{selected.length === 2 ? fraction * 100 : formatNumber(series[0].min + fraction * (series[0].max - series[0].min))}</Text>)}</View>
        <View style={styles.plotContainer} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          <Pressable ref={plotRef} testID="progress-chart-plot" accessibilityRole="adjustable" accessibilityLabel={activeRow ? `${displayDate(activeRow.date, true)}. ${selected.map((key) => `${metricLabels[key]}: ${metricText(key, activeRow[key])}`).join('. ')}` : 'Biểu đồ xu hướng. Chạm để xem thông tin một ngày.'} accessibilityActions={[{ name: 'increment', label: 'Ngày tiếp theo' }, { name: 'decrement', label: 'Ngày trước' }]} onAccessibilityAction={(event) => setActive((current) => Math.max(0, Math.min(visible.length - 1, (current ?? visible.length - 1) + (event.nativeEvent.actionName === 'increment' ? 1 : -1))))} onPress={pressChart} style={styles.plot}>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {[0, .25, .5, .75, 1].map((fraction) => <View key={fraction} style={[styles.grid, { top: PAD + fraction * (HEIGHT - PAD * 2) }]} />)}
              {width > 0 && series.map(({ key, min, max }) => <View key={key} style={StyleSheet.absoluteFill}>
                {visible.map((row, index) => {
                  const value = row[key]; if (value === null) return null;
                  const cx = x(index), cy = y(value, min, max), next = visible[index + 1]?.[key];
                  const nx = x(index + 1), ny = next == null ? cy : y(next, min, max);
                  const length = Math.hypot(nx - cx, ny - cy);
                  return <View key={row.date} style={StyleSheet.absoluteFill}>
                    {next != null && <View style={[styles.line, { backgroundColor: metricColors[key], left: (cx + nx - length) / 2, top: (cy + ny) / 2 - 1.25, width: length, transform: [{ rotate: `${Math.atan2(ny - cy, nx - cx)}rad` }] }]} />}
                    <View style={[styles.dot, { backgroundColor: metricColors[key], left: cx - 3, top: cy - 3 }]} />
                  </View>;
                })}
              </View>)}
              {active !== null && <View style={[styles.cursor, { left: x(active) }]} />}
            </View>
          </Pressable>
          {activeRow && <View testID="progress-chart-tooltip" style={[styles.tooltip, { width: tooltipWidth, left: tooltipLeft }]} accessibilityLiveRegion="polite">
            <View style={styles.tooltipHeading}><Text style={styles.tooltipDate}>{displayDate(activeRow.date, true)}</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng thông tin ngày" onPress={() => setActive(null)} style={styles.close}><Text style={styles.closeText}>×</Text></Pressable></View>
            {selected.map((key) => <View key={key} style={styles.tooltipItem}><View style={[styles.swatch, { backgroundColor: metricColors[key] }]} /><View style={styles.tooltipCopy}><Text style={styles.small}>{metricLabels[key]}</Text><Text style={styles.tooltipValue}>{metricText(key, activeRow[key])}</Text></View></View>)}
          </View>}
        </View>
      </View>
      <View style={styles.dates}>{[0, Math.floor((visible.length - 1) / 2), visible.length - 1].map((index) => <Text key={index} style={styles.small}>{displayDate(visible[index].date)}</Text>)}</View>
      <Text style={styles.hint}>Chạm vào biểu đồ để xem thông tin từng ngày.</Text>
      {selected.length === 2 && <View style={styles.scales}>{series.map(({ key, min, max }) => <Text key={key} style={styles.small}>{metricLabels[key]}: {formatNumber(min)}–{formatNumber(max)} {metricUnits[key]}</Text>)}<Text style={styles.small}>Hai đường dùng thang riêng, không so sánh trực tiếp độ cao.</Text></View>}
    </>}
    <Text style={styles.note}>Ngày chưa có dữ liệu được để trống. Ước lượng AI chỉ hỗ trợ theo dõi, không phải chẩn đoán.</Text>
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm }, heading: { gap: 4 }, eyebrow: { color: colors.brand, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: .6 },
  title: { color: colors.ink, fontFamily: fonts.semibold, fontSize: type.section, lineHeight: 28 }, description: { color: colors.muted, fontFamily: fonts.regular, fontSize: type.label, lineHeight: 20 },
  periods: { flexDirection: 'row', backgroundColor: colors.surfaceMuted, borderRadius: radius.input, padding: 4 }, period: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm }, periodSelected: { backgroundColor: colors.surface }, periodText: { color: colors.muted, fontFamily: fonts.medium, fontSize: type.label }, selectedText: { color: colors.brandDark, fontFamily: fonts.semibold },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, choice: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderColor: colors.line, borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: 10, backgroundColor: colors.surface }, choiceSelected: { borderColor: colors.lineStrong, backgroundColor: colors.surfaceMuted }, choiceLabel: { fontFamily: fonts.medium, fontSize: type.caption, color: colors.ink }, checkbox: { borderWidth: 1.5, width: 18, height: 18, borderRadius: 4, justifyContent: 'center', alignItems: 'center' }, check: { color: colors.accentInk, fontSize: 12, lineHeight: 15, fontFamily: fonts.bold }, disabled: { opacity: .45 }, pressed: { opacity: .7 },
  selectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: -8 }, clear: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }, link: { color: colors.brandDark, fontFamily: fonts.medium, fontSize: type.caption }, small: { fontFamily: fonts.regular, fontSize: type.caption, color: colors.muted, lineHeight: 18 },
  axisCaption: { color: colors.muted, fontFamily: fonts.regular, fontSize: 11 }, chartRow: { flexDirection: 'row' }, axis: { width: 43, height: HEIGHT }, tick: { position: 'absolute', right: 6, color: colors.muted, fontFamily: fonts.regular, fontSize: 10, lineHeight: 16 }, plotContainer: { flex: 1, minWidth: 0, zIndex: 1 }, plot: { height: HEIGHT }, grid: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.line }, line: { position: 'absolute', height: 2.5, borderRadius: radius.pill }, dot: { position: 'absolute', height: 6, width: 6, borderRadius: radius.pill }, cursor: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: colors.tertiary },
  dates: { marginLeft: 43, flexDirection: 'row', justifyContent: 'space-between' }, hint: { fontSize: type.caption, color: colors.brandDark, fontFamily: fonts.medium, lineHeight: 18 }, scales: { gap: 3, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line }, note: { color: colors.muted, fontFamily: fonts.regular, fontSize: 11, lineHeight: 17 },
  tooltip: { position: 'absolute', top: 4, zIndex: 2, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radius.card, paddingHorizontal: 12, paddingBottom: 12 }, tooltipHeading: { flexDirection: 'row', alignItems: 'center' }, tooltipDate: { flex: 1, color: colors.ink, fontFamily: fonts.semibold, fontSize: type.caption, lineHeight: 18 }, close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -8 }, closeText: { color: colors.muted, fontSize: 24 }, tooltipItem: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 5 }, swatch: { height: 3, width: 16, borderRadius: 2 }, tooltipCopy: { flex: 1 }, tooltipValue: { color: colors.ink, fontFamily: fonts.semibold, fontSize: type.label, lineHeight: 19 },
  empty: { minHeight: HEIGHT, justifyContent: 'center', padding: spacing.md, backgroundColor: colors.surfaceMuted, borderRadius: radius.card, gap: 8 }, emptyTitle: { fontFamily: fonts.semibold, fontSize: type.body, color: colors.ink, lineHeight: 22 },
});
