//
//  UNTILWidgets.swift
//  UNTILWidgets
//

import SwiftUI
import WidgetKit
import AppIntents
import ActivityKit

// MARK: - Widget Cache Model (mirrors dataContract.WidgetCache)
struct WidgetCache: Codable {
    let dayProgress: Double
    let dayPercentDone: Int
    let dayPercentLeft: Int
    let dayHoursPassed: Double
    let dayHoursLeft: Double
    let dayPassedMinutes: Int?
    let dayRemainingMinutes: Int?
    /// Start of current day (Unix ms). Used with current time for h/m readout.
    let startOfDay: Int64?
    /// End of current day (Unix ms).
    let endOfDay: Int64?
    let monthProgress: Double
    let monthIndex: Int?
    let monthDaysPassed: Int
    let monthDaysLeft: Int
    let monthPercent: Int
    let yearProgress: Double
    let yearDaysPassed: Int
    let yearDaysLeft: Int
    let yearPercent: Int
    /// Life progress 0–1. Present only when birth date is set.
    let lifeProgress: Double?
    /// Remaining days until death age.
    let remainingDaysLife: Int?
    /// Life percent 0–100.
    let lifePercent: Int?
    /// ISO birth date for watch Life sync.
    let birthDate: String?
    /// Expected lifespan years for watch Life sync.
    let deathAge: Int?
    /// Hex accent for percent/current markers (e.g. #E87C20). Optional.
    let accentColor: String?
    let presenceStreakCount: Int
    /// Last 7 days noticed flags, oldest to newest.
    let presenceStreakDots: [Bool]
    let updatedAt: Int64

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        dayProgress = try c.decode(Double.self, forKey: .dayProgress)
        dayPercentDone = try c.decode(Int.self, forKey: .dayPercentDone)
        dayPercentLeft = try c.decode(Int.self, forKey: .dayPercentLeft)
        dayHoursPassed = try c.decode(Double.self, forKey: .dayHoursPassed)
        dayHoursLeft = try c.decode(Double.self, forKey: .dayHoursLeft)
        dayPassedMinutes = try c.decodeIfPresent(Int.self, forKey: .dayPassedMinutes)
        dayRemainingMinutes = try c.decodeIfPresent(Int.self, forKey: .dayRemainingMinutes)
        startOfDay = try c.decodeIfPresent(Int64.self, forKey: .startOfDay)
        endOfDay = try c.decodeIfPresent(Int64.self, forKey: .endOfDay)
        monthProgress = try c.decode(Double.self, forKey: .monthProgress)
        monthIndex = try c.decodeIfPresent(Int.self, forKey: .monthIndex)
        monthDaysPassed = try c.decode(Int.self, forKey: .monthDaysPassed)
        monthDaysLeft = try c.decode(Int.self, forKey: .monthDaysLeft)
        monthPercent = try c.decode(Int.self, forKey: .monthPercent)
        yearProgress = try c.decode(Double.self, forKey: .yearProgress)
        yearDaysPassed = try c.decode(Int.self, forKey: .yearDaysPassed)
        yearDaysLeft = try c.decode(Int.self, forKey: .yearDaysLeft)
        yearPercent = try c.decode(Int.self, forKey: .yearPercent)
        lifeProgress = try c.decodeIfPresent(Double.self, forKey: .lifeProgress)
        remainingDaysLife = try c.decodeIfPresent(Int.self, forKey: .remainingDaysLife)
        lifePercent = try c.decodeIfPresent(Int.self, forKey: .lifePercent)
        birthDate = try c.decodeIfPresent(String.self, forKey: .birthDate)
        deathAge = try c.decodeIfPresent(Int.self, forKey: .deathAge)
        accentColor = try c.decodeIfPresent(String.self, forKey: .accentColor)
        presenceStreakCount = max(0, try c.decodeIfPresent(Int.self, forKey: .presenceStreakCount) ?? 0)
        let decodedDots = try c.decodeIfPresent([Bool].self, forKey: .presenceStreakDots) ?? []
        presenceStreakDots = Array(
            (decodedDots + Array(repeating: false, count: 7)).prefix(7)
        )
        updatedAt = try c.decode(Int64.self, forKey: .updatedAt)
    }

    init(
        dayProgress: Double,
        dayPercentDone: Int,
        dayPercentLeft: Int,
        dayHoursPassed: Double,
        dayHoursLeft: Double,
        dayPassedMinutes: Int?,
        dayRemainingMinutes: Int?,
        startOfDay: Int64?,
        endOfDay: Int64?,
        monthProgress: Double,
        monthIndex: Int?,
        monthDaysPassed: Int,
        monthDaysLeft: Int,
        monthPercent: Int,
        yearProgress: Double,
        yearDaysPassed: Int,
        yearDaysLeft: Int,
        yearPercent: Int,
        lifeProgress: Double?,
        remainingDaysLife: Int?,
        lifePercent: Int?,
        birthDate: String? = nil,
        deathAge: Int? = nil,
        accentColor: String? = nil,
        presenceStreakCount: Int = 0,
        presenceStreakDots: [Bool] = Array(repeating: false, count: 7),
        updatedAt: Int64
    ) {
        self.dayProgress = dayProgress
        self.dayPercentDone = dayPercentDone
        self.dayPercentLeft = dayPercentLeft
        self.dayHoursPassed = dayHoursPassed
        self.dayHoursLeft = dayHoursLeft
        self.dayPassedMinutes = dayPassedMinutes
        self.dayRemainingMinutes = dayRemainingMinutes
        self.startOfDay = startOfDay
        self.endOfDay = endOfDay
        self.monthProgress = monthProgress
        self.monthIndex = monthIndex
        self.monthDaysPassed = monthDaysPassed
        self.monthDaysLeft = monthDaysLeft
        self.monthPercent = monthPercent
        self.yearProgress = yearProgress
        self.yearDaysPassed = yearDaysPassed
        self.yearDaysLeft = yearDaysLeft
        self.yearPercent = yearPercent
        self.lifeProgress = lifeProgress
        self.remainingDaysLife = remainingDaysLife
        self.lifePercent = lifePercent
        self.birthDate = birthDate
        self.deathAge = deathAge
        self.accentColor = accentColor
        self.presenceStreakCount = presenceStreakCount
        self.presenceStreakDots = Array(
            (presenceStreakDots + Array(repeating: false, count: 7)).prefix(7)
        )
        self.updatedAt = updatedAt
    }

    /// Recompute day from wall clock; refresh month/year when app has not synced today.
    func freshForDisplay(at now: Date = Date()) -> WidgetCache {
        let cal = Calendar.current
        let startOfToday = cal.startOfDay(for: now)
        var endComps = cal.dateComponents([.year, .month, .day], from: now)
        endComps.hour = 23
        endComps.minute = 59
        endComps.second = 59
        endComps.nanosecond = 999_000_000
        let endOfToday = cal.date(from: endComps) ?? now
        let startMs = Int64(startOfToday.timeIntervalSince1970 * 1000)
        let endMs = Int64(endOfToday.timeIntervalSince1970 * 1000)
        let nowMs = now.timeIntervalSince1970 * 1000
        let totalMs = max(1.0, Double(endMs - startMs))
        let elapsedMs = min(max(0, nowMs - Double(startMs)), totalMs)
        let remainingMs = max(0, Double(endMs) - nowMs)
        let progress = min(1, max(0, elapsedMs / totalMs))
        let totalMinutesInDay = 24 * 60
        let passedMinutes = Int(progress * Double(totalMinutesInDay))
        let remainingMinutes = max(0, totalMinutesInDay - passedMinutes)
        let dayHoursPassed = (progress * 24 * 10).rounded() / 10
        let dayHoursLeft = (remainingMs / (60 * 60 * 1000) * 10).rounded() / 10

        var monthProgress = self.monthProgress
        var monthIndex = self.monthIndex
        var monthDaysPassed = self.monthDaysPassed
        var monthDaysLeft = self.monthDaysLeft
        var monthPercent = self.monthPercent
        var yearProgress = self.yearProgress
        var yearDaysPassed = self.yearDaysPassed
        var yearDaysLeft = self.yearDaysLeft
        var yearPercent = self.yearPercent

        if updatedAt < startMs {
            let dayOfMonth = cal.component(.day, from: now)
            let daysInMonth = cal.range(of: .day, in: .month, for: now)?.count ?? 31
            let monthLeft = daysInMonth - dayOfMonth
            monthProgress = daysInMonth > 0 ? Double(dayOfMonth) / Double(daysInMonth) : 0
            monthIndex = cal.component(.month, from: now)
            monthDaysPassed = dayOfMonth
            monthDaysLeft = monthLeft
            monthPercent = Int((monthProgress * 100).rounded()).clamped(to: 0...100)
            let dayOfYear = cal.ordinality(of: .day, in: .year, for: now) ?? 1
            let daysInYear = cal.range(of: .day, in: .year, for: now)?.count ?? 365
            let yearLeft = daysInYear - dayOfYear
            yearProgress = daysInYear > 0 ? Double(dayOfYear) / Double(daysInYear) : 0
            yearDaysPassed = dayOfYear
            yearDaysLeft = yearLeft
            yearPercent = Int((yearProgress * 100).rounded()).clamped(to: 0...100)
        }

        return WidgetCache(
            dayProgress: progress,
            dayPercentDone: Int((progress * 100).rounded()).clamped(to: 0...100),
            dayPercentLeft: Int(((1 - progress) * 100).rounded()).clamped(to: 0...100),
            dayHoursPassed: dayHoursPassed,
            dayHoursLeft: dayHoursLeft,
            dayPassedMinutes: passedMinutes,
            dayRemainingMinutes: remainingMinutes,
            startOfDay: startMs,
            endOfDay: endMs,
            monthProgress: monthProgress,
            monthIndex: monthIndex,
            monthDaysPassed: monthDaysPassed,
            monthDaysLeft: monthDaysLeft,
            monthPercent: monthPercent,
            yearProgress: yearProgress,
            yearDaysPassed: yearDaysPassed,
            yearDaysLeft: yearDaysLeft,
            yearPercent: yearPercent,
            lifeProgress: lifeProgress,
            remainingDaysLife: remainingDaysLife,
            lifePercent: lifePercent,
            birthDate: birthDate,
            deathAge: deathAge,
            accentColor: accentColor,
            presenceStreakCount: presenceStreakCount,
            presenceStreakDots: presenceStreakDots,
            updatedAt: updatedAt
        )
    }
}

// MARK: - Gallery sample data
/// Believable numbers for the widget picker. Without these the gallery shows the empty
/// "Open UNTIL" state, which does not sell the widget. Only used when `context.isPreview`
/// is true (and as the redacted placeholder), never for a widget on the home screen.
private extension WidgetCache {
    static func gallerySample(at now: Date = Date()) -> WidgetCache {
        let cal = Calendar.current
        let start = cal.startOfDay(for: now)
        let end = cal.date(byAdding: .day, value: 1, to: start) ?? now
        let month = cal.component(.month, from: now) - 1
        return WidgetCache(
            dayProgress: 0.46,
            dayPercentDone: 46,
            dayPercentLeft: 54,
            dayHoursPassed: 11.0,
            dayHoursLeft: 13.0,
            dayPassedMinutes: 660,
            dayRemainingMinutes: 780,
            startOfDay: Int64(start.timeIntervalSince1970 * 1000),
            endOfDay: Int64(end.timeIntervalSince1970 * 1000),
            monthProgress: 0.48,
            monthIndex: month,
            monthDaysPassed: 15,
            monthDaysLeft: 16,
            monthPercent: 48,
            yearProgress: 0.62,
            yearDaysPassed: 226,
            yearDaysLeft: 139,
            yearPercent: 62,
            lifeProgress: 0.34,
            remainingDaysLife: 19_300,
            lifePercent: 34,
            presenceStreakCount: 6,
            presenceStreakDots: [true, true, true, true, true, true, false],
            updatedAt: Int64(now.timeIntervalSince1970 * 1000)
        )
    }
}

/// A date 24 days out (YYYY-MM-DD) for the countdown widget sample.
private let galleryCountdownDate: String = {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.dateFormat = "yyyy-MM-dd"
    return f.string(from: Calendar.current.date(byAdding: .day, value: 24, to: Date()) ?? Date())
}()

// MARK: - Design Tokens
private enum Design {
    private static let defaultAccent = Color(red: 0xE8/255, green: 0x7C/255, blue: 0x20/255) // #E87C20 Ember
    private static var resolvedAccent: Color = defaultAccent

    static let background = Color(red: 0x0E/255, green: 0x0E/255, blue: 0x10/255)
    /// Passed / consumed — muted, not alarm red
    static let passed = Color(red: 0x8E/255, green: 0x8E/255, blue: 0x93/255)
    /// Remaining — bright readable white
    static let left = Color(red: 0xED/255, green: 0xED/255, blue: 0xED/255)
    static var percent: Color { resolvedAccent }
    static var progressOrange: Color { resolvedAccent }
    static let passedDot = Color(red: 0xBB/255, green: 0x86/255, blue: 0xFC/255)   // #BB86FC purple
    static var currentDot: Color { resolvedAccent }
    static let remainingDot = Color(red: 0x4A/255, green: 0x4A/255, blue: 0x4E/255)
    static let grayLabel = Color(red: 0x8A/255, green: 0x8A/255, blue: 0x8E/255)
    static let lightText = Color(red: 0xF2/255, green: 0xF2/255, blue: 0xF2/255)
    static let progressBg = Color(red: 0x3A/255, green: 0x34/255, blue: 0x2F/255)
    static let border = Color.white.opacity(0.20)
    static let labelSize: CGFloat = 12
    static let valueSize: CGFloat = 16
    static let bigPercentSize: CGFloat = 30
    static let smallLabelSize: CGFloat = 11
    static let contentPadding: CGFloat = 14
    static let stackSpacing: CGFloat = 8
    static let barHeight: CGFloat = 4

    static func applyAccent(from cache: WidgetCache?) {
        if let hex = cache?.accentColor, let color = Color(untilHex: hex) {
            resolvedAccent = color
        } else {
            resolvedAccent = defaultAccent
        }
    }
}

private extension Color {
    init?(untilHex hex: String) {
        var cleaned = hex.trimmingCharacters(in: .whitespacesAndNewlines)
        if cleaned.hasPrefix("#") { cleaned.removeFirst() }
        guard cleaned.count == 6, let value = UInt32(cleaned, radix: 16) else { return nil }
        let r = Double((value >> 16) & 0xFF) / 255
        let g = Double((value >> 8) & 0xFF) / 255
        let b = Double(value & 0xFF) / 255
        self = Color(red: r, green: g, blue: b)
    }
}

// MARK: - Shared widget type styles
// One visual, one hero number, at most one line of new context per widget.
// Never show the same fact twice (percent + passed + left + bar).

private struct WidgetOverline: View {
    let text: String

    var body: some View {
        Text(text.uppercased())
            .font(.system(size: 10, weight: .bold))
            .tracking(1.2)
            .foregroundColor(Design.grayLabel)
            .lineLimit(1)
    }
}

/// Big number with an optional small unit beside it: "30 days left".
private struct WidgetHero: View {
    let value: String
    var unit: String? = nil
    var size: CGFloat = 40
    var color: Color = Design.left

    var body: some View {
        HStack(alignment: .lastTextBaseline, spacing: 5) {
            Text(value)
                .font(.system(size: size, weight: .bold, design: .rounded))
                .monospacedDigit()
                .foregroundColor(color)
                .lineLimit(1)
                .minimumScaleFactor(0.5)
            if let unit {
                Text(unit)
                    .font(.system(size: max(12, size * 0.34), weight: .semibold, design: .rounded))
                    .foregroundColor(Design.grayLabel)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
            }
        }
    }
}

private func widgetCaption(_ text: String) -> some View {
    Text(text)
        .font(.system(size: 12, weight: .medium))
        .foregroundColor(Design.grayLabel)
        .lineLimit(1)
}

/// "THU · 1 OCT"
private func widgetDateOverline(_ now: Date) -> String {
    let f = DateFormatter()
    f.locale = Locale.current
    f.setLocalizedDateFormatFromTemplate("EEE d MMM")
    return f.string(from: now)
}

private func widgetMonthName(_ now: Date = Date()) -> String {
    let cal = Calendar.current
    let i = max(0, min(11, cal.component(.month, from: now) - 1))
    return cal.monthSymbols[i]
}

private func daysText(_ n: Int) -> String {
    n == 1 ? "1 day left" : "\(n) days left"
}

/// Days of the month laid out like a calendar (7 columns, weekday aligned).
/// Past days are muted, today is the accent, days ahead are faint.
private struct MonthDaysGridView: View {
    let daysInMonth: Int
    /// 1-based number of today.
    let today: Int
    /// Empty cells before day 1 so the weekdays line up with the locale's first weekday.
    let leadingBlanks: Int

    var body: some View {
        GeometryReader { geo in
            let cols = 7
            let rows = max(1, Int(ceil(Double(leadingBlanks + daysInMonth) / Double(cols))))
            let gap: CGFloat = 5
            let cell = max(
                3,
                min(
                    (geo.size.width - gap * CGFloat(cols - 1)) / CGFloat(cols),
                    (geo.size.height - gap * CGFloat(rows - 1)) / CGFloat(rows)
                )
            )
            VStack(spacing: gap) {
                ForEach(0..<rows, id: \.self) { r in
                    HStack(spacing: gap) {
                        ForEach(0..<cols, id: \.self) { c in
                            dot(day: r * cols + c - leadingBlanks + 1, size: cell)
                        }
                    }
                }
            }
            .frame(width: geo.size.width, height: geo.size.height)
        }
    }

    @ViewBuilder
    private func dot(day: Int, size: CGFloat) -> some View {
        if day < 1 || day > daysInMonth {
            Color.clear.frame(width: size, height: size)
        } else if day < today {
            Circle().fill(Design.passedDot.opacity(0.6)).frame(width: size, height: size)
        } else if day == today {
            Circle().fill(Design.currentDot).frame(width: size, height: size)
        } else {
            Circle().fill(Design.remainingDot).frame(width: size, height: size)
        }
    }
}

/// Number of blank cells before the 1st so a month lines up under weekday headers.
private func monthLeadingBlanks(for date: Date) -> Int {
    let cal = Calendar.current
    guard let first = cal.date(from: cal.dateComponents([.year, .month], from: date)) else { return 0 }
    let weekday = cal.component(.weekday, from: first) // 1 = Sunday
    return (weekday - cal.firstWeekday + 7) % 7
}

// MARK: - Ember, the mascot
// The same art and the same pose rules as the app (src/shared/ui/emberPose.ts). The pictures in
// Assets.xcassets are written by scripts/ember/build_mascot_assets.py. A widget cannot animate, so
// Ember shows the pose for this part of the day.
private enum EmberMood {
    case dawn, open, mid, late, dusk

    static func from(progress: Double) -> EmberMood {
        let p = min(1, max(0, progress))
        if p < 0.15 { return .dawn }
        if p < 0.4 { return .open }
        if p < 0.65 { return .mid }
        if p < 0.85 { return .late }
        return .dusk
    }

    /// The colour of the light around Ember. The flame itself stays orange.
    var glow: Color {
        switch self {
        case .dawn: return Color(red: 0xF5/255, green: 0x9E/255, blue: 0x0B/255)
        case .open: return Color(red: 0xFB/255, green: 0x71/255, blue: 0x85/255)
        case .mid: return Design.currentDot
        case .late: return Color(red: 0x8B/255, green: 0x5C/255, blue: 0xF6/255)
        case .dusk: return Color(red: 0x63/255, green: 0x66/255, blue: 0xF1/255)
        }
    }

    static func imageName(progress: Double) -> String {
        let p = min(1, max(0, progress))
        if p >= 0.93 { return "EmberSleepy" }
        if p < 0.15 { return "EmberWave" }
        if p < 0.4 { return "EmberHappy" }
        if p < 0.65 { return "EmberIdle" }
        if p < 0.85 { return "EmberProud" }
        return "EmberCalm"
    }
}

/// A holiday look's dates as the app sends them (src/shared/ui/seasonWindows.ts):
/// MMDD numbers for every year, YYYYMMDD numbers for those dates only.
private struct SeasonWindow: Decodable {
    let look: String
    let from: Int
    let to: Int
}

// Holiday looks, on the same dates as the app (src/shared/ui/season.ts).
private enum EmberSeason {
    case christmas, newYear

    static func from(_ date: Date) -> EmberSeason? {
        let parts = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: date)
        let month = parts.month ?? 0
        let day = parts.day ?? 0
        if let windows = remoteWindows() {
            return remote(windows, monthDay: month * 100 + day, year: parts.year ?? 0)
        }
        if month == 12 && day >= 15 && day <= 25 { return .christmas }
        if (month == 12 && day >= 26) || (month == 1 && day <= 10) { return .newYear }
        return nil
    }

    private static func remoteWindows() -> [SeasonWindow]? {
        guard let data = WidgetCacheReader.loadSeasonWindowsJSON()?.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode([SeasonWindow].self, from: data)
    }

    /// The first window that holds the day wins; an empty list means no holiday look.
    private static func remote(_ windows: [SeasonWindow], monthDay: Int, year: Int) -> EmberSeason? {
        let match = windows.first { window in
            let day = window.from > 1231 ? year * 10000 + monthDay : monthDay
            if window.from <= window.to { return day >= window.from && day <= window.to }
            return day >= window.from || day <= window.to
        }
        switch match?.look {
        case "christmas": return .christmas
        case "newyear": return .newYear
        default: return nil
        }
    }

    var hat: String { self == .christmas ? "EmberHatChristmas" : "EmberHatNewyear" }

    var glow: Color {
        switch self {
        case .christmas: return Color(red: 0x4F/255, green: 0xA3/255, blue: 0xD9/255)
        case .newYear: return Color(red: 0x9A/255, green: 0x6B/255, blue: 0xE8/255)
        }
    }
}

/// The date of the timeline entry being drawn. Widgets are drawn ahead of time, so "now" would be wrong.
private struct EmberDateKey: EnvironmentKey {
    static let defaultValue: Date? = nil
}

private extension EnvironmentValues {
    var emberDate: Date? {
        get { self[EmberDateKey.self] }
        set { self[EmberDateKey.self] = newValue }
    }
}

private struct EmberGlyph: View {
    var progress: Double = 0.35
    var size: CGFloat = 40

    @Environment(\.emberDate) private var entryDate

    private var season: EmberSeason? { EmberSeason.from(entryDate ?? Date()) }
    private var glow: Color { season?.glow ?? EmberMood.from(progress: progress).glow }

    var body: some View {
        ZStack {
            Circle()
                .fill(
                    RadialGradient(
                        colors: [glow.opacity(0.5), glow.opacity(0)],
                        center: .center,
                        startRadius: size * 0.2,
                        endRadius: size * 0.6
                    )
                )
            picture(EmberMood.imageName(progress: progress))
            if let season {
                picture(season.hat)
            }
        }
        .frame(width: size * 1.2, height: size * 1.2)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Ember companion")
    }

    /// A tinted or clear Home Screen would paint the picture as one flat shape, so ask for full colour.
    @ViewBuilder private func picture(_ name: String) -> some View {
        let image = Image(name).resizable()
        if #available(iOS 18.0, *) {
            image.widgetAccentedRenderingMode(.fullColor).scaledToFit()
        } else {
            image.scaledToFit()
        }
    }
}

private struct EmberEmptyStateView: View {
    var progress: Double = 0.35
    var message: String

    var body: some View {
        VStack(spacing: 10) {
            EmberGlyph(progress: progress, size: 44)
            Text(message)
                .font(.system(size: Design.labelSize))
                .foregroundColor(Design.grayLabel)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 12)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

private struct PremiumLockedWidgetView: View {
    var message: String

    var body: some View {
        VStack(spacing: 10) {
            EmberGlyph(progress: 0.28, size: 40)
            Text(message)
                .font(.system(size: Design.labelSize, weight: .semibold))
                .foregroundColor(Design.grayLabel)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 12)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

// MARK: - Widget Provider
/// Shared provider for widgets that don't need per-second or per-minute updates.
/// Used when a dedicated provider (Day, MonthYear, etc.) is more appropriate.
struct UNTILWidgetProvider: TimelineProvider {
    private func loadWidgetCache(at now: Date = Date()) -> WidgetCache? {
        guard let json = WidgetCacheReader.loadJSON() else { return nil }
        guard let data = json.data(using: .utf8) else { return nil }
        guard let cache = try? JSONDecoder().decode(WidgetCache.self, from: data) else { return nil }
        let fresh = cache.freshForDisplay(at: now)
        Design.applyAccent(from: fresh)
        return fresh
    }

    func placeholder(in context: Context) -> UNTILWidgetEntry {
        UNTILWidgetEntry(date: Date(), cache: .gallerySample())
    }

    func getSnapshot(in context: Context, completion: @escaping (UNTILWidgetEntry) -> Void) {
        let cache = loadWidgetCache()
        completion(UNTILWidgetEntry(date: Date(), cache: context.isPreview && cache == nil ? .gallerySample() : cache))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<UNTILWidgetEntry>) -> Void) {
        let cache = loadWidgetCache()
        let entry = UNTILWidgetEntry(date: Date(), cache: cache)
        let nextUpdate = Calendar.current.date(byAdding: .minute, value: 1, to: Date()) ?? Date()
        let timeline = Timeline(entries: [entry], policy: .after(nextUpdate))
        completion(timeline)
    }
}

/// Month and Year widgets: refresh at start of next day (midnight) since values change daily.
struct MonthYearWidgetProvider: TimelineProvider {
    private func loadWidgetCache(at now: Date = Date()) -> WidgetCache? {
        guard let json = WidgetCacheReader.loadJSON() else { return nil }
        guard let data = json.data(using: .utf8) else { return nil }
        guard let cache = try? JSONDecoder().decode(WidgetCache.self, from: data) else { return nil }
        let fresh = cache.freshForDisplay(at: now)
        Design.applyAccent(from: fresh)
        return fresh
    }

    func placeholder(in context: Context) -> UNTILWidgetEntry {
        UNTILWidgetEntry(date: Date(), cache: .gallerySample())
    }

    func getSnapshot(in context: Context, completion: @escaping (UNTILWidgetEntry) -> Void) {
        let cache = loadWidgetCache()
        completion(UNTILWidgetEntry(date: Date(), cache: context.isPreview && cache == nil ? .gallerySample() : cache))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<UNTILWidgetEntry>) -> Void) {
        let cache = loadWidgetCache()
        let entry = UNTILWidgetEntry(date: Date(), cache: cache)
        let cal = Calendar.current
        let startOfToday = cal.startOfDay(for: Date())
        let nextUpdate = cal.date(byAdding: .day, value: 1, to: startOfToday) ?? startOfToday
        completion(Timeline(entries: [entry], policy: .after(nextUpdate)))
    }
}

/// Day widget: minute-level timeline (h/m readout; no per-second refresh).
struct DayWidgetProvider: TimelineProvider {
    private static let entriesPerTimeline = 30

    private func loadWidgetCache(at now: Date = Date()) -> WidgetCache? {
        guard let json = WidgetCacheReader.loadJSON() else { return nil }
        guard let data = json.data(using: .utf8) else { return nil }
        guard let cache = try? JSONDecoder().decode(WidgetCache.self, from: data) else { return nil }
        let fresh = cache.freshForDisplay(at: now)
        Design.applyAccent(from: fresh)
        return fresh
    }

    func placeholder(in context: Context) -> UNTILWidgetEntry {
        UNTILWidgetEntry(date: Date(), cache: .gallerySample())
    }

    func getSnapshot(in context: Context, completion: @escaping (UNTILWidgetEntry) -> Void) {
        let cache = loadWidgetCache()
        completion(UNTILWidgetEntry(date: Date(), cache: context.isPreview && cache == nil ? .gallerySample() : cache))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<UNTILWidgetEntry>) -> Void) {
        let calendar = Calendar.current
        let now = Date()
        var entries: [UNTILWidgetEntry] = []
        for offset in 0..<Self.entriesPerTimeline {
            guard let date = calendar.date(byAdding: .minute, value: offset, to: now) else { continue }
            let cache = loadWidgetCache(at: date)
            entries.append(UNTILWidgetEntry(date: date, cache: cache))
        }
        let nextRefresh = calendar.date(byAdding: .minute, value: Self.entriesPerTimeline, to: now) ?? now
        let timeline = Timeline(entries: entries, policy: .after(nextRefresh))
        completion(timeline)
    }
}

struct UNTILWidgetEntry: TimelineEntry {
    let date: Date
    let cache: WidgetCache?
}

// MARK: - Daily Tasks Widget (day report: completed / total)
struct DailyTaskCategoryStats: Codable {
    let completed: Int
    let total: Int
}

struct DailyTaskWidgetPayload: Codable {
    let date: String
    let completed: Int
    let total: Int
    let pending: Int
    let byCategory: [String: DailyTaskCategoryStats]?
}

extension DailyTaskWidgetPayload {
    /// Gallery sample: a day with work in progress.
    static var gallerySample: DailyTaskWidgetPayload {
        DailyTaskWidgetPayload(
            date: "",
            completed: 3,
            total: 5,
            pending: 2,
            byCategory: [
                "work": DailyTaskCategoryStats(completed: 2, total: 3),
                "health": DailyTaskCategoryStats(completed: 1, total: 1),
                "learning": DailyTaskCategoryStats(completed: 0, total: 1),
            ]
        )
    }
}

struct DailyTasksWidgetEntry: TimelineEntry {
    let date: Date
    let payload: DailyTaskWidgetPayload?
    /// Used for .systemLarge: day progress section.
    let dayCache: WidgetCache?
}

struct DailyTasksWidgetProvider: TimelineProvider {
    private func loadPayload() -> DailyTaskWidgetPayload? {
        guard let json = WidgetCacheReader.loadDailyTasksStatsJSON(),
              let data = json.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode(DailyTaskWidgetPayload.self, from: data)
    }

    private func loadWidgetCache(at now: Date = Date()) -> WidgetCache? {
        guard let json = WidgetCacheReader.loadJSON() else { return nil }
        guard let data = json.data(using: .utf8) else { return nil }
        guard let cache = try? JSONDecoder().decode(WidgetCache.self, from: data) else { return nil }
        let fresh = cache.freshForDisplay(at: now)
        Design.applyAccent(from: fresh)
        return fresh
    }

    func placeholder(in context: Context) -> DailyTasksWidgetEntry {
        DailyTasksWidgetEntry(date: Date(), payload: .gallerySample, dayCache: .gallerySample())
    }

    func getSnapshot(in context: Context, completion: @escaping (DailyTasksWidgetEntry) -> Void) {
        if context.isPreview {
            completion(DailyTasksWidgetEntry(date: Date(), payload: .gallerySample, dayCache: .gallerySample()))
            return
        }
        completion(DailyTasksWidgetEntry(date: Date(), payload: loadPayload(), dayCache: loadWidgetCache()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<DailyTasksWidgetEntry>) -> Void) {
        let now = Date()
        let entry = DailyTasksWidgetEntry(date: now, payload: loadPayload(), dayCache: loadWidgetCache())
        // Refresh at next minute boundary so task data and day time (minutes) stay in sync
        let cal = Calendar.current
        var comps = cal.dateComponents([.year, .month, .day, .hour, .minute], from: now)
        guard let startOfCurrentMinute = cal.date(from: comps) else {
            completion(Timeline(entries: [entry], policy: .after(cal.date(byAdding: .minute, value: 1, to: now)!)))
            return
        }
        let nextUpdate = cal.date(byAdding: .minute, value: 1, to: startOfCurrentMinute) ?? startOfCurrentMinute
        completion(Timeline(entries: [entry], policy: .after(nextUpdate)))
    }
}

private let dailyTasksCategoryLabels: [String: String] = [
    "health": "Health",
    "work": "Work",
    "personal_care": "Personal care",
    "learning": "Learning",
    "other": "Other",
]

private struct DailyTasksPieShape: View {
    let completed: Int
    let total: Int
    let size: CGFloat
    let innerRatio: CGFloat

    private var progress: Double {
        guard total > 0 else { return 0 }
        return Double(completed) / Double(total)
    }

    var body: some View {
        ZStack {
            if total > 0 {
                if progress >= 1.0 {
                    Circle()
                        .fill(Design.percent)
                    Circle()
                        .fill(Design.background)
                        .scaleEffect(innerRatio)
                } else {
                    let start = Angle.degrees(-90)
                    let end = start + Angle.degrees(360 * progress)
                    DailyTasksDonutSectorShape(startAngle: start, endAngle: end, innerRatio: innerRatio)
                        .fill(Design.percent)
                    DailyTasksDonutSectorShape(startAngle: end, endAngle: start + .degrees(360), innerRatio: innerRatio)
                        .fill(Design.progressBg)
                }
            } else {
                Circle()
                    .stroke(Design.progressBg, lineWidth: 4)
            }
        }
        .frame(width: size, height: size)
        .drawingGroup()
    }
}

/// Donut sector that sizes itself from the view's rect so the pie renders correctly.
private struct DailyTasksDonutSectorShape: Shape {
    let startAngle: Angle
    let endAngle: Angle
    let innerRatio: CGFloat

    func path(in rect: CGRect) -> Path {
        let w = rect.width
        let h = rect.height
        guard w > 0, h > 0 else { return Path() }
        let cx = rect.midX
        let cy = rect.midY
        let rOuter = (min(w, h) / 2) - 2
        let rInner = rOuter * innerRatio
        var p = Path()
        let startOuter = CGPoint(x: cx + rOuter * CGFloat(cos(startAngle.radians)), y: cy + rOuter * CGFloat(sin(startAngle.radians)))
        let endInner = CGPoint(x: cx + rInner * CGFloat(cos(endAngle.radians)), y: cy + rInner * CGFloat(sin(endAngle.radians)))
        p.move(to: startOuter)
        p.addArc(center: CGPoint(x: cx, y: cy), radius: rOuter, startAngle: startAngle, endAngle: endAngle, clockwise: false)
        p.addLine(to: endInner)
        p.addArc(center: CGPoint(x: cx, y: cy), radius: rInner, startAngle: endAngle, endAngle: startAngle, clockwise: false)
        p.closeSubpath()
        return p
    }
}

private let dailyTasksCategoryColors: [String: Color] = [
    "health": Color(red: 0x4A / 255, green: 0xDE / 255, blue: 0x80 / 255),
    "work": Color(red: 0x60 / 255, green: 0xA5 / 255, blue: 0xFA / 255),
    "personal_care": Color(red: 0xF4 / 255, green: 0x72 / 255, blue: 0xB6 / 255),
    "learning": Color(red: 0xBB / 255, green: 0x86 / 255, blue: 0xFC / 255),
    "other": Color(red: 0x8A / 255, green: 0x8A / 255, blue: 0x8E / 255),
]

private struct TaskCategoryRow: Identifiable {
    let key: String
    let label: String
    let stats: DailyTaskCategoryStats
    var id: String { key }
}

/// Large Tasks widget footer: the one thing the day adds. No percent, no bar.
private struct DailyTasksDaySection: View {
    let cache: WidgetCache
    var now: Date = Date()

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Rectangle()
                .fill(Design.progressBg.opacity(0.7))
                .frame(height: 1)
            HStack {
                WidgetOverline(text: "Today")
                Spacer(minLength: 0)
                Text(dayTimeLeftText(cache, now: now))
                    .font(.system(size: 14, weight: .semibold, design: .rounded))
                    .foregroundColor(Design.lightText)
                    .monospacedDigit()
            }
        }
        .padding(.horizontal, 18)
        .padding(.bottom, 18)
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

private struct DailyTasksWidgetView: View {
    let entry: DailyTasksWidgetEntry
    @Environment(\.widgetFamily) private var family

    var body: some View {
        Group {
            if family == .systemLarge {
                VStack(alignment: .leading, spacing: 0) {
                    if let p = entry.payload {
                        paddedContent(payload: p)
                    } else {
                        placeholderView
                    }
                    if let cache = entry.dayCache {
                        DailyTasksDaySection(cache: cache, now: entry.date)
                    }
                }
            } else {
                if let p = entry.payload {
                    paddedContent(payload: p)
                } else {
                    placeholderView
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .widgetBackground()
    }

    private func categoryRows(_ payload: DailyTaskWidgetPayload) -> [TaskCategoryRow] {
        (payload.byCategory ?? [:])
            .filter { $0.value.total > 0 }
            .sorted { $0.key < $1.key }
            .map { TaskCategoryRow(key: $0.key, label: dailyTasksCategoryLabels[$0.key] ?? $0.key, stats: $0.value) }
    }

    private func paddedContent(payload: DailyTaskWidgetPayload) -> some View {
        let total = payload.total
        let completed = payload.completed
        let small = family == .systemSmall
        let rows = categoryRows(payload)

        return VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .center) {
                WidgetOverline(text: small ? "Tasks" : "Today's tasks")
                Spacer(minLength: 0)
                EmberGlyph(progress: entry.dayCache?.dayProgress ?? 0.35, size: 20)
            }
            Spacer(minLength: 8)

            // The donut shows the share done; the number is the count. Nothing else repeats them.
            HStack(alignment: .center, spacing: small ? 12 : 16) {
                DailyTasksPieShape(completed: completed, total: total, size: small ? 62 : 84, innerRatio: 0.62)
                VStack(alignment: .leading, spacing: 2) {
                    WidgetHero(value: "\(completed)/\(total)", size: small ? 26 : 34)
                    widgetCaption(total == 0 ? "add one in UNTIL" : "done")
                }
                if family == .systemMedium {
                    Spacer(minLength: 0)
                    VStack(alignment: .leading, spacing: 6) {
                        ForEach(rows.prefix(3)) { row in
                            categoryLine(row.key, row.label, row.stats)
                        }
                    }
                    .frame(maxWidth: 120, alignment: .leading)
                }
            }

            if family == .systemLarge && !rows.isEmpty {
                VStack(spacing: 10) {
                    ForEach(rows.prefix(5)) { row in
                        categoryLine(row.key, row.label, row.stats)
                    }
                }
                .padding(.top, 18)
            }
            Spacer(minLength: 0)
        }
        .padding(small ? 14 : 18)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    private func categoryLine(_ key: String, _ label: String, _ stats: DailyTaskCategoryStats) -> some View {
        HStack(spacing: 8) {
            Circle()
                .fill(dailyTasksCategoryColors[key] ?? Design.grayLabel)
                .frame(width: 7, height: 7)
            Text(label)
                .font(.system(size: 12))
                .foregroundColor(Design.grayLabel)
                .lineLimit(1)
            Spacer(minLength: 4)
            Text("\(stats.completed)/\(stats.total)")
                .font(.system(size: 12, weight: .semibold, design: .rounded))
                .foregroundColor(Design.lightText)
                .monospacedDigit()
        }
    }

    private var placeholderView: some View {
        EmberEmptyStateView(
            progress: entry.dayCache?.dayProgress ?? 0.35,
            message: "No tasks for today. Add one in UNTIL."
        )
        .padding(12)
    }
}

/// Where a tap on a widget goes. The app reads `until://open/<Screen>` on a cold start and when it is
/// already running (src/app/navigation/deepLinks.ts).
private func widgetOpenURL(_ route: String) -> URL? {
    URL(string: "until://open/\(route)")
}

struct DailyTasksWidget: Widget {
    let kind: String = "UNTILDailyTasksWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: DailyTasksWidgetProvider()) { entry in
            DailyTasksWidgetView(entry: entry)
                .environment(\.emberDate, entry.date)
                .widgetURL(widgetOpenURL("DailyTasks"))
        }
        .configurationDisplayName("Daily tasks")
        .description("Today's tasks, by category. Large also shows time left today. Add tasks in UNTIL.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

// MARK: - Day Dots View (circular ring + 24 hour dots)
private struct DayDotsView: View {
    let progress: Double

    private let totalDots = 24
    private let dotRadius: CGFloat = 2.4
    private let currentDotRadius: CGFloat = 3.2
    private let ringStroke: CGFloat = 10
    /// Dots sit outside the ring so they don't overlap the progress bar
    private let dotRingOffset: CGFloat = 14

    var body: some View {
        GeometryReader { geo in
            let size = min(geo.size.width, geo.size.height)
            let center = size / 2
            let ringRadius = center - ringStroke / 2 - 4
            let passedHours = Int(progress * Double(totalDots))
            let hasCurrentHour = progress < 1.0 && passedHours < totalDots
            let currentHour = hasCurrentHour ? passedHours : -1

            ZStack {
                // Background ring
                Circle()
                    .stroke(Design.progressBg, lineWidth: ringStroke)
                    .frame(width: ringRadius * 2, height: ringRadius * 2)
                    .position(x: center, y: center)

                // Progress arc (start at top)
                Circle()
                    .trim(from: 0, to: CGFloat(min(progress, 0.9999)))
                    .stroke(Design.passedDot, style: StrokeStyle(lineWidth: ringStroke, lineCap: .round))
                    .frame(width: ringRadius * 2, height: ringRadius * 2)
                    .rotationEffect(.degrees(-90))
                    .position(x: center, y: center)

                // 24 hour dots around the ring
                ForEach(0..<totalDots, id: \.self) { i in
                    let angle = Angle.degrees(-90 + Double(i) * 360.0 / Double(totalDots))
                    let dotRadiusToUse: CGFloat = (i == currentHour && currentHour >= 0) ? currentDotRadius : dotRadius
                    let dotColor: Color = {
                        if i < passedHours { return Design.passedDot }
                        if i == currentHour && currentHour >= 0 { return Design.currentDot }
                        return Design.remainingDot
                    }()
                    Circle()
                        .fill(dotColor)
                        .frame(width: dotRadiusToUse * 2, height: dotRadiusToUse * 2)
                        .position(
                            x: center + (ringRadius + dotRingOffset) * CGFloat(cos(angle.radians)),
                            y: center + (ringRadius + dotRingOffset) * CGFloat(sin(angle.radians))
                        )
                }

                // Orange knob at progress end
                if progress > 0 && progress < 1.0 {
                    let knobAngle = Angle.degrees(-90 + progress * 360)
                    Circle()
                        .fill(Design.currentDot)
                        .frame(width: 9, height: 9)
                        .position(
                            x: center + ringRadius * CGFloat(cos(knobAngle.radians)),
                            y: center + ringRadius * CGFloat(sin(knobAngle.radians))
                        )
                }

                EmberGlyph(progress: progress, size: max(32, ringRadius * 1.0))
                    .position(x: center, y: center)
            }
        }
        .aspectRatio(1, contentMode: .fit)
    }
}

private extension Comparable {
    func clamped(to range: ClosedRange<Self>) -> Self {
        min(max(self, range.lowerBound), range.upperBound)
    }
}

private func lifeYearMetrics(from cache: WidgetCache) -> (livedYears: Double, leftYears: Double, totalYears: Int, lifePct: Int)? {
    guard let rawProgress = cache.lifeProgress,
          let remainingDaysLife = cache.remainingDaysLife,
          let lifePct = cache.lifePercent else {
        return nil
    }
    let progress = rawProgress.clamped(to: 0.0...1.0)
    let leftYearsRaw = max(0, Double(remainingDaysLife) / 365.25)
    let totalYearsRaw: Double
    if progress >= 0.999999 {
        totalYearsRaw = max(1.0, leftYearsRaw)
    } else {
        totalYearsRaw = max(1.0, leftYearsRaw / (1.0 - progress))
    }
    let totalYears = min(120, max(1, Int(totalYearsRaw.rounded())))
    let livedYears = (Double(totalYears) * progress).clamped(to: 0.0...Double(totalYears))
    let leftYears = max(0.0, Double(totalYears) - livedYears)
    return (livedYears, leftYears, totalYears, lifePct.clamped(to: 0...100))
}

private func formatYears(_ years: Double) -> String {
    String(format: "%.1f", years)
}

// MARK: - Year Dots View (365 dots; fits inside given bounds with insets, no clipping)
private struct YearDotsView: View {
    let progress: Double
    let yearDaysPassed: Int
    var availableWidth: CGFloat = 0
    var availableHeight: CGFloat = 0
    /// Columns in the grid. The large widget uses fewer, taller rows so the dots fill it.
    var cols: Int = 30
    /// Horizontal inset so dots don't touch widget edges
    private let horizontalInset: CGFloat = 8

    private let totalDots = 365
    private var rows: Int { (totalDots + cols - 1) / cols }
    private let dotRadius: CGFloat = 3.5
    private let currentDotRadius: CGFloat = 4.5
    private let gap: CGFloat = 4

    private var contentWidth: CGFloat {
        max(0, availableWidth - horizontalInset * 2)
    }

    private var cellSize: CGFloat {
        guard contentWidth > 0 else { return dotRadius * 2 }
        let totalGap = CGFloat(cols - 1) * gap
        return max(2, (contentWidth - totalGap) / CGFloat(cols))
    }

    private var gridWidth: CGFloat {
        let size = cellSize
        return CGFloat(cols) * size + CGFloat(cols - 1) * gap
    }

    private var gridHeight: CGFloat {
        let size = cellSize
        return CGFloat(rows) * size + CGFloat(rows - 1) * gap
    }

    private var scaleToFit: CGFloat {
        guard availableHeight > 0, gridHeight > 0, availableWidth > 0 else { return 1 }
        let scaleH = availableHeight / gridHeight
        let scaleW = contentWidth / gridWidth
        return min(1, scaleH, scaleW)
    }

    var body: some View {
        // yearDaysPassed counts today, so today is the last of those days: it gets the accent
        // dot, the days before it are purple, and the gray dots match "days left".
        let todayNumber = min(max(yearDaysPassed, 0), totalDots)
        let passedDots = max(todayNumber - 1, 0)
        let currentDay = todayNumber >= 1 ? todayNumber - 1 : -1
        let size = cellSize
        let scale = scaleToFit

        LazyVGrid(columns: Array(repeating: GridItem(.fixed(size), spacing: gap), count: cols), spacing: gap) {
            ForEach(0..<totalDots, id: \.self) { i in
                let base = min(size / 2, max(dotRadius, size * 0.38))
                let radius = (i == currentDay && currentDay >= 0) ? min(size / 2, base * 1.25) : base
                let color: Color = {
                    if i < passedDots { return Design.passedDot }
                    if i == currentDay && currentDay >= 0 { return Design.currentDot }
                    return Design.remainingDot
                }()
                Circle()
                    .fill(color)
                    .frame(width: radius * 2, height: radius * 2)
            }
        }
        .frame(width: gridWidth, height: gridHeight)
        .scaleEffect(scale, anchor: .center)
        .frame(width: contentWidth, height: availableHeight)
        .clipped()
    }
}

// MARK: - Life Dots View (1 dot per life year, capped to 120)
private struct LifeYearsDotsView: View {
    let progress: Double
    let totalYears: Int
    var availableWidth: CGFloat = 0
    var availableHeight: CGFloat = 0
    private let horizontalInset: CGFloat = 8
    private let cols = 12
    private var rows: Int { (dots + cols - 1) / cols }
    private var dots: Int { totalYears.clamped(to: 1...120) }
    private let dotRadius: CGFloat = 3.5
    private let currentDotRadius: CGFloat = 4.5
    private let gap: CGFloat = 4

    private var contentWidth: CGFloat {
        max(0, availableWidth - horizontalInset * 2)
    }

    private var cellSize: CGFloat {
        guard contentWidth > 0 else { return dotRadius * 2 }
        let totalGap = CGFloat(cols - 1) * gap
        return max(2, (contentWidth - totalGap) / CGFloat(cols))
    }

    private var gridWidth: CGFloat {
        let size = cellSize
        return CGFloat(cols) * size + CGFloat(cols - 1) * gap
    }

    private var gridHeight: CGFloat {
        let size = cellSize
        return CGFloat(rows) * size + CGFloat(rows - 1) * gap
    }

    private var scaleToFit: CGFloat {
        guard availableHeight > 0, gridHeight > 0, availableWidth > 0 else { return 1 }
        let scaleH = availableHeight / gridHeight
        let scaleW = contentWidth / gridWidth
        return min(1, scaleH, scaleW)
    }

    var body: some View {
        let clampedProgress = progress.clamped(to: 0.0...1.0)
        let passedDots = min(Int(Double(dots) * clampedProgress), dots)
        let hasCurrent = clampedProgress < 1.0 && passedDots < dots
        let currentDot = hasCurrent ? passedDots : -1
        let size = cellSize
        let scale = scaleToFit

        LazyVGrid(columns: Array(repeating: GridItem(.fixed(size), spacing: gap), count: cols), spacing: gap) {
            ForEach(0..<dots, id: \.self) { i in
                let base = min(size / 2, max(dotRadius, size * 0.38))
                let radius = (i == currentDot && currentDot >= 0) ? min(size / 2, base * 1.25) : base
                let color: Color = {
                    if i < passedDots { return Design.passedDot }
                    if i == currentDot && currentDot >= 0 { return Design.currentDot }
                    return Design.remainingDot
                }()
                Circle()
                    .fill(color)
                    .frame(width: radius * 2, height: radius * 2)
            }
        }
        .frame(width: gridWidth, height: gridHeight)
        .scaleEffect(scale, anchor: .center)
        .frame(width: contentWidth, height: availableHeight)
        .clipped()
    }
}

// MARK: - Day Ring View (circular progress ring only, no dots - for large padded layout)
private struct DayRingView: View {
    let progress: Double
    var size: CGFloat = 120

    private let ringStroke: CGFloat = 14

    var body: some View {
        let ringRadius = size / 2 - ringStroke / 2 - 4
        let center = size / 2

        ZStack {
            // Background ring
            Circle()
                .stroke(Design.progressBg, lineWidth: ringStroke)
                .frame(width: ringRadius * 2, height: ringRadius * 2)

            // Progress arc (start at top)
            Circle()
                .trim(from: 0, to: CGFloat(min(progress, 0.9999)))
                .stroke(Design.passedDot, style: StrokeStyle(lineWidth: ringStroke, lineCap: .round))
                .frame(width: ringRadius * 2, height: ringRadius * 2)
                .rotationEffect(.degrees(-90))

            // Orange knob at progress end
            if progress > 0 && progress < 1.0 {
                let knobAngle = Angle.degrees(-90 + progress * 360)
                ZStack {
                    Circle()
                        .fill(Design.currentDot)
                        .frame(width: 16, height: 16)
                        .shadow(color: .black.opacity(0.3), radius: 2, x: 0, y: 1)
                }
                .offset(
                    x: ringRadius * CGFloat(cos(knobAngle.radians)),
                    y: ringRadius * CGFloat(sin(knobAngle.radians))
                )
            }

            EmberGlyph(progress: progress, size: max(36, size * 0.42))
        }
        .frame(width: size, height: size)
    }
}

// MARK: - Day time strings (hours and minutes only; no seconds)
/// "21h 6m" (no unit word). Put "left" in the label beside it.
private func dayTimeLeftValue(_ cache: WidgetCache, now: Date = Date()) -> String {
    if let end = cache.endOfDay {
        let remainingSec = max(0, Int(Double(end) / 1000 - now.timeIntervalSince1970))
        return "\(remainingSec / 3600)h \((remainingSec % 3600) / 60)m"
    }
    if let rm = cache.dayRemainingMinutes {
        return "\(rm / 60)h \(rm % 60)m"
    }
    return "\(Int(cache.dayHoursLeft))h 0m"
}

private func dayTimeLeftText(_ cache: WidgetCache, now: Date = Date()) -> String {
    "\(dayTimeLeftValue(cache, now: now)) left"
}

// MARK: - Lock Screen Accessory Views (accessoryInline, accessoryCircular, accessoryRectangular)
// MARK: Lock Screen building blocks (one number and one bar, nothing repeated)
private struct AccessoryBarRect: View {
    let title: String
    let value: String
    let progress: Double

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title)
                .font(.system(size: 12, weight: .semibold))
                .foregroundColor(Design.grayLabel)
            Text(value)
                .font(.system(size: 17, weight: .bold, design: .rounded))
                .foregroundColor(Design.lightText)
                .monospacedDigit()
                .lineLimit(1)
                .minimumScaleFactor(0.7)
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    RoundedRectangle(cornerRadius: 3).fill(Design.progressBg)
                    RoundedRectangle(cornerRadius: 3)
                        .fill(Design.progressOrange)
                        .frame(width: max(0, geo.size.width * CGFloat(min(1, max(0, progress)))))
                }
            }
            .frame(height: 6)
        }
    }
}

private struct AccessoryInlineText: View {
    let text: String

    var body: some View {
        Text(text)
            .font(.system(size: 14, weight: .medium))
            .foregroundColor(Design.lightText)
    }
}

private struct DayAccessoryInlineView: View {
    let cache: WidgetCache
    var now: Date = Date()

    var body: some View {
        AccessoryInlineText(text: "\(dayTimeLeftText(cache, now: now)) today")
    }
}

private struct DayAccessoryRectangularView: View {
    let cache: WidgetCache
    var now: Date = Date()

    var body: some View {
        AccessoryBarRect(title: "Today", value: dayTimeLeftText(cache, now: now), progress: cache.dayProgress)
    }
}

private struct MonthAccessoryInlineView: View {
    let cache: WidgetCache

    var body: some View {
        AccessoryInlineText(text: "\(cache.monthDaysLeft) days left in \(widgetMonthName())")
    }
}

private struct MonthAccessoryRectangularView: View {
    let cache: WidgetCache

    var body: some View {
        AccessoryBarRect(title: widgetMonthName(), value: daysText(cache.monthDaysLeft), progress: cache.monthProgress)
    }
}

private struct YearAccessoryInlineView: View {
    let cache: WidgetCache

    var body: some View {
        AccessoryInlineText(text: "\(cache.yearDaysLeft) days left in \(Calendar.current.component(.year, from: Date()))")
    }
}

private struct YearAccessoryRectangularView: View {
    let cache: WidgetCache

    var body: some View {
        AccessoryBarRect(
            title: "\(Calendar.current.component(.year, from: Date()))",
            value: daysText(cache.yearDaysLeft),
            progress: cache.yearProgress
        )
    }
}

private struct LifeAccessoryInlineView: View {
    let cache: WidgetCache

    var body: some View {
        if let metrics = lifeYearMetrics(from: cache) {
            AccessoryInlineText(text: "\(formatYears(metrics.leftYears)) years left")
        } else {
            AccessoryInlineText(text: "Set birth date in UNTIL")
        }
    }
}

private struct LifeAccessoryRectangularView: View {
    let cache: WidgetCache

    var body: some View {
        if let metrics = lifeYearMetrics(from: cache) {
            AccessoryBarRect(
                title: "Your life",
                value: "\(formatYears(metrics.leftYears)) years left",
                progress: metrics.livedYears / Double(metrics.totalYears)
            )
        } else {
            VStack(alignment: .leading, spacing: 6) {
                Text("Your life")
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundColor(Design.grayLabel)
                Text("Set birth date in UNTIL")
                    .font(.system(size: 12, weight: .medium))
                    .foregroundColor(Design.lightText)
            }
        }
    }
}

private struct DayAccessoryCircularView: View {
    let cache: WidgetCache

    var body: some View {
        ZStack {
            AccessoryWidgetBackground()
            VStack(spacing: 2) {
                Text("\(cache.dayPercentDone)%")
                    .font(.system(size: 20, weight: .bold))
                    .foregroundColor(Design.passedDot)
                Text("day")
                    .font(.system(size: 10, weight: .medium))
                    .foregroundColor(Design.grayLabel)
            }
        }
    }
}

private struct MonthAccessoryCircularView: View {
    let cache: WidgetCache

    var body: some View {
        ZStack {
            AccessoryWidgetBackground()
            VStack(spacing: 2) {
                Text("\(cache.monthPercent)%")
                    .font(.system(size: 20, weight: .bold))
                    .foregroundColor(Design.percent)
                Text("month")
                    .font(.system(size: 10, weight: .medium))
                    .foregroundColor(Design.grayLabel)
            }
        }
    }
}

private struct YearAccessoryCircularView: View {
    let cache: WidgetCache

    var body: some View {
        ZStack {
            AccessoryWidgetBackground()
            VStack(spacing: 2) {
                Text("\(cache.yearPercent)%")
                    .font(.system(size: 20, weight: .bold))
                    .foregroundColor(Design.percent)
                Text("year")
                    .font(.system(size: 10, weight: .medium))
                    .foregroundColor(Design.grayLabel)
            }
        }
    }
}

private struct LifeAccessoryCircularView: View {
    let cache: WidgetCache

    var body: some View {
        ZStack {
            AccessoryWidgetBackground()
            VStack(spacing: 2) {
                Text("\(cache.lifePercent ?? 0)%")
                    .font(.system(size: 20, weight: .bold))
                    .foregroundColor(Design.percent)
                Text("life")
                    .font(.system(size: 10, weight: .medium))
                    .foregroundColor(Design.grayLabel)
            }
        }
    }
}

// MARK: - Day large (ring + time left, then what else is running out)
private struct DayLargeView: View {
    let cache: WidgetCache
    var now: Date = Date()

    private let monthColor = Color(red: 0x2E / 255, green: 0xD3 / 255, blue: 0xC6 / 255)
    private let yearColor = Color(red: 0x60 / 255, green: 0xA5 / 255, blue: 0xFA / 255)
    private let lifeColor = Color(red: 0xFF / 255, green: 0x6B / 255, blue: 0x6B / 255)

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            HStack(spacing: 18) {
                DayRingView(progress: cache.dayProgress, size: 140)
                VStack(alignment: .leading, spacing: 4) {
                    WidgetOverline(text: widgetDateOverline(now))
                    WidgetHero(value: dayTimeLeftValue(cache, now: now), size: 38)
                    widgetCaption("left today")
                }
                Spacer(minLength: 0)
            }

            Rectangle()
                .fill(Design.progressBg.opacity(0.7))
                .frame(height: 1)

            // Other clocks that are running, each shown once. Month and Life are Premium.
            VStack(spacing: 12) {
                if WidgetCacheReader.isPremium {
                    row(color: monthColor, label: "This month", value: daysText(cache.monthDaysLeft))
                }
                row(color: yearColor, label: "This year", value: daysText(cache.yearDaysLeft))
                if WidgetCacheReader.isPremium, let m = lifeYearMetrics(from: cache) {
                    row(color: lifeColor, label: "Your life", value: "\(formatYears(m.leftYears)) years left")
                }
            }

            if cache.presenceStreakCount > 0 {
                HStack(spacing: 10) {
                    Text("\(cache.presenceStreakCount)-day streak")
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundColor(Design.lightText)
                    Spacer(minLength: 0)
                    HStack(spacing: 5) {
                        ForEach(0..<cache.presenceStreakDots.count, id: \.self) { i in
                            Circle()
                                .fill(cache.presenceStreakDots[i] ? Design.percent : Design.remainingDot)
                                .frame(width: 8, height: 8)
                        }
                    }
                }
            }
            Spacer(minLength: 0)
        }
        .padding(20)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    private func row(color: Color, label: String, value: String) -> some View {
        HStack(spacing: 10) {
            Circle().fill(color).frame(width: 8, height: 8)
            Text(label)
                .font(.system(size: 13))
                .foregroundColor(Design.grayLabel)
            Spacer(minLength: 0)
            Text(value)
                .font(.system(size: 15, weight: .semibold, design: .rounded))
                .foregroundColor(Design.lightText)
                .monospacedDigit()
        }
    }
}

// MARK: - Day Widget View
struct DayWidgetView: View {
    let entry: UNTILWidgetEntry
    @Environment(\.widgetFamily) private var family

    var body: some View {
        Group {
            if let cache = entry.cache {
                switch family {
                case .accessoryInline:
                    DayAccessoryInlineView(cache: cache, now: entry.date)
                case .accessoryCircular:
                    DayAccessoryCircularView(cache: cache)
                case .accessoryRectangular:
                    DayAccessoryRectangularView(cache: cache, now: entry.date)
                case .systemLarge:
                    DayLargeView(cache: cache, now: entry.date)
                case .systemSmall:
                    // The ring already shows how far through the day you are.
                    VStack(spacing: Design.stackSpacing) {
                        DayDotsView(progress: cache.dayProgress)
                            .frame(maxWidth: .infinity)
                            .layoutPriority(1)
                        Text(dayTimeLeftText(cache, now: entry.date))
                            .font(.system(size: 14, weight: .bold, design: .rounded))
                            .foregroundColor(Design.left)
                            .monospacedDigit()
                            .lineLimit(1)
                            .minimumScaleFactor(0.8)
                    }
                    .padding(Design.contentPadding)
                default: // .systemMedium
                    HStack(spacing: 18) {
                        DayDotsView(progress: cache.dayProgress)
                            .aspectRatio(1, contentMode: .fit)
                            .layoutPriority(1)
                        VStack(alignment: .leading, spacing: 4) {
                            WidgetOverline(text: widgetDateOverline(entry.date))
                            WidgetHero(value: dayTimeLeftValue(cache, now: entry.date), size: 36)
                            widgetCaption("left today")
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                    }
                    .padding(Design.contentPadding)
                }
            } else {
                EmberEmptyStateView(
                    progress: 0.32,
                    message: "Open UNTIL once to load your time."
                )
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .widgetBackground()
    }
}

// MARK: - Month Widget View
struct MonthWidgetView: View {
    let entry: UNTILWidgetEntry
    @Environment(\.widgetFamily) private var family

    var body: some View {
        Group {
            if !WidgetCacheReader.isPremium {
                PremiumLockedWidgetView(
                    message: "Month widget is Premium.\nOpen UNTIL to upgrade."
                )
            } else if let cache = entry.cache {
                switch family {
                case .accessoryInline:
                    MonthAccessoryInlineView(cache: cache)
                case .accessoryCircular:
                    MonthAccessoryCircularView(cache: cache)
                case .accessoryRectangular:
                    MonthAccessoryRectangularView(cache: cache)
                default:
                    monthContent(cache: cache)
                }
            } else {
                EmberEmptyStateView(progress: 0.32, message: "Open UNTIL once to load your time.")
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .widgetBackground()
    }

    /// Calendar dots on the right show where you are; the number says how long is left.
    private func monthContent(cache: WidgetCache) -> some View {
        let daysInMonth = max(1, cache.monthDaysPassed + cache.monthDaysLeft)
        let today = min(daysInMonth, max(1, cache.monthDaysPassed))
        return HStack(spacing: 16) {
            VStack(alignment: .leading, spacing: 4) {
                WidgetOverline(text: "\(widgetMonthName(entry.date)) \(Calendar.current.component(.year, from: entry.date))")
                Spacer(minLength: 0)
                WidgetHero(value: "\(cache.monthDaysLeft)", size: 52, color: Design.left)
                widgetCaption(cache.monthDaysLeft == 1 ? "day left" : "days left")
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, alignment: .leading)

            MonthDaysGridView(
                daysInMonth: daysInMonth,
                today: today,
                leadingBlanks: monthLeadingBlanks(for: entry.date)
            )
            .aspectRatio(7.0 / 5.4, contentMode: .fit)
        }
        .padding(16)
    }
}

// MARK: - Year Widget View
struct YearWidgetView: View {
    let entry: UNTILWidgetEntry
    @Environment(\.widgetFamily) private var family

    var body: some View {
        Group {
            if let cache = entry.cache {
                switch family {
                case .accessoryInline:
                    YearAccessoryInlineView(cache: cache)
                case .accessoryCircular:
                    YearAccessoryCircularView(cache: cache)
                case .accessoryRectangular:
                    YearAccessoryRectangularView(cache: cache)
                default:
                    yearContent(cache: cache)
                }
            } else {
                EmberEmptyStateView(progress: 0.32, message: "Open UNTIL once to load your time.")
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .widgetBackground()
    }

    /// 365 dots are the progress; the header says how many days are left.
    private func yearContent(cache: WidgetCache) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            WidgetOverline(text: "\(Calendar.current.component(.year, from: entry.date))")
            WidgetHero(value: "\(cache.yearDaysLeft)", unit: cache.yearDaysLeft == 1 ? "day left" : "days left", size: 52)

            GeometryReader { geo in
                YearDotsView(
                    progress: cache.yearProgress,
                    yearDaysPassed: cache.yearDaysPassed,
                    availableWidth: geo.size.width,
                    availableHeight: geo.size.height,
                    cols: 20
                )
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            .frame(maxWidth: .infinity)
            .frame(minHeight: 96)
            .padding(.top, 8)
            .layoutPriority(1)
        }
        .padding(18)
    }
}

// MARK: - Life Widget View
struct LifeWidgetView: View {
    let entry: UNTILWidgetEntry
    @Environment(\.widgetFamily) private var family

    var body: some View {
        Group {
            if !WidgetCacheReader.isPremium {
                PremiumLockedWidgetView(
                    message: "Life widget is Premium.\nOpen UNTIL to upgrade."
                )
            } else if let cache = entry.cache {
                switch family {
                case .accessoryInline:
                    LifeAccessoryInlineView(cache: cache)
                case .accessoryCircular:
                    LifeAccessoryCircularView(cache: cache)
                case .accessoryRectangular:
                    LifeAccessoryRectangularView(cache: cache)
                default:
                    lifeContent(cache: cache)
                }
            } else {
                EmberEmptyStateView(progress: 0.32, message: "Open UNTIL once to load your time.")
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .widgetBackground()
    }

    /// One dot per year of life. The number is what is left; the plan length is the only context.
    private func lifeContent(cache: WidgetCache) -> some View {
        guard let metrics = lifeYearMetrics(from: cache) else {
            return AnyView(
                EmberEmptyStateView(
                    progress: cache.dayProgress,
                    message: "Set your birth date in UNTIL to see your life."
                )
            )
        }
        let plan = cache.deathAge ?? metrics.totalYears
        return AnyView(
            HStack(spacing: 16) {
                VStack(alignment: .leading, spacing: 4) {
                    WidgetOverline(text: "Your life")
                    Spacer(minLength: 0)
                    WidgetHero(value: formatYears(metrics.leftYears), size: 44, color: Design.left)
                    widgetCaption("years left of \(plan)")
                    Spacer(minLength: 0)
                }
                .frame(width: 118, alignment: .leading)

                GeometryReader { geo in
                    LifeYearsDotsView(
                        progress: metrics.livedYears / Double(metrics.totalYears),
                        totalYears: metrics.totalYears,
                        availableWidth: geo.size.width,
                        availableHeight: geo.size.height
                    )
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                }
                .frame(maxWidth: .infinity)
            }
            .padding(16)
        )
    }
}

// MARK: - Shared widget background (glass look-alike; WidgetKit has no true blur)
private struct WidgetGlassBackground: View {
    var body: some View {
        ZStack {
            Design.background
            LinearGradient(
                colors: [
                    Color.white.opacity(0.07),
                    Color.white.opacity(0.02),
                    Color.black.opacity(0.22),
                ],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            // ContainerRelativeShape follows the system widget corner radius,
            // so the rim never renders as a mismatched inner rectangle.
            ContainerRelativeShape()
                .strokeBorder(Design.border, lineWidth: 1)
        }
    }
}

private extension View {
    func widgetBackground() -> some View {
        // containerBackground only — an extra .background() draws an unclipped
        // square layer under the content that reads as an inner "square shadow".
        containerBackground(for: .widget) {
            WidgetGlassBackground()
        }
    }
}

// MARK: - Counter Widget (tap to increment)
struct CounterWidgetEntry: TimelineEntry {
    let date: Date
    let counter: CustomCounterItem?
}

struct CounterWidgetProvider: TimelineProvider {
    private func loadFirstCounter() -> CustomCounterItem? {
        guard let json = WidgetCacheReader.loadCustomCountersJSON(),
              let data = json.data(using: .utf8) else { return nil }
        guard let list = try? JSONDecoder().decode([CustomCounterItem].self, from: data),
              let first = list.first else { return nil }
        return first
    }

    func placeholder(in context: Context) -> CounterWidgetEntry {
        CounterWidgetEntry(date: Date(), counter: CustomCounterItem(id: "sample", title: "Water", count: 5))
    }

    func getSnapshot(in context: Context, completion: @escaping (CounterWidgetEntry) -> Void) {
        let counter = loadFirstCounter()
        completion(CounterWidgetEntry(
            date: Date(),
            counter: context.isPreview && counter == nil
                ? CustomCounterItem(id: "sample", title: "Water", count: 5)
                : counter
        ))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<CounterWidgetEntry>) -> Void) {
        let entry = CounterWidgetEntry(date: Date(), counter: loadFirstCounter())
        // A counter only changes when it is tapped, and the tap reloads this timeline itself.
        let nextUpdate = Calendar.current.date(byAdding: .hour, value: 6, to: Date()) ?? Date()
        completion(Timeline(entries: [entry], policy: .after(nextUpdate)))
    }
}

// MARK: - Increment Counter App Intent (runs in widget extension; tap increments without opening app)
struct IncrementCounterIntent: AppIntent {
    static var title: LocalizedStringResource = "Increment counter"
    static var openAppWhenRun: Bool { false }

    @Parameter(title: "Counter ID")
    var counterId: String

    init(counterId: String) {
        self.counterId = counterId
    }

    init() {
        self.counterId = ""
    }

    func perform() async throws -> some IntentResult {
        guard let json = WidgetCacheReader.loadCustomCountersJSON(),
              let data = json.data(using: .utf8),
              var list = try? JSONDecoder().decode([CustomCounterItem].self, from: data),
              let idx = list.firstIndex(where: { $0.id == counterId }) else {
            return .result()
        }
        list[idx] = CustomCounterItem(id: list[idx].id, title: list[idx].title, count: list[idx].count + 1)
        if let encoded = try? JSONEncoder().encode(list),
           let newJson = String(data: encoded, encoding: .utf8) {
            WidgetCacheReader.writeCustomCountersJSON(newJson)
        }
        WidgetCenter.shared.reloadTimelines(ofKind: "UNTILCounterWidget")
        return .result()
    }
}

private func countdownDateText(_ dateString: String) -> String? {
    let parts = dateString.split(separator: "-").compactMap { Int($0) }
    guard parts.count >= 3,
          let date = Calendar.current.date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2]))
    else { return nil }
    let f = DateFormatter()
    f.locale = Locale.current
    f.setLocalizedDateFormatFromTemplate("d MMM yyyy")
    return f.string(from: date)
}

private struct CounterWidgetView: View {
    let entry: CounterWidgetEntry

    var body: some View {
        Group {
            if let c = entry.counter {
                Button(intent: IncrementCounterIntent(counterId: c.id)) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text(c.title)
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundColor(Design.lightText)
                            .lineLimit(1)
                        Spacer(minLength: 4)
                        Text("\(c.count)")
                            .font(.system(size: 54, weight: .bold, design: .rounded))
                            .monospacedDigit()
                            .foregroundColor(Design.left)
                            .lineLimit(1)
                            .minimumScaleFactor(0.5)
                            .contentTransition(.numericText())
                        Spacer(minLength: 4)
                        HStack {
                            Spacer(minLength: 0)
                            // The whole widget is the button; this only shows what a tap does.
                            Image(systemName: "plus")
                                .font(.system(size: 14, weight: .bold))
                                .foregroundColor(.black.opacity(0.85))
                                .frame(width: 32, height: 32)
                                .background(Circle().fill(Design.percent))
                        }
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                    .padding(16)
                }
                .buttonStyle(.plain)
            } else {
                EmberEmptyStateView(progress: 0.3, message: "Add a counter in UNTIL.")
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .widgetBackground()
    }
}

struct CounterWidget: Widget {
    let kind: String = "UNTILCounterWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: CounterWidgetProvider()) { entry in
            CounterWidgetView(entry: entry)
                .environment(\.emberDate, entry.date)
                .widgetURL(widgetOpenURL("CustomCounters"))
        }
        .configurationDisplayName("Counter")
        .description("Tap to add +1. Create counters in UNTIL.")
        .supportedFamilies([.systemSmall])
    }
}

// MARK: - Countdown Widget (days left until deadline)
private func daysLeft(from dateString: String) -> Int {
    let parts = dateString.split(separator: "-").compactMap { Int($0) }
    guard parts.count >= 3 else { return 0 }
    let cal = Calendar.current
    guard let target = cal.date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2])) else { return 0 }
    let startOfToday = cal.startOfDay(for: Date())
    let startOfTarget = cal.startOfDay(for: target)
    // Negative once the deadline has gone by; the widget says "Passed" instead of "Today" for ever.
    return cal.dateComponents([.day], from: startOfToday, to: startOfTarget).day ?? 0
}

/// Deadlines in the order a person wants to see them: the ones still to come, nearest first (today
/// counts), then the ones that have passed, most recent first. The app list and the Android widgets
/// use the same rule. The saved order breaks a tie between two on the same day.
private func sortedCountdowns(_ list: [CountdownItem]) -> [(CountdownItem, Int)] {
    let dated = list.enumerated().map { (index: $0.offset, item: $0.element, days: daysLeft(from: $0.element.date)) }
    let upcoming = dated.filter { $0.days >= 0 }.sorted { ($0.days, $0.index) < ($1.days, $1.index) }
    let passed = dated.filter { $0.days < 0 }.sorted { ($1.days, $0.index) < ($0.days, $1.index) }
    return (upcoming + passed).map { ($0.item, $0.days) }
}

private func countdownSubtitle(days: Int) -> String {
    if days == 0 { return "Today" }
    if days == 1 { return "1 day left" }
    return "\(days) days left"
}

struct CountdownWidgetEntry: TimelineEntry {
    let date: Date
    let countdown: CountdownItem?
    let daysLeft: Int
}

struct CountdownWidgetProvider: TimelineProvider {
    /// The deadline the widget shows: the nearest one still to come (today counts), otherwise the
    /// one that passed most recently. The app list and the Android widget use the same rule.
    private func loadFirstCountdown() -> (CountdownItem, Int)? {
        guard let json = WidgetCacheReader.loadCountdownsJSON(),
              let data = json.data(using: .utf8),
              let list = try? JSONDecoder().decode([CountdownItem].self, from: data) else { return nil }
        return sortedCountdowns(list).first
    }

    func placeholder(in context: Context) -> CountdownWidgetEntry {
        CountdownWidgetEntry(date: Date(), countdown: CountdownItem(id: "sample", title: "Launch day", date: galleryCountdownDate), daysLeft: 24)
    }

    func getSnapshot(in context: Context, completion: @escaping (CountdownWidgetEntry) -> Void) {
        if let (item, days) = loadFirstCountdown() {
            completion(CountdownWidgetEntry(date: Date(), countdown: item, daysLeft: days))
        } else if context.isPreview {
            completion(CountdownWidgetEntry(date: Date(), countdown: CountdownItem(id: "sample", title: "Launch day", date: galleryCountdownDate), daysLeft: 24))
        } else {
            completion(CountdownWidgetEntry(date: Date(), countdown: nil, daysLeft: 0))
        }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<CountdownWidgetEntry>) -> Void) {
        let entry: CountdownWidgetEntry
        if let (item, days) = loadFirstCountdown() {
            entry = CountdownWidgetEntry(date: Date(), countdown: item, daysLeft: days)
        } else {
            entry = CountdownWidgetEntry(date: Date(), countdown: nil, daysLeft: 0)
        }
        let nextUpdate = Calendar.current.date(byAdding: .day, value: 1, to: Calendar.current.startOfDay(for: Date())) ?? Date()
        completion(Timeline(entries: [entry], policy: .after(nextUpdate)))
    }
}

private struct CountdownWidgetView: View {
    let entry: CountdownWidgetEntry

    var body: some View {
        Group {
            if let c = entry.countdown {
                VStack(alignment: .leading, spacing: 0) {
                    Text(c.title)
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundColor(Design.lightText)
                        .lineLimit(2)
                    Spacer(minLength: 4)
                    if entry.daysLeft < 0 {
                        WidgetHero(value: "Passed", size: 38, color: Design.percent)
                        widgetCaption(entry.daysLeft == -1 ? "1 day ago" : "\(-entry.daysLeft) days ago")
                    } else if entry.daysLeft == 0 {
                        WidgetHero(value: "Today", size: 38, color: Design.percent)
                    } else {
                        WidgetHero(value: "\(entry.daysLeft)", size: 54, color: Design.left)
                        widgetCaption(entry.daysLeft == 1 ? "day left" : "days left")
                    }
                    Spacer(minLength: 4)
                    if let when = countdownDateText(c.date) {
                        Text(when)
                            .font(.system(size: 11, weight: .medium))
                            .foregroundColor(Design.grayLabel)
                            .lineLimit(1)
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                .padding(16)
            } else {
                EmberEmptyStateView(progress: 0.3, message: "Add a deadline in UNTIL.")
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .widgetBackground()
    }
}

struct CountdownWidget: Widget {
    let kind: String = "UNTILCountdownWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: CountdownWidgetProvider()) { entry in
            CountdownWidgetView(entry: entry)
                .environment(\.emberDate, entry.date)
                .widgetURL(widgetOpenURL("Countdowns"))
        }
        .configurationDisplayName("Countdown")
        .description("Days left until a deadline. Add one in UNTIL.")
        .supportedFamilies([.systemSmall])
    }
}

// MARK: - Next deadlines widget (Premium): the three nearest, as a list
struct DeadlinesWidgetEntry: TimelineEntry {
    let date: Date
    let rows: [(item: CountdownItem, days: Int)]
}

struct DeadlinesWidgetProvider: TimelineProvider {
    private func loadRows() -> [(item: CountdownItem, days: Int)] {
        guard let json = WidgetCacheReader.loadCountdownsJSON(),
              let data = json.data(using: .utf8),
              let list = try? JSONDecoder().decode([CountdownItem].self, from: data) else { return [] }
        return sortedCountdowns(list).prefix(3).map { (item: $0.0, days: $0.1) }
    }

    private var sampleRows: [(item: CountdownItem, days: Int)] {
        [
            (item: CountdownItem(id: "s1", title: "Launch day", date: galleryCountdownDate), days: 3),
            (item: CountdownItem(id: "s2", title: "Interview", date: galleryCountdownDate), days: 12),
            (item: CountdownItem(id: "s3", title: "Trip", date: galleryCountdownDate), days: 40),
        ]
    }

    func placeholder(in context: Context) -> DeadlinesWidgetEntry {
        DeadlinesWidgetEntry(date: Date(), rows: sampleRows)
    }

    func getSnapshot(in context: Context, completion: @escaping (DeadlinesWidgetEntry) -> Void) {
        let rows = loadRows()
        completion(DeadlinesWidgetEntry(date: Date(), rows: rows.isEmpty && context.isPreview ? sampleRows : rows))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<DeadlinesWidgetEntry>) -> Void) {
        let entry = DeadlinesWidgetEntry(date: Date(), rows: loadRows())
        // Days change at midnight.
        let nextUpdate = Calendar.current.date(byAdding: .day, value: 1, to: Calendar.current.startOfDay(for: Date())) ?? Date()
        completion(Timeline(entries: [entry], policy: .after(nextUpdate)))
    }
}

private func deadlineDaysText(_ days: Int) -> String {
    if days < 0 { return "Passed" }
    if days == 0 { return "Today" }
    return days == 1 ? "1 day" : "\(days) days"
}

private struct DeadlinesWidgetView: View {
    let entry: DeadlinesWidgetEntry

    var body: some View {
        Group {
            if !WidgetCacheReader.isPremium {
                PremiumLockedWidgetView(message: "Next deadlines is Premium.\nOpen UNTIL to upgrade.")
            } else if entry.rows.isEmpty {
                EmberEmptyStateView(progress: 0.3, message: "Add a deadline in UNTIL.")
            } else {
                VStack(alignment: .leading, spacing: 10) {
                    Text("NEXT DEADLINES")
                        .font(.system(size: 10, weight: .bold))
                        .tracking(1.2)
                        .foregroundColor(Design.grayLabel)
                        .lineLimit(1)
                    ForEach(Array(entry.rows.enumerated()), id: \.offset) { _, row in
                        HStack(spacing: 8) {
                            Text(row.item.title)
                                .font(.system(size: 15, weight: .semibold))
                                .foregroundColor(Design.lightText)
                                .lineLimit(1)
                            Spacer(minLength: 8)
                            Text(deadlineDaysText(row.days))
                                .font(.system(size: 13, weight: .medium, design: .rounded))
                                .foregroundColor(row.days <= 0 ? Design.percent : Design.grayLabel)
                                .lineLimit(1)
                        }
                    }
                    Spacer(minLength: 0)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                .padding(16)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .widgetBackground()
    }
}

struct DeadlinesWidget: Widget {
    let kind: String = "UNTILDeadlinesWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: DeadlinesWidgetProvider()) { entry in
            DeadlinesWidgetView(entry: entry)
                .environment(\.emberDate, entry.date)
                .widgetURL(widgetOpenURL(WidgetCacheReader.isPremium ? "Countdowns" : "Premium"))
        }
        .configurationDisplayName("Next deadlines")
        .description("Your next three deadlines, nearest first. Premium.")
        .supportedFamilies([.systemMedium])
    }
}

// MARK: - Hour Calculation Widget (tap to start/stop stopwatch)
private func formatHourCalculationElapsed(totalElapsedMs: Int64, startTimeMs: Int64, isRunning: Bool, now: Date) -> String {
    let nowMs = Int64(now.timeIntervalSince1970 * 1000)
    let totalMs: Int64 = totalElapsedMs + (isRunning && startTimeMs > 0 ? (nowMs - startTimeMs) : 0)
    let totalSec = max(0, totalMs / 1000)
    let h = totalSec / 3600
    let m = (totalSec % 3600) / 60
    let s = totalSec % 60
    return String(format: "%d:%02d:%02d", h, m, s)
}

/// Running: a system timer that counts up by itself. Stopped: the banked time.
@ViewBuilder
private func hourCalculationElapsedText(state: HourCalculationState, now: Date) -> some View {
    if state.isRunning && state.startTimeMs > 0 {
        // Backdate by the time already banked so the timer shows the running total.
        let origin = Date(timeIntervalSince1970: Double(state.startTimeMs - state.totalElapsedMs) / 1000)
        Text(origin, style: .timer)
    } else {
        Text(formatHourCalculationElapsed(totalElapsedMs: state.totalElapsedMs, startTimeMs: state.startTimeMs, isRunning: false, now: now))
    }
}

struct HourCalculationWidgetEntry: TimelineEntry {
    let date: Date
    let state: HourCalculationState?
}

struct HourCalculationWidgetProvider: TimelineProvider {
    private func loadState() -> HourCalculationState? {
        guard let json = WidgetCacheReader.loadHourCalculationJSON(),
              let data = json.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode(HourCalculationState.self, from: data)
    }

    private static let gallerySample = HourCalculationState(
        title: "Deep work", isRunning: false, startTimeMs: 0, totalElapsedMs: 4_980_000
    )

    func placeholder(in context: Context) -> HourCalculationWidgetEntry {
        HourCalculationWidgetEntry(date: Date(), state: Self.gallerySample)
    }

    func getSnapshot(in context: Context, completion: @escaping (HourCalculationWidgetEntry) -> Void) {
        let state = loadState()
        completion(HourCalculationWidgetEntry(
            date: Date(),
            state: context.isPreview && state == nil ? Self.gallerySample : state
        ))
    }

    /// One entry is enough: a running timer is drawn with `Text(_, style: .timer)`, which the
    /// system ticks by itself. (This used to build 60 per-second entries per refresh, which
    /// spends the widget's refresh budget for nothing.) Start/stop reload the timeline directly.
    func getTimeline(in context: Context, completion: @escaping (Timeline<HourCalculationWidgetEntry>) -> Void) {
        let now = Date()
        let entry = HourCalculationWidgetEntry(date: now, state: loadState())
        let refresh = Calendar.current.date(byAdding: .hour, value: 1, to: now) ?? now
        completion(Timeline(entries: [entry], policy: .after(refresh)))
    }
}

struct ToggleHourCalculationIntent: AppIntent {
    static var title: LocalizedStringResource = "Start or stop hour timer"
    static var openAppWhenRun: Bool { false }

    func perform() async throws -> some IntentResult {
        guard let json = WidgetCacheReader.loadHourCalculationJSON(),
              let data = json.data(using: .utf8),
              let decoded = try? JSONDecoder().decode(HourCalculationState.self, from: data) else {
            var newState = HourCalculationState(title: "Hour timer", isRunning: true, startTimeMs: Int64(Date().timeIntervalSince1970 * 1000), totalElapsedMs: 0)
            if let encoded = try? JSONEncoder().encode(newState), let newJson = String(data: encoded, encoding: .utf8) {
                WidgetCacheReader.writeHourCalculationJSON(newJson)
            }
            WidgetCenter.shared.reloadTimelines(ofKind: "UNTILHourCalculationWidget")
            return .result()
        }

        let nowMs = Int64(Date().timeIntervalSince1970 * 1000)
        let newTotalElapsed: Int64
        let newStartTimeMs: Int64
        let newIsRunning: Bool
        if decoded.isRunning {
            // Never bank negative time if the phone's clock was set back while it ran.
            newTotalElapsed = decoded.totalElapsedMs + max(0, nowMs - decoded.startTimeMs)
            newStartTimeMs = 0
            newIsRunning = false
        } else {
            newTotalElapsed = decoded.totalElapsedMs
            newStartTimeMs = nowMs
            newIsRunning = true
        }
        let newState = HourCalculationState(title: decoded.title, isRunning: newIsRunning, startTimeMs: newStartTimeMs, totalElapsedMs: newTotalElapsed)
        if let encoded = try? JSONEncoder().encode(newState), let newJson = String(data: encoded, encoding: .utf8) {
            WidgetCacheReader.writeHourCalculationJSON(newJson)
        }
        WidgetCenter.shared.reloadTimelines(ofKind: "UNTILHourCalculationWidget")
        return .result()
    }
}

private struct HourCalculationWidgetView: View {
    let entry: HourCalculationWidgetEntry

    var body: some View {
        Group {
            if let state = entry.state {
                Button(intent: ToggleHourCalculationIntent()) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text(state.title.isEmpty ? "Hour timer" : state.title)
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundColor(Design.lightText)
                            .lineLimit(1)
                        Spacer(minLength: 4)
                        hourCalculationElapsedText(state: state, now: entry.date)
                            .font(.system(size: 30, weight: .bold, design: .rounded))
                            .monospacedDigit()
                            .foregroundColor(Design.left)
                            .lineLimit(1)
                            .minimumScaleFactor(0.6)
                        Spacer(minLength: 4)
                        // Says what the tap will do, instead of a hint line.
                        HStack(spacing: 6) {
                            Image(systemName: state.isRunning ? "pause.fill" : "play.fill")
                                .font(.system(size: 11, weight: .bold))
                            Text(state.isRunning ? "Stop" : "Start")
                                .font(.system(size: 13, weight: .bold, design: .rounded))
                        }
                        .foregroundColor(.black.opacity(0.85))
                        .padding(.horizontal, 14)
                        .frame(height: 30)
                        .background(Capsule().fill(Design.passedDot))
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                    .padding(16)
                }
                .buttonStyle(.plain)
            } else {
                EmberEmptyStateView(progress: 0.3, message: "Set a title in UNTIL, then tap to start.")
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .widgetBackground()
    }
}

struct HourCalculationWidget: Widget {
    let kind: String = "UNTILHourCalculationWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: HourCalculationWidgetProvider()) { entry in
            HourCalculationWidgetView(entry: entry)
                .environment(\.emberDate, entry.date)
                .widgetURL(widgetOpenURL("HourCalculation"))
        }
        .configurationDisplayName("Hour calculation")
        .description("Tap to start or stop one timer. Set its title in UNTIL.")
        .supportedFamilies([.systemSmall])
    }
}

// MARK: - Widget Configurations
struct DayWidget: Widget {
    let kind: String = "UNTILDayWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: DayWidgetProvider()) { entry in
            DayWidgetView(entry: entry)
                .environment(\.emberDate, entry.date)
                .widgetURL(widgetOpenURL("DayDetail"))
        }
        .configurationDisplayName("Until Day")
        .description("See your day progress. Home screen and Lock Screen.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryInline, .accessoryCircular, .accessoryRectangular])
    }
}

struct MonthWidget: Widget {
    let kind: String = "UNTILMonthWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: MonthYearWidgetProvider()) { entry in
            MonthWidgetView(entry: entry)
                .environment(\.emberDate, entry.date)
                .widgetURL(widgetOpenURL("MonthDetail"))
        }
        .configurationDisplayName("Until Month")
        .description("See your month progress. Home screen and Lock Screen.")
        .supportedFamilies([.systemMedium, .accessoryInline, .accessoryCircular, .accessoryRectangular])
    }
}

struct YearWidget: Widget {
    let kind: String = "UNTILYearWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: MonthYearWidgetProvider()) { entry in
            YearWidgetView(entry: entry)
                .environment(\.emberDate, entry.date)
                .widgetURL(widgetOpenURL("YearDetail"))
        }
        .configurationDisplayName("Until Year")
        .description("See your year progress. Home screen and Lock Screen.")
        .supportedFamilies([.systemLarge, .accessoryInline, .accessoryCircular, .accessoryRectangular])
    }
}

struct LifeWidget: Widget {
    let kind: String = "UNTILLifeWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: MonthYearWidgetProvider()) { entry in
            LifeWidgetView(entry: entry)
                .environment(\.emberDate, entry.date)
                .widgetURL(widgetOpenURL("Life"))
        }
        .configurationDisplayName("Until Life")
        .description("See your life progress. Home screen and Lock Screen.")
        .supportedFamilies([.systemMedium, .accessoryInline, .accessoryCircular, .accessoryRectangular])
    }
}

// MARK: - Live Activity (Dynamic Island + Lock Screen)
// UNTILLiveActivityAttributes and the island button intents live in
// UNTIL/UNTILLiveActivityAttributes.swift (shared with the app target).
//
// Design rules for this section:
//  * Anything that changes every second (time left, progress, stopwatch) uses the
//    system's self-updating views (Text(timerInterval:), ProgressView(timerInterval:),
//    Text(_, style: .timer)). They tick with the app closed and cost no updates.
//  * No continuous animation. Live Activities are throttled by the system and a
//    30 fps timeline only burns battery. Changes animate through content transitions.
//  * One model feeds every region, so Lock Screen, expanded, compact and minimal
//    always agree.

/// What the island can show. Raw value is the string the app stores.
private enum IslandMode: String, CaseIterable {
    case day, month, year, life, dailyTasks, hourCalc, calm

    init(_ raw: String) {
        self = IslandMode(rawValue: raw) ?? .day
    }

    var title: String {
        switch self {
        case .day: return "Today"
        case .month: return "This month"
        case .year: return "This year"
        case .life: return "Your life"
        case .dailyTasks: return "Tasks"
        case .hourCalc: return "Hour timer"
        case .calm: return "Calm"
        }
    }

    /// Icon used on the small selector chips.
    var chipSymbol: String {
        switch self {
        case .day: return "sun.max.fill"
        case .month: return "calendar"
        case .year: return "globe.americas.fill"
        case .life: return "heart.fill"
        case .dailyTasks: return "checklist"
        case .hourCalc: return "timer"
        case .calm: return "wind"
        }
    }

    /// Sticker used on the selector chips.
    var chipEmoji: String {
        switch self {
        case .day: return "🌞"
        case .month: return "🌙"
        case .year: return "🌍"
        case .life: return "❤️"
        case .dailyTasks: return "✅"
        case .hourCalc: return "⏱️"
        case .calm: return "🌿"
        }
    }

    /// Month and Life are Premium in the app, so the island keeps them behind the paywall too.
    var requiresPremium: Bool {
        self == .month || self == .life
    }

    /// Screen in the app that matches this view (handled by `until://open/<Route>`).
    var route: String {
        switch self {
        case .day: return "DayDetail"
        case .month: return "MonthDetail"
        case .year: return "YearDetail"
        case .life: return "Life"
        case .dailyTasks: return "DailyTasks"
        case .hourCalc: return "HourCalculation"
        case .calm: return "Pause"
        }
    }
}

/// Green → amber → red, mirrors the app's `getProgressColor`.
private func islandProgressColor(_ progress: Double) -> Color {
    let p = max(0, min(1, progress))
    let start = (r: 0x22 / 255.0, g: 0xC5 / 255.0, b: 0x5E / 255.0)
    let mid = (r: 0xF5 / 255.0, g: 0x9E / 255.0, b: 0x0B / 255.0)
    let end = (r: 0xEF / 255.0, g: 0x44 / 255.0, b: 0x44 / 255.0)
    let from: (r: Double, g: Double, b: Double)
    let to: (r: Double, g: Double, b: Double)
    let t: Double
    if p <= 0.5 {
        from = start; to = mid; t = p * 2
    } else {
        from = mid; to = end; t = (p - 0.5) * 2
    }
    return Color(
        red: from.r + (to.r - from.r) * t,
        green: from.g + (to.g - from.g) * t,
        blue: from.b + (to.b - from.b) * t
    )
}

private func islandColor(_ hex: UInt32) -> Color {
    Color(
        red: Double((hex >> 16) & 0xFF) / 255,
        green: Double((hex >> 8) & 0xFF) / 255,
        blue: Double(hex & 0xFF) / 255
    )
}

/// Emoji stickers. Every view has three packs; tapping the sticker moves to the next pack.
/// The sticker itself follows the state (time of day, season, tasks done, minutes focused).
private enum IslandStickers {
    static let packCount = 3

    private static let table: [IslandMode: [[String]]] = [
        .day: [
            ["🌙", "🌅", "🌞", "🌤️", "🌇", "🌌"],
            ["😴", "🐓", "😎", "🧋", "🌆", "🦉"],
            ["🌌", "🛰️", "🚀", "🪐", "☄️", "🌠"],
        ],
        .month: [
            ["🌑", "🌒", "🌓", "🌔", "🌕"],
            ["🌱", "🌿", "🪴", "🌳", "🍎"],
            ["🛸", "🚀", "🪐", "🌍", "☄️"],
        ],
        .year: [
            ["❄️", "🌱", "🌸", "☀️", "🍂"],
            ["🎆", "🎈", "🎉", "🏖️", "🎄"],
            ["🐻", "🐣", "🐝", "🦋", "🍁"],
        ],
        .life: [
            ["👶", "🧒", "🧑", "🧔", "👴"],
            ["🌱", "🌿", "🌲", "🌳", "🍂"],
            ["💗", "💖", "❤️", "🧡", "💛"],
        ],
        .dailyTasks: [
            ["📝", "🚀", "🔥", "⭐️", "🏆"],
            ["🥱", "🙂", "😃", "🤩", "🥳"],
            ["🌑", "🌓", "🌕", "✨", "🎉"],
        ],
        .hourCalc: [
            ["🌱", "🔥", "⚡️", "🚀", "🏆"],
            ["😌", "😤", "💪", "🦾", "🦸"],
            ["⏳", "⌛️", "🔥", "💥", "⚡️"],
        ],
        .calm: [
            ["🌫️", "🍃", "🌿", "🌸", "🪷"],
            ["😮‍💨", "🙂", "😌", "😊", "🧘"],
            ["🌊", "🫧", "💧", "🐚", "🌅"],
        ],
    ]

    static func emoji(_ mode: IslandMode, pack: Int, stage: Int) -> String {
        guard let packs = table[mode] else { return "✨" }
        let list = packs[max(0, min(packs.count - 1, pack))]
        return list[max(0, min(list.count - 1, stage))]
    }
}

private struct IslandModel {
    let state: UNTILLiveActivityAttributes.ContentState
    let isStale: Bool
    var isPremium: Bool { state.isPremium }

    var mode: IslandMode { IslandMode(state.activeWidget) }

    /// Pause at a glance, from the state the app last sent. Counts only.
    var calm: CalmGlance {
        CalmGlance(recent: state.calmRecent ?? [:], goalSeconds: state.calmGoalSeconds ?? 180, level: state.calmLevel ?? "settling")
    }

    /// Views offered on the selector. Life needs a birth date.
    var availableModes: [IslandMode] {
        IslandMode.allCases.filter { $0 != .life || state.lifeProgress != nil || state.lifePercent != nil }
    }

    var progress: Double {
        switch mode {
        case .day: return state.dayProgress
        case .month: return state.monthProgress
        case .year: return state.yearProgress
        case .life: return state.lifeProgress ?? Double(state.lifePercent ?? 0) / 100.0
        case .dailyTasks:
            return state.dailyTasksTotal > 0
                ? Double(state.dailyTasksCompleted) / Double(state.dailyTasksTotal)
                : 0
        case .hourCalc: return 0
        case .calm: return calm.progress(Date())
        }
    }

    // MARK: Look

    var pack: Int { max(0, min(IslandStickers.packCount - 1, state.stickerPack ?? 0)) }

    /// Which sticker of the pack fits right now.
    var stage: Int {
        switch mode {
        case .day:
            let p = state.dayProgress
            if p < 0.23 { return 0 }
            if p < 0.33 { return 1 }
            if p < 0.55 { return 2 }
            if p < 0.72 { return 3 }
            if p < 0.85 { return 4 }
            return 5
        case .month:
            return min(4, Int(state.monthProgress * 5))
        case .year:
            switch Calendar.current.component(.month, from: Date()) {
            case 12, 1, 2: return 0
            case 3, 4: return 1
            case 5: return 2
            case 6, 7, 8: return 3
            default: return 4
            }
        case .life:
            let p = progress
            if p < 0.12 { return 0 }
            if p < 0.30 { return 1 }
            if p < 0.55 { return 2 }
            if p < 0.78 { return 3 }
            return 4
        case .dailyTasks:
            let total = state.dailyTasksTotal
            let done = state.dailyTasksCompleted
            if total == 0 { return 0 }
            if done >= total { return 4 }
            let ratio = Double(done) / Double(total)
            if ratio < 0.4 { return 1 }
            if ratio < 0.8 { return 2 }
            return 3
        case .hourCalc:
            let minutes = elapsedMinutes
            if minutes < 10 { return 0 }
            if minutes < 30 { return 1 }
            if minutes < 60 { return 2 }
            if minutes < 120 { return 3 }
            return 4
        case .calm:
            let p = calm.progress(Date())
            if calm.goalReached(Date()) { return 4 }
            if p >= 0.8 { return 3 }
            if p >= 0.5 { return 2 }
            return p > 0 ? 1 : 0
        }
    }

    var sticker: String { IslandStickers.emoji(mode, pack: pack, stage: stage) }

    /// Main glow colour and a second one for gradients.
    private var palette: (Color, Color) {
        switch mode {
        case .day:
            let sky: [UInt32] = [0x818CF8, 0xFB7185, 0xFBBF24, 0xF59E0B, 0xF97316, 0x818CF8]
            return (islandColor(sky[min(sky.count - 1, stage)]), islandColor(0xA78BFA))
        case .month: return (islandColor(0x2ED3C6), islandColor(0x60A5FA))
        case .year: return (islandColor(0x60A5FA), islandColor(0xA78BFA))
        case .life: return (islandColor(0xFB7185), islandColor(0xF59E0B))
        case .dailyTasks: return (islandColor(0x4ADE80), islandColor(0x2ED3C6))
        case .hourCalc: return (islandColor(0xBB86FC), islandColor(0x22D3EE))
        case .calm: return (calm.goalReached(Date()) ? islandColor(0xF2C48D) : islandColor(0x2FB6B0), islandColor(0x7FE6DA))
        }
    }

    var accent: Color { palette.0 }
    var accent2: Color { palette.1 }

    // MARK: Text

    var title: String { mode == .hourCalc ? (state.hourCalcTitle.isEmpty ? "Hour timer" : state.hourCalcTitle) : mode.title }

    /// Short on purpose: the expanded island gives this line very little room.
    var subtitle: String {
        switch mode {
        case .day:
            return "Left today"
        case .month:
            // The counts already include today, so "passed" is today's day number.
            return "Day \(state.monthDaysPassed) of \(state.monthDaysPassed + state.monthDaysLeft)"
        case .year:
            return "Day \(state.yearDaysPassed) of \(state.yearDaysPassed + state.yearDaysLeft)"
        case .life:
            return "Left in life"
        case .dailyTasks:
            return state.dailyTasksTotal == 0
                ? "No tasks yet"
                : "\(state.dailyTasksCompleted) of \(state.dailyTasksTotal) done"
        case .hourCalc:
            return state.hourCalcIsRunning ? "Running" : "Paused"
        case .calm:
            return "\(calm.todayMinutes(Date())) of \(calm.goalMinutes) min today"
        }
    }

    /// Share left, shown top right. Nil when a percentage makes no sense.
    var trailingMetric: String? {
        switch mode {
        case .day: return "\(state.dayPercentLeft)%"
        case .month: return "\(max(0, 100 - state.monthPercent))%"
        case .year: return "\(max(0, 100 - state.yearPercent))%"
        case .life: return "\(max(0, 100 - (state.lifePercent ?? Int(progress * 100))))%"
        case .dailyTasks:
            return state.dailyTasksTotal == 0 ? nil : "\(state.dailyTasksCompleted)/\(state.dailyTasksTotal)"
        case .hourCalc: return nil
        case .calm: return "\(calm.todayMinutes(Date()))/\(calm.goalMinutes)"
        }
    }

    var deepLink: URL {
        URL(string: "until://open/\(mode.route)") ?? URL(string: "until://")!
    }

    // MARK: Time

    var dayStart: Date {
        if let start = state.startOfDay { return Date(timeIntervalSince1970: Double(start) / 1000) }
        return Calendar.current.startOfDay(for: Date())
    }

    var dayEnd: Date {
        if let end = state.endOfDay { return Date(timeIntervalSince1970: Double(end) / 1000) }
        let cal = Calendar.current
        return cal.date(byAdding: .day, value: 1, to: cal.startOfDay(for: Date())) ?? Date()
    }

    /// Start of the current run, backdated by time already banked.
    var stopwatchOrigin: Date {
        let start = state.hourCalcStartMs ?? Int64(Date().timeIntervalSince1970 * 1000)
        return Date(timeIntervalSince1970: Double(start - state.hourCalcElapsedMs) / 1000)
    }

    /// Same shape as the running timer (m:ss, then h:mm:ss from one hour), so the width does not
    /// jump on pause.
    var stoppedStopwatchText: String {
        let total = max(0, state.hourCalcElapsedMs / 1000)
        let h = total / 3600, m = (total % 3600) / 60, sec = total % 60
        return h > 0 ? String(format: "%d:%02d:%02d", h, m, sec) : String(format: "%d:%02d", m, sec)
    }

    var elapsedMinutes: Double {
        var ms = Double(state.hourCalcElapsedMs)
        if state.hourCalcIsRunning, let start = state.hourCalcStartMs {
            ms = Double(Int64(Date().timeIntervalSince1970 * 1000) - start + state.hourCalcElapsedMs)
        }
        return max(0, ms) / 60000
    }

    /// Share of the current hour, as of the last update.
    var hourFractionNow: Double {
        let hourMs = 3_600_000.0
        var ms = Double(state.hourCalcElapsedMs)
        if state.hourCalcIsRunning, let start = state.hourCalcStartMs {
            ms += max(0, Double(Int64(Date().timeIntervalSince1970 * 1000) - start))
        }
        return ms.truncatingRemainder(dividingBy: hourMs) / hourMs
    }

    /// Timer text asks for all the width it can get, so the compact island has to pin it.
    var compactUsesTimer: Bool {
        switch mode {
        case .day: return dayEnd > Date()
        case .hourCalc: return state.hourCalcIsRunning
        default: return false
        }
    }

    // MARK: Hero number

    var staticDaysText: String {
        switch mode {
        case .month: return "\(state.monthDaysLeft)"
        case .year: return "\(state.yearDaysLeft)"
        case .life:
            // Round half up, like the widgets, so 48.25 reads 48.3 everywhere.
            let years = (Double(state.remainingDaysLife ?? 0) / 365.25 * 10).rounded() / 10
            return String(format: "%.1f", years)
        case .dailyTasks:
            if state.dailyTasksTotal == 0 { return "No tasks" }
            if state.dailyTasksCompleted >= state.dailyTasksTotal { return "All done" }
            return "\(state.dailyTasksCompleted) of \(state.dailyTasksTotal)"
        case .calm: return "\(calm.todayMinutes(Date())) of \(calm.goalMinutes)"
        default: return ""
        }
    }

    var staticUnit: String {
        switch mode {
        case .month, .year: return " days left"
        case .life: return " years left"
        case .dailyTasks:
            if state.dailyTasksTotal == 0 { return " yet" }
            if state.dailyTasksCompleted >= state.dailyTasksTotal { return "" }
            return " done"
        case .calm: return " min"
        default: return ""
        }
    }

    // MARK: Bars

    /// A bar for one stretch of time: full once it is over, empty before it starts, and filled to
    /// the share elapsed while it runs. Bars are drawn from the state at each update. A
    /// self-advancing `ProgressView(timerInterval:)` looks nicer but kept the renderer busy
    /// (about 7x the CPU of a plain bar), and these bars move less than a pixel a minute.
    private func bandPiece(id: Int, from: Date, to: Date, color: Color) -> IslandBand.Piece {
        let now = Date()
        let share = now.timeIntervalSince(from) / max(1, to.timeIntervalSince(from))
        return IslandBand.Piece(id: id, fraction: min(1, max(0, share)), color: color)
    }

    /// Six four-hour stretches of the day, coloured like the sky.
    var daySegments: [IslandBand.Piece] {
        let sky: [UInt32] = [0x4F46E5, 0x7C3AED, 0xFB7185, 0xFBBF24, 0xF97316, 0x6366F1]
        let start = dayStart
        return (0..<6).map { i in
            let from = start.addingTimeInterval(Double(i) * 4 * 3600)
            return bandPiece(id: i, from: from, to: from.addingTimeInterval(4 * 3600), color: islandColor(sky[i]))
        }
    }

    /// One block per week of the month. Redrawn whenever the island updates; a week moves slowly.
    var weekSegments: [IslandBand.Piece] {
        let cal = Calendar.current
        let now = Date()
        guard let month = cal.dateInterval(of: .month, for: now) else { return [] }
        let days = cal.range(of: .day, in: .month, for: now)?.count ?? 30
        let weeks = Int(ceil(Double(days) / 7.0))
        let colors: [UInt32] = [0x2ED3C6, 0x34D399, 0x60A5FA, 0x818CF8, 0xA78BFA]
        return (0..<weeks).map { i in
            let from = cal.date(byAdding: .day, value: i * 7, to: month.start) ?? month.start
            let to = min(month.end, cal.date(byAdding: .day, value: (i + 1) * 7, to: month.start) ?? month.end)
            return bandPiece(id: i, from: from, to: max(from, to), color: islandColor(colors[min(colors.count - 1, i)]))
        }
    }

    /// One block per quarter, winter to autumn. Redrawn whenever the island updates.
    var quarterSegments: [IslandBand.Piece] {
        let cal = Calendar.current
        let now = Date()
        let year = cal.component(.year, from: now)
        guard let yearInterval = cal.dateInterval(of: .year, for: now) else { return [] }
        let colors: [UInt32] = [0x60A5FA, 0x34D399, 0xFBBF24, 0xF97316]
        return (0..<4).map { q in
            let from = cal.date(from: DateComponents(year: year, month: 1 + q * 3, day: 1)) ?? yearInterval.start
            let to = q == 3
                ? yearInterval.end
                : (cal.date(from: DateComponents(year: year, month: 1 + (q + 1) * 3, day: 1)) ?? yearInterval.end)
            return bandPiece(id: q, from: from, to: max(from, to), color: islandColor(colors[q]))
        }
    }
}

// MARK: Pieces

private enum IslandMetrics {
    /// Every view's artwork gets the same box, so switching views never resizes the island.
    static let visualHeight: CGFloat = 50
    static let chipHeight: CGFloat = 26
    static let chipMaxWidth: CGFloat = 48
}

/// Emoji sticker on a soft glow. Tappable where it is wrapped in `IslandStickerButton`.
private struct IslandSticker: View {
    let emoji: String
    let accent: Color
    var size: CGFloat = 34
    var glow = true

    var body: some View {
        ZStack {
            if glow {
                Circle()
                    .fill(
                        RadialGradient(
                            colors: [accent.opacity(0.55), accent.opacity(0)],
                            center: .center,
                            startRadius: 0,
                            endRadius: size * 0.9
                        )
                    )
                    .frame(width: size * 1.8, height: size * 1.8)
            }
            Circle()
                .fill(accent.opacity(0.16))
                .overlay(Circle().strokeBorder(accent.opacity(0.6), lineWidth: 1))
                .frame(width: size, height: size)
            Text(emoji)
                .font(.system(size: size * 0.56))
        }
        .frame(width: size, height: size)
    }
}

private struct IslandStickerButton: View {
    let model: IslandModel
    var size: CGFloat = 34

    var body: some View {
        Button(intent: CycleIslandStickerIntent()) {
            IslandSticker(emoji: model.sticker, accent: model.accent, size: size)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Change sticker")
    }
}

/// Sticker, title and one short line. Long titles (a renamed timer) are cut, never pushed out.
private struct IslandHeading: View {
    let model: IslandModel
    var stickerSize: CGFloat = 32
    var titleSize: CGFloat = 15

    var body: some View {
        HStack(spacing: 8) {
            IslandStickerButton(model: model, size: stickerSize)
            VStack(alignment: .leading, spacing: 1) {
                Text(model.title)
                    .font(.system(size: titleSize, weight: .semibold))
                    .foregroundColor(Design.lightText)
                    .lineLimit(1)
                    .truncationMode(.tail)
                Text(model.subtitle)
                    .font(.system(size: titleSize - 3))
                    .foregroundColor(model.accent.opacity(0.9))
                    .lineLimit(1)
                    .minimumScaleFactor(0.85)
            }
        }
    }
}

/// Top right of the Lock Screen card and the expanded island: the share left.
private struct IslandTrailing: View {
    let model: IslandModel
    var showCaption = false

    var body: some View {
        if let metric = model.trailingMetric {
            VStack(alignment: .trailing, spacing: 0) {
                Text(metric)
                    .font(.system(size: showCaption ? 22 : 18, weight: .bold, design: .rounded))
                    .foregroundColor(model.accent)
                    .shadow(color: model.accent.opacity(0.7), radius: 6)
                    .monospacedDigit()
                    .lineLimit(1)
                    .contentTransition(.numericText())
                if showCaption {
                    Text(model.mode == .dailyTasks ? "done" : (model.mode == .calm ? "min" : "left"))
                        .font(.system(size: 10, weight: .medium))
                        .foregroundColor(Design.grayLabel)
                }
            }
            .fixedSize()
        }
    }
}

/// The big number: live countdown, live stopwatch, or the day counts. Glows in the view's colour.
private struct IslandHeroText: View {
    let model: IslandModel
    var size: CGFloat = 30
    var alignment: Alignment = .center

    var body: some View {
        content
            .font(.system(size: size, weight: .bold, design: .rounded))
            .monospacedDigit()
            .foregroundColor(.white)
            .lineLimit(1)
            .minimumScaleFactor(0.5)
            .multilineTextAlignment(alignment == .center ? .center : .leading)
            .frame(maxWidth: .infinity, alignment: alignment)
            .frame(height: size * 1.15)
            .background(alignment: alignment) { glow }
    }

    /// A soft pool of light behind the number. It is drawn once; a shadow on the number itself
    /// would be redrawn every second while the number ticks.
    private var glow: some View {
        Circle()
            .fill(
                RadialGradient(
                    colors: [model.accent.opacity(0.38), model.accent.opacity(0)],
                    center: .center,
                    startRadius: 0,
                    endRadius: size * 1.2
                )
            )
            .frame(width: size * 2.4, height: size * 2.4)
            .scaleEffect(x: 2.4, y: 0.75)
            .allowsHitTesting(false)
    }

    @ViewBuilder
    private var content: some View {
        switch model.mode {
        case .day:
            let now = Date()
            if model.dayEnd > now {
                Text(timerInterval: now...model.dayEnd, pauseTime: nil, countsDown: true, showsHours: true)
            } else {
                Text("0:00:00")
            }
        case .hourCalc:
            if model.state.hourCalcIsRunning {
                // The date style ticks by itself without walking a schedule from the start
                // time, so a timer left running for days stays cheap.
                Text(model.stopwatchOrigin, style: .timer)
            } else {
                Text(model.stoppedStopwatchText)
            }
        default:
            (Text(model.staticDaysText)
                + Text(model.staticUnit)
                .font(.system(size: size * 0.45, weight: .semibold, design: .rounded))
                .foregroundColor(Design.grayLabel))
                .contentTransition(.numericText())
        }
    }
}

/// A row of glowing bars, each filled to a fixed share.
private struct IslandBand: View {
    struct Piece: Identifiable {
        let id: Int
        let fraction: Double
        let color: Color
    }

    let pieces: [Piece]
    var height: CGFloat = 8
    /// Optional sticker at the start of each bar.
    var badges: [String] = []

    var body: some View {
        HStack(spacing: 3) {
            ForEach(pieces) { piece in
                bar(piece)
                    .overlay(alignment: .leading) {
                        if piece.id < badges.count {
                            Text(badges[piece.id])
                                .font(.system(size: height * 0.72))
                                .padding(.leading, 3)
                        }
                    }
            }
        }
        .frame(height: height)
    }

    private func bar(_ piece: Piece) -> some View {
        let share = CGFloat(min(1, max(0, piece.fraction)))
        return GeometryReader { geo in
            ZStack(alignment: .leading) {
                Capsule().fill(Color.white.opacity(0.10))
                Capsule()
                    .fill(piece.color)
                    .frame(width: share > 0 ? max(height, geo.size.width * share) : 0)
            }
        }
        .frame(height: height)
        .shadow(color: piece.fraction > 0 ? piece.color.opacity(0.55) : .clear, radius: 4)
    }
}

// MARK: Artwork, one per view

/// Today: the sky as six four-hour stretches under a glowing countdown.
private struct IslandDayArt: View {
    let model: IslandModel

    var body: some View {
        VStack(spacing: 6) {
            IslandHeroText(model: model, size: 28)
            IslandBand(pieces: model.daySegments, height: 8)
        }
    }
}

/// Month: one block per week.
private struct IslandMonthArt: View {
    let model: IslandModel

    var body: some View {
        VStack(spacing: 6) {
            IslandHeroText(model: model, size: 28)
            IslandBand(pieces: model.weekSegments, height: 8)
        }
    }
}

/// Year: four quarters, each wearing its season sticker.
private struct IslandYearArt: View {
    let model: IslandModel

    var body: some View {
        VStack(spacing: 6) {
            IslandHeroText(model: model, size: 26)
            IslandBand(
                pieces: model.quarterSegments,
                height: 14,
                badges: ["❄️", "🌱", "☀️", "🍂"]
            )
        }
    }
}

/// Life: one long track with a glowing heart at the share lived.
private struct IslandLifeArt: View {
    let model: IslandModel

    var body: some View {
        VStack(spacing: 4) {
            IslandHeroText(model: model, size: 28)
            GeometryReader { geo in
                let width = geo.size.width
                let share = CGFloat(min(1, max(0, model.progress)))
                let x = min(width - 9, max(9, width * share))
                ZStack(alignment: .leading) {
                    Capsule().fill(Color.white.opacity(0.10)).frame(height: 8)
                    Capsule()
                        .fill(LinearGradient(colors: [model.accent2, model.accent], startPoint: .leading, endPoint: .trailing))
                        .frame(width: max(8, width * share), height: 8)
                        .shadow(color: model.accent.opacity(0.7), radius: 5)
                    Text("❤️")
                        .font(.system(size: 14))
                        .shadow(color: model.accent, radius: 6)
                        .position(x: x, y: geo.size.height / 2)
                }
            }
            .frame(height: 14)
        }
    }
}

/// Tasks: one cell per task, green and glowing when done.
private struct IslandTasksArt: View {
    let model: IslandModel

    var body: some View {
        let total = model.state.dailyTasksTotal
        let done = model.state.dailyTasksCompleted
        let cells = max(1, min(total == 0 ? 6 : total, 10))
        let filled = total == 0 ? 0 : Int((Double(done) / Double(max(1, total)) * Double(cells)).rounded())
        VStack(spacing: 6) {
            IslandHeroText(model: model, size: 28)
            HStack(spacing: 4) {
                ForEach(0..<cells, id: \.self) { i in
                    cell(isDone: i < filled)
                }
            }
            .frame(height: 12)
        }
    }

    private func cell(isDone: Bool) -> some View {
        RoundedRectangle(cornerRadius: 4, style: .continuous)
            .fill(
                isDone
                    ? AnyShapeStyle(LinearGradient(colors: [model.accent, model.accent2], startPoint: .top, endPoint: .bottom))
                    : AnyShapeStyle(Color.white.opacity(0.10))
            )
            .overlay(
                Image(systemName: "checkmark")
                    .font(.system(size: 7, weight: .heavy))
                    .foregroundColor(Color.black.opacity(0.7))
                    .opacity(isDone ? 1 : 0)
            )
            .shadow(color: isDone ? model.accent.opacity(0.6) : .clear, radius: 4)
    }
}

/// Calm: today's minutes, this week's dots, and a round Breathe button that starts the quick calm.
private struct IslandCalmArt: View {
    let model: IslandModel

    var body: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 8) {
                IslandHeroText(model: model, size: 28, alignment: .leading)
                weekDots
            }
            // A Link, not a button: it opens the app on the one-minute quick calm.
            if let url = URL(string: "until://open/PauseNow") {
                Link(destination: url) {
                    ZStack {
                        Circle().fill(model.accent.opacity(0.18))
                        Circle().strokeBorder(model.accent, lineWidth: 2.5)
                        Image(systemName: "wind")
                            .font(.system(size: 17, weight: .bold))
                            .foregroundColor(.white)
                    }
                    .frame(width: 42, height: 42)
                    .shadow(color: model.accent.opacity(0.7), radius: 6)
                }
                .accessibilityLabel("Breathe for one minute")
            }
        }
    }

    private var weekDots: some View {
        let week = model.calm.week(Date())
        let today = model.calm.todayIndex(Date())
        return HStack(spacing: 7) {
            ForEach(0..<7, id: \.self) { i in
                Circle()
                    .fill(week[i] ? model.accent : Color.white.opacity(0.12))
                    .overlay(Circle().strokeBorder(i == today ? Color.white.opacity(0.85) : .clear, lineWidth: 1.2))
                    .frame(width: 9, height: 9)
            }
        }
        .accessibilityHidden(true)
    }
}

/// Hour timer: glowing clock, a bar for the current hour, and round controls.
private struct IslandTimerArt: View {
    let model: IslandModel

    var body: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 6) {
                IslandHeroText(model: model, size: 30, alignment: .leading)
                hourBar
            }
            controls
        }
    }

    @ViewBuilder
    private var hourBar: some View {
        IslandBand(
            pieces: [IslandBand.Piece(id: 0, fraction: model.hourFractionNow, color: model.state.hourCalcIsRunning ? model.accent2 : model.accent)],
            height: 8
        )
    }

    private var controls: some View {
        HStack(spacing: 8) {
            Button(intent: ToggleIslandTimerIntent()) {
                ZStack {
                    Circle().fill(model.accent.opacity(0.18))
                    Circle().strokeBorder(model.accent, lineWidth: 2.5)
                    Image(systemName: model.state.hourCalcIsRunning ? "pause.fill" : "play.fill")
                        .font(.system(size: 16, weight: .bold))
                        .foregroundColor(.white)
                }
                .frame(width: 42, height: 42)
                .shadow(color: model.accent.opacity(0.7), radius: 6)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(model.state.hourCalcIsRunning ? "Pause hour timer" : "Start hour timer")

            Button(intent: ResetIslandTimerIntent()) {
                ZStack {
                    Circle().fill(Color.white.opacity(0.10))
                    Image(systemName: "arrow.counterclockwise")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundColor(.white)
                }
                .frame(width: 36, height: 36)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Reset hour timer")
        }
        .fixedSize()
    }
}

/// Picks the artwork for the current view, inside a box of fixed height.
private struct IslandArt: View {
    let model: IslandModel

    var body: some View {
        Group {
            switch model.mode {
            case .day: IslandDayArt(model: model)
            case .month: IslandMonthArt(model: model)
            case .year: IslandYearArt(model: model)
            case .life: IslandLifeArt(model: model)
            case .dailyTasks: IslandTasksArt(model: model)
            case .hourCalc: IslandTimerArt(model: model)
            case .calm: IslandCalmArt(model: model)
            }
        }
        .frame(maxWidth: .infinity)
        .frame(height: IslandMetrics.visualHeight)
    }
}

/// Tappable view selector. Real buttons on iOS 17+: they switch the island without opening the app.
/// Chips share the width, so the row fits any phone.
private struct IslandChips: View {
    let model: IslandModel

    var body: some View {
        HStack(spacing: 6) {
            ForEach(model.availableModes, id: \.self) { mode in
                chip(mode)
            }
        }
        .frame(maxWidth: .infinity)
        .frame(height: IslandMetrics.chipHeight)
    }

    @ViewBuilder
    private func chip(_ mode: IslandMode) -> some View {
        let selected = mode == model.mode
        if mode.requiresPremium && !model.isPremium {
            // Premium views open the paywall instead of switching.
            Link(destination: URL(string: "until://open/Premium") ?? URL(string: "until://")!) {
                ZStack(alignment: .topTrailing) {
                    Text(mode.chipEmoji)
                        .font(.system(size: 14))
                        .opacity(0.4)
                        .frame(maxWidth: IslandMetrics.chipMaxWidth)
                        .frame(height: IslandMetrics.chipHeight)
                        .background(Capsule().fill(Color.white.opacity(0.06)))
                    Image(systemName: "lock.fill")
                        .font(.system(size: 7, weight: .bold))
                        .foregroundColor(Design.grayLabel)
                        .padding(.top, 3)
                        .padding(.trailing, 6)
                }
                .frame(maxWidth: IslandMetrics.chipMaxWidth)
            }
            .accessibilityLabel("\(mode.title), Premium")
        } else {
            Button(intent: SwitchIslandModeIntent(mode: mode.rawValue)) {
                Text(mode.chipEmoji)
                    .font(.system(size: 14))
                    .frame(maxWidth: IslandMetrics.chipMaxWidth)
                    .frame(height: IslandMetrics.chipHeight)
                    .background(Capsule().fill(selected ? model.accent.opacity(0.30) : Color.white.opacity(0.08)))
                    .overlay(Capsule().strokeBorder(selected ? model.accent : Color.clear, lineWidth: 1.2))
                    .shadow(color: selected ? model.accent.opacity(0.7) : .clear, radius: 5)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(mode.title)
            .accessibilityAddTraits(selected ? .isSelected : [])
        }
    }
}

// MARK: Regions

private struct IslandLockScreenView: View {
    let model: IslandModel

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 10) {
                IslandHeading(model: model, stickerSize: 38, titleSize: 15)
                    .layoutPriority(1)
                Spacer(minLength: 8)
                IslandTrailing(model: model)
            }
            IslandArt(model: model)
            IslandChips(model: model)
            if model.isStale {
                Text("Open UNTIL to refresh")
                    .font(.system(size: 11))
                    .foregroundColor(Design.grayLabel)
            }
        }
        .padding(16)
        .background(alignment: .topLeading) {
            RadialGradient(
                colors: [model.accent.opacity(0.30), model.accent.opacity(0)],
                center: .topLeading,
                startRadius: 0,
                endRadius: 240
            )
        }
        .activityBackgroundTint(Color.black.opacity(0.92))
        .activitySystemActionForegroundColor(Design.lightText)
    }
}

private struct IslandExpandedLeading: View {
    let model: IslandModel

    var body: some View {
        IslandHeading(model: model, stickerSize: 30, titleSize: 14)
            .frame(maxWidth: 170, alignment: .leading)
    }
}

private struct IslandExpandedTrailing: View {
    let model: IslandModel

    var body: some View {
        IslandTrailing(model: model, showCaption: true)
    }
}

private struct IslandExpandedBottom: View {
    let model: IslandModel

    var body: some View {
        VStack(spacing: 6) {
            IslandArt(model: model)
            IslandChips(model: model)
        }
    }
}

private struct IslandCompactTrailing: View {
    let model: IslandModel

    var body: some View {
        if model.compactUsesTimer {
            label.frame(width: 58, alignment: .trailing)
        } else {
            label.fixedSize()
        }
    }

    private var label: some View {
        Group {
            switch model.mode {
            case .day:
                let now = Date()
                if model.dayEnd > now {
                    Text(timerInterval: now...model.dayEnd, pauseTime: nil, countsDown: true, showsHours: true)
                } else {
                    Text("0:00")
                }
            case .hourCalc:
                if model.state.hourCalcIsRunning {
                    Text(model.stopwatchOrigin, style: .timer)
                } else {
                    Text(model.stoppedStopwatchText)
                }
            case .month: Text("\(model.state.monthDaysLeft)d")
            case .year: Text("\(model.state.yearDaysLeft)d")
            case .life: Text(model.trailingMetric ?? "")
            case .dailyTasks:
                Text("\(max(0, model.state.dailyTasksTotal - model.state.dailyTasksCompleted))")
            case .calm:
                Text("\(model.calm.todayMinutes(Date()))m")
            }
        }
        .font(.system(size: 13, weight: .bold, design: .rounded))
        .monospacedDigit()
        .foregroundColor(model.accent)
        .lineLimit(1)
        .minimumScaleFactor(0.7)
        .multilineTextAlignment(.trailing)
        .contentTransition(.numericText())
    }
}

/// Smallest form: the sticker inside a progress ring.
private struct IslandMinimal: View {
    let model: IslandModel

    var body: some View {
        ZStack {
            Circle().stroke(model.accent.opacity(0.25), lineWidth: 2)
            Circle()
                .trim(from: 0, to: max(0.04, min(1, model.progress)))
                .stroke(model.accent, style: StrokeStyle(lineWidth: 2, lineCap: .round))
                .rotationEffect(.degrees(-90))
            Text(model.sticker)
                .font(.system(size: 9))
        }
        .frame(width: 20, height: 20)
    }
}

struct UNTILLiveActivityWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: UNTILLiveActivityAttributes.self) { context in
            let model = IslandModel(state: context.state, isStale: context.isStale)
            return IslandLockScreenView(model: model)
                .widgetURL(model.deepLink)
        } dynamicIsland: { context in
            let model = IslandModel(state: context.state, isStale: context.isStale)
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    IslandExpandedLeading(model: model)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    IslandExpandedTrailing(model: model)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    IslandExpandedBottom(model: model)
                }
            } compactLeading: {
                IslandSticker(emoji: model.sticker, accent: model.accent, size: 22, glow: false)
            } compactTrailing: {
                IslandCompactTrailing(model: model)
            } minimal: {
                IslandMinimal(model: model)
            }
            .keylineTint(model.accent)
            .widgetURL(model.deepLink)
        }
    }
}

// MARK: - Pause at a glance (Breathe widget and the island's Calm view)
//
// Calm minutes, the daily goal and the level: counts only, never how anyone felt. The app writes the
// last two weeks keyed by date, so a widget that has not been refreshed since yesterday still reads the
// right day by itself. Rules mirror features/pause/domain (calmMinutes, goalReached, weekDays, levels).
struct CalmGlance {
    let recent: [String: Int]
    let goalSeconds: Int
    let level: String

    /// A practice shorter than this does not count towards a dot (same as the app).
    static let minCountedSeconds = 20
    static let empty = CalmGlance(recent: [:], goalSeconds: 180, level: "settling")
    static let sample = CalmGlance(recent: ["sample": 0], goalSeconds: 180, level: "steady")

    private struct Raw: Decodable {
        let recent: [String: Int]?
        let goalSeconds: Int?
        let level: String?
    }

    init(recent: [String: Int], goalSeconds: Int, level: String) {
        self.recent = recent
        self.goalSeconds = max(60, goalSeconds)
        self.level = level
    }

    init(json: String?) {
        guard let data = json?.data(using: .utf8),
              let raw = try? JSONDecoder().decode(Raw.self, from: data) else {
            self = .empty
            return
        }
        self.init(recent: raw.recent ?? [:], goalSeconds: raw.goalSeconds ?? 180, level: raw.level ?? "settling")
    }

    private static func key(_ date: Date) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.calendar = Calendar.current
        f.timeZone = Calendar.current.timeZone
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: date)
    }

    func seconds(on date: Date) -> Int { recent[Self.key(date)] ?? 0 }

    /// Minutes to show: the nearest whole minute, but never 0 for time that really was practised.
    static func minutes(_ seconds: Int) -> Int {
        seconds <= 0 ? 0 : max(1, Int((Double(seconds) / 60).rounded()))
    }

    var goalMinutes: Int { max(1, goalSeconds / 60) }
    func todayMinutes(_ now: Date) -> Int { Self.minutes(seconds(on: now)) }
    func goalReached(_ now: Date) -> Bool { todayMinutes(now) >= goalMinutes }
    /// Same as the app's ring: full once the goal is reached, otherwise the exact share of the goal.
    func progress(_ now: Date) -> Double {
        goalReached(now) ? 1 : min(1, Double(seconds(on: now)) / Double(goalSeconds))
    }

    /// The seven days of this week, Monday first: true where something was practised.
    func week(_ now: Date) -> [Bool] {
        var cal = Calendar.current
        cal.firstWeekday = 2
        let start = cal.dateInterval(of: .weekOfYear, for: now)?.start ?? cal.startOfDay(for: now)
        return (0..<7).map { i in
            let day = cal.date(byAdding: .day, value: i, to: start) ?? start
            return seconds(on: day) >= Self.minCountedSeconds
        }
    }

    /// Index of today in `week`, Monday = 0.
    func todayIndex(_ now: Date) -> Int {
        (Calendar.current.component(.weekday, from: now) + 5) % 7
    }

    var levelName: String {
        switch level {
        case "steady": return "Steady"
        case "still": return "Still"
        case "deep": return "Deep"
        case "tranquil": return "Tranquil"
        default: return "Settling"
        }
    }
}

// MARK: - Pause Widget (calm progress and a one-tap Breathe)
//
// Shows today's calm minutes as a ring, the level and this week's dots, and a tap starts the one-minute
// quick calm (until://open/PauseNow, see src/app/navigation/deepLinks.ts). Counts only, so nothing
// private shows on a Lock Screen. The name is deliberately plain ("Breathe"). A widget cannot animate:
// the breathing itself happens in the app.
struct PauseWidgetEntry: TimelineEntry {
    let date: Date
    let glance: CalmGlance
}

struct PauseWidgetProvider: TimelineProvider {
    private func load() -> CalmGlance { CalmGlance(json: WidgetCacheReader.loadPauseGlanceJSON()) }

    func placeholder(in context: Context) -> PauseWidgetEntry { PauseWidgetEntry(date: Date(), glance: .sample) }

    func getSnapshot(in context: Context, completion: @escaping (PauseWidgetEntry) -> Void) {
        completion(PauseWidgetEntry(date: Date(), glance: context.isPreview ? .sample : load()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<PauseWidgetEntry>) -> Void) {
        let now = Date()
        let glance = load()
        // A second entry at midnight, so "today" and the week dots roll over without the app.
        let midnight = Calendar.current.date(byAdding: .day, value: 1, to: Calendar.current.startOfDay(for: now)) ?? now.addingTimeInterval(3600)
        completion(Timeline(
            entries: [PauseWidgetEntry(date: now, glance: glance), PauseWidgetEntry(date: midnight, glance: glance)],
            policy: .atEnd
        ))
    }
}

private enum PauseDesign {
    static let accent = Color(red: 0x7F/255, green: 0xE6/255, blue: 0xDA/255)   // #7FE6DA
    static let warm = Color(red: 0xF2/255, green: 0xC4/255, blue: 0x8D/255)     // #F2C48D, goal reached
    static let text = Color(red: 0xEA/255, green: 0xF6/255, blue: 0xF4/255)     // #EAF6F4
    static let muted = Color(red: 0x9C/255, green: 0xC7/255, blue: 0xC2/255)    // #9CC7C2
    static let track = Color.white.opacity(0.12)
    static let top = Color(red: 0x0E/255, green: 0x34/255, blue: 0x3C/255)      // #0E343C
    static let bottom = Color(red: 0x06/255, green: 0x14/255, blue: 0x1A/255)   // #06141A
}

private struct PauseWeekDots: View {
    let glance: CalmGlance
    let now: Date
    var size: CGFloat = 8

    var body: some View {
        let week = glance.week(now)
        let today = glance.todayIndex(now)
        HStack(spacing: size * 0.8) {
            ForEach(0..<7, id: \.self) { i in
                Circle()
                    .fill(week[i] ? PauseDesign.accent : PauseDesign.track)
                    .overlay(Circle().strokeBorder(i == today ? PauseDesign.text : .clear, lineWidth: 1.2))
                    .frame(width: size, height: size)
            }
        }
        .accessibilityHidden(true)
    }
}

private struct PauseWidgetView: View {
    let entry: PauseWidgetEntry
    @Environment(\.widgetFamily) private var family

    private var minutes: Int { entry.glance.todayMinutes(entry.date) }
    private var goal: Int { entry.glance.goalMinutes }
    private var progress: Double { entry.glance.progress(entry.date) }
    private var reached: Bool { entry.glance.goalReached(entry.date) }
    private var summary: String { "\(minutes) of \(goal) calm minutes today" }

    var body: some View {
        switch family {
        case .accessoryInline:
            Label("\(minutes) of \(goal) min calm", systemImage: "wind")
        case .accessoryCircular:
            Gauge(value: progress) {
                Image(systemName: "wind")
            } currentValueLabel: {
                Text("\(minutes)")
            }
            .gaugeStyle(.accessoryCircularCapacity)
            .containerBackground(.clear, for: .widget)
            .accessibilityLabel("Breathe. \(summary).")
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 3) {
                Label("Breathe", systemImage: "wind").font(.headline)
                Text("\(minutes) of \(goal) min today").font(.caption)
                ProgressView(value: progress)
            }
            .containerBackground(.clear, for: .widget)
            .accessibilityElement(children: .combine)
        default:
            VStack(spacing: 8) {
                HStack(spacing: 4) {
                    Image(systemName: "wind")
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundColor(PauseDesign.accent)
                    Text("Breathe")
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundColor(PauseDesign.text)
                    Spacer(minLength: 0)
                    Text(entry.glance.levelName)
                        .font(.system(size: 10, weight: .medium))
                        .foregroundColor(PauseDesign.muted)
                }
                ZStack {
                    Circle().stroke(PauseDesign.track, lineWidth: 8)
                    Circle()
                        .trim(from: 0, to: max(0.02, progress))
                        .stroke(reached ? PauseDesign.warm : PauseDesign.accent, style: StrokeStyle(lineWidth: 8, lineCap: .round))
                        .rotationEffect(.degrees(-90))
                    VStack(spacing: 0) {
                        Text("\(minutes)")
                            .font(.system(size: 26, weight: .bold, design: .rounded))
                            .foregroundColor(PauseDesign.text)
                        Text("of \(goal) min")
                            .font(.system(size: 10, weight: .medium))
                            .foregroundColor(PauseDesign.muted)
                    }
                }
                .frame(width: 86, height: 86)
                PauseWeekDots(glance: entry.glance, now: entry.date)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .containerBackground(for: .widget) {
                LinearGradient(colors: [PauseDesign.top, PauseDesign.bottom], startPoint: .topTrailing, endPoint: .bottomLeading)
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Breathe. \(summary). Level \(entry.glance.levelName).")
            .accessibilityHint("Starts one minute of slow breathing.")
        }
    }
}

struct PauseWidget: Widget {
    let kind: String = "UNTILPauseWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: PauseWidgetProvider()) { entry in
            PauseWidgetView(entry: entry)
                .widgetURL(widgetOpenURL("PauseNow"))
        }
        .configurationDisplayName("Breathe")
        .description("Today's calm minutes, and one tap to start a minute of slow breathing.")
        .supportedFamilies([.systemSmall, .accessoryInline, .accessoryCircular, .accessoryRectangular])
    }
}

// MARK: - Widget Bundle
@main
struct UNTILWidgetsBundle: WidgetBundle {
    var body: some Widget {
        DayWidget()
        MonthWidget()
        YearWidget()
        LifeWidget()
        CounterWidget()
        CountdownWidget()
        DeadlinesWidget()
        DailyTasksWidget()
        HourCalculationWidget()
        PauseWidget()
        UNTILLiveActivityWidget()
    }
}
