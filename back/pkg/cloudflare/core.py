import json
import logging
import urllib.error
import urllib.parse
import urllib.request
from time import perf_counter

from pkg.metrics import record_turnstile_verify

logger = logging.getLogger(__name__)


class Cloudflare:
    VERIFICATION_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"

    @staticmethod
    def verify(secret: str, token: str, remote_ip: str | None) -> bool:
        """Синхронная проверка токена через Cloudflare Siteverify."""

        if not secret or not token:
            record_turnstile_verify(result="fail", duration_seconds=0.0)
            return False

        form: dict[str, str] = {"secret": secret, "response": token}
        if remote_ip:
            form["remoteip"] = remote_ip

        data = urllib.parse.urlencode(form).encode()
        req = urllib.request.Request(
            Cloudflare.VERIFICATION_URL,
            data=data,
            method="POST",
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )

        t0 = perf_counter()
        try:
            with urllib.request.urlopen(req, timeout=12) as resp:
                body = json.loads(resp.read().decode())
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError) as e:
            logger.warning("Turnstile siteverify failed: %s", e)
            record_turnstile_verify(result="error", duration_seconds=perf_counter() - t0)
            return False

        duration = perf_counter() - t0

        if body.get("success"):
            record_turnstile_verify(result="ok", duration_seconds=duration)
            return True

        record_turnstile_verify(result="fail", duration_seconds=duration)
        return False
