//! Parse expiry inputs: relative (`30m`, `2h`, `7d`, `4w`) or absolute (RFC 3339 / `YYYY-MM-DD`).

use chrono::{DateTime, Duration, NaiveDate, TimeZone, Utc};

/// Resolve `input` to an absolute UTC time, relative to `now`.
pub fn parse_expiry(input: &str, now: DateTime<Utc>) -> Result<DateTime<Utc>, String> {
    let input = input.trim();
    if let Some(at) = parse_relative(input) {
        return Ok(now + at);
    }
    if let Ok(dt) = DateTime::parse_from_rfc3339(input) {
        return Ok(dt.with_timezone(&Utc));
    }
    if let Ok(day) = NaiveDate::parse_from_str(input, "%Y-%m-%d") {
        let midnight = day.and_hms_opt(0, 0, 0).expect("midnight is valid");
        return Ok(Utc.from_utc_datetime(&midnight));
    }
    Err(format!(
        "'{input}' is not a duration (e.g. 30m, 2h, 7d, 4w) or a date (2027-01-31 / RFC 3339)"
    ))
}

fn parse_relative(input: &str) -> Option<Duration> {
    let unit = input.chars().last()?;
    let amount: i64 = input[..input.len() - unit.len_utf8()].parse().ok()?;
    if amount <= 0 {
        return None;
    }
    match unit {
        'm' => Some(Duration::minutes(amount)),
        'h' => Some(Duration::hours(amount)),
        'd' => Some(Duration::days(amount)),
        'w' => Some(Duration::weeks(amount)),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn now() -> DateTime<Utc> {
        Utc.with_ymd_and_hms(2026, 12, 17, 10, 0, 0).unwrap()
    }

    #[test]
    fn relative_units() {
        assert_eq!(
            parse_expiry("30m", now()).unwrap(),
            now() + Duration::minutes(30)
        );
        assert_eq!(
            parse_expiry("2h", now()).unwrap(),
            now() + Duration::hours(2)
        );
        assert_eq!(
            parse_expiry("7d", now()).unwrap(),
            now() + Duration::days(7)
        );
        assert_eq!(
            parse_expiry("4w", now()).unwrap(),
            now() + Duration::weeks(4)
        );
    }

    #[test]
    fn absolute_dates() {
        let rfc = parse_expiry("2027-01-31T12:00:00+05:30", now()).unwrap();
        assert_eq!(rfc, Utc.with_ymd_and_hms(2027, 1, 31, 6, 30, 0).unwrap());
        let day = parse_expiry("2027-01-31", now()).unwrap();
        assert_eq!(day, Utc.with_ymd_and_hms(2027, 1, 31, 0, 0, 0).unwrap());
    }

    #[test]
    fn rejects_garbage() {
        for bad in ["", "7", "-1d", "0h", "7y", "tomorrow", "2027-13-01"] {
            assert!(parse_expiry(bad, now()).is_err(), "{bad}");
        }
    }
}
