from datetime import datetime, timezone

from internal.interfaces.auth import ClockInterface


class UtcClock(ClockInterface):
    def now_ts(self) -> int:
        return int(datetime.now(timezone.utc).timestamp())
