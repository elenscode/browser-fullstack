import json
import logging
import sys
import traceback

import httpx

logging.basicConfig(level=logging.INFO, stream=sys.stdout)
logging.getLogger("httpx").setLevel(logging.WARNING)
sys.path.insert(0, "/backend")

from main import app

# ASGITransport does not start the application's lifespan itself.
lifespan = app.router.lifespan_context(app)
await lifespan.__aenter__()
client = httpx.AsyncClient(transport=httpx.ASGITransport(app=app),
                           base_url="http://app.local")


async def dispatch(encoded):
    data = json.loads(encoded)
    try:
        response = await client.request(data["method"], data["url"],
                                        headers=data["headers"],
                                        content=data["body"].encode())
        return json.dumps(dict(status=response.status_code,
                               headers=list(response.headers.multi_items()),
                               body=response.text))
    except Exception:
        traceback.print_exc()
        return json.dumps(dict(status=500, headers=[],
                               body='{"detail":"Internal server error"}'))
