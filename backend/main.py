from fastapi import FastAPI

from posts import fetch_posts
from storage import notes_router

app = FastAPI(title="Post Explorer")
app.include_router(notes_router)


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "title": app.title,
    }


@app.get("/api/posts")
async def list_posts():
    """Get posts from JSONPlaceholder."""
    return await fetch_posts()


@app.get("/api/posts/{post_id}")
async def get_post(post_id: int):
    return await fetch_posts(post_id)
