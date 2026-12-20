from datetime import datetime, timezone


class Clock:

    @staticmethod
    def now() -> int:
        return int(datetime.now(timezone.utc).timestamp())