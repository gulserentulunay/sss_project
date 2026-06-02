from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
from datetime import datetime

from app.db.database import get_db
from app.models.models import FAQ, Favorite
from app.schemas.schemas import FAQCreate, FAQUpdate, FAQOut
from app.api.deps import require_admin, require_user, get_current_user

router = APIRouter(prefix="/api/faqs", tags=["FAQs"])


@router.get("", response_model=List[FAQOut])
def list_faqs(
    category_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    q = db.query(FAQ).filter(FAQ.is_approved == True)
    if category_id:
        q = q.filter(FAQ.category_id == category_id)
    if search:
        q = q.filter(or_(
            FAQ.question.ilike(f"%{search}%"),
            FAQ.answer.ilike(f"%{search}%")
        ))
    return q.order_by(FAQ.created_at.desc()).all()


@router.get("/all", response_model=List[FAQOut])
def list_all_faqs(db: Session = Depends(get_db), _=Depends(require_admin)):
    return db.query(FAQ).order_by(FAQ.created_at.desc()).all()


@router.get("/{faq_id}", response_model=FAQOut)
def get_faq(faq_id: int, db: Session = Depends(get_db)):
    faq = db.query(FAQ).filter(FAQ.id == faq_id).first()
    if not faq:
        raise HTTPException(status_code=404, detail="Soru bulunamadı")
    faq.view_count += 1
    db.commit()
    db.refresh(faq)
    return faq


@router.post("", response_model=FAQOut)
def create_faq(data: FAQCreate, db: Session = Depends(get_db), current_user=Depends(require_admin)):
    faq = FAQ(
        question=data.question,
        answer=data.answer,
        category_id=data.category_id,
        author_id=current_user.id,
        is_approved=data.is_approved
    )
    db.add(faq)
    db.commit()
    db.refresh(faq)
    return faq


@router.put("/{faq_id}", response_model=FAQOut)
def update_faq(faq_id: int, data: FAQUpdate, db: Session = Depends(get_db), _=Depends(require_admin)):
    faq = db.query(FAQ).filter(FAQ.id == faq_id).first()
    if not faq:
        raise HTTPException(status_code=404, detail="Soru bulunamadı")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(faq, field, value)
    faq.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(faq)
    return faq


@router.delete("/{faq_id}")
def delete_faq(faq_id: int, db: Session = Depends(get_db), _=Depends(require_admin)):
    faq = db.query(FAQ).filter(FAQ.id == faq_id).first()
    if not faq:
        raise HTTPException(status_code=404, detail="Soru bulunamadı")
    db.delete(faq)
    db.commit()
    return {"message": "Soru silindi"}


# ── Favorites ─────────────────────────────────────────────────────────────────
@router.get("/favorites/me", response_model=List[FAQOut])
def my_favorites(db: Session = Depends(get_db), current_user=Depends(require_user)):
    favs = db.query(Favorite).filter(Favorite.user_id == current_user.id).all()
    return [f.faq for f in favs if f.faq]


@router.post("/{faq_id}/favorite")
def add_favorite(faq_id: int, db: Session = Depends(get_db), current_user=Depends(require_user)):
    if not db.query(Favorite).filter_by(user_id=current_user.id, faq_id=faq_id).first():
        db.add(Favorite(user_id=current_user.id, faq_id=faq_id))
        db.commit()
    return {"message": "Favorilere eklendi"}


@router.delete("/{faq_id}/favorite")
def remove_favorite(faq_id: int, db: Session = Depends(get_db), current_user=Depends(require_user)):
    fav = db.query(Favorite).filter_by(user_id=current_user.id, faq_id=faq_id).first()
    if fav:
        db.delete(fav)
        db.commit()
    return {"message": "Favorilerden kaldırıldı"}