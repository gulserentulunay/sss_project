from sqlalchemy.orm import Session
from app.models.models import FAQ, Favorite
from app.schemas.schemas import FAQCreate, FAQUpdate
from fastapi import HTTPException

def get_all_faqs(db: Session, category_id: int = None, search: str = None):
    q = db.query(FAQ).filter(FAQ.is_approved == True)
    if category_id:
        q = q.filter(FAQ.category_id == category_id)
    if search:
        q = q.filter(FAQ.question.ilike(f"%{search}%"))
    return q.order_by(FAQ.created_at.desc()).all()

def get_faq(faq_id: int, db: Session):
    faq = db.query(FAQ).filter(FAQ.id == faq_id).first()
    if not faq:
        raise HTTPException(status_code=404, detail="SSS bulunamadı.")
    return faq

def create_faq(data: FAQCreate, author_id: int, db: Session):
    faq = FAQ(**data.model_dump(), author_id=author_id, is_approved=True)
    db.add(faq)
    db.commit()
    db.refresh(faq)
    return faq

def update_faq(faq_id: int, data: FAQUpdate, db: Session):
    faq = get_faq(faq_id, db)
    for field, val in data.model_dump(exclude_unset=True).items():
        setattr(faq, field, val)
    db.commit()
    db.refresh(faq)
    return faq

def delete_faq(faq_id: int, db: Session):
    faq = get_faq(faq_id, db)
    db.delete(faq)
    db.commit()
    return {"detail": "Silindi."}

def toggle_favorite(user_id: int, faq_id: int, db: Session):
    existing = db.query(Favorite).filter(
        Favorite.user_id == user_id, Favorite.faq_id == faq_id
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
        return {"favorited": False}
    fav = Favorite(user_id=user_id, faq_id=faq_id)
    db.add(fav)
    db.commit()
    return {"favorited": True}

def get_user_favorites(user_id: int, db: Session):
    favs = db.query(Favorite).filter(Favorite.user_id == user_id).all()
    return [f.faq_id for f in favs]