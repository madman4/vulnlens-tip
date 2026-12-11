from redis.asyncio import Redis

from secops_soar.config import get_settings


redis_client = Redis.from_url(get_settings().redis_url, decode_responses=True)


async def close_redis() -> None:
    await redis_client.aclose()

