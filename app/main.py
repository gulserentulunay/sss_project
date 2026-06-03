from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from app.db.database import engine, Base
from app.models import models

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Üniversite SSS Platformu", version="1.0.0")

# Routers
from app.api.routers import faqs, categories, auth
from app.api import requests          # ✅ EKLENDİ
from app.api import deps

app.include_router(auth.router)
app.include_router(categories.router)
app.include_router(faqs.router)
app.include_router(requests.router)   # ✅ EKLENDİ

app.mount("/static", StaticFiles(directory="app/static"), name="static")

@app.get("/")
def index():
    return FileResponse("app/static/index.html")