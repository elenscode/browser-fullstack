import asyncio

from fastapi import HTTPException
from pyodide.http import pyfetch

BASE = "https://jsonplaceholder.typicode.com"


async def fetch_posts(post_id: int | None = None):
    url = f"{BASE}/posts"
    if post_id is not None:
        url += f"/{post_id}"

    print(f"[pyfetch] GET {url}")
    try:
        async with asyncio.timeout(10):
            response = await pyfetch(url)
            if response.status == 404:
                raise HTTPException(404, "Post not found")
            if not response.ok:
                raise HTTPException(502, "Upstream error")
            return await response.json()
    except HTTPException:
        raise
    except Exception as exc:
        print(f"[pyfetch] {exc}")
        raise HTTPException(502, "Cannot reach JSONPlaceholder") from exc
